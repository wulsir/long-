import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Focus } from 'lucide-react';
import { MathUtils, Vector2, WebGLRenderer } from 'three';
import { Atlas } from '../three/Atlas';
import { Terrace } from '../three/Terrace';
import { guide } from '../three/Heroine';
import { STATIONS, backdrop, type Trip } from '../three/stations';

interface StageProps {
  index: number;
  map: boolean;
  trip: Trip | null;
  reading: boolean;
  enter: (index: number) => void;
  arrive: () => void;
  overview: () => void;
}

function rendererFor(canvas: HTMLCanvasElement) {
  try {
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!context) return null;
    const gl = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
    gl.setClearColor(0x000000, 0);
    gl.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    return gl;
  } catch {
    return null;
  }
}

function softwareGraphics(renderer: WebGLRenderer | null) {
  if (!renderer) return true;
  const gl = renderer.getContext();
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const label = debug ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : '';
  return /swiftshader|llvmpipe|software rasterizer|softpipe/i.test(label);
}

// Drag is measured in "pan units". Horizontally the stage wraps seamlessly, so
// a swipe keeps turning past the seam; vertically the room tilts through 180°
// (±90°, zenith to nadir) and the map runs from just above eye level to
// straight overhead.
// ROOM_TILT is in pan units: Terrace turns PITCH_RATE (1.1 rad) per unit, so
// 1.428 × 1.1 ≈ π/2.
const ROOM_TILT = Math.PI / 2 / 1.1;
const MAP_PITCH = { min: -0.35, max: 1.35 };
// Room zoom reaches a face-hugging close-up of the guide and pulls back past
// the panorama into the overview where every unit is visible.
const ZOOM = { room: [0.52, 12], map: [0.58, 2.4] };

const dots = Array.from({ length: 40 }, (_, i) => ({
  left: `${(i * 33.8 + Math.sin(i * 6) * 8 + 14) % 100}%`,
  top: `${(i * 43.45 + 18) % 100}%`,
  width: i % 5 ? 2 : 3,
  height: i % 5 ? 2 : 3,
  animationDelay: `${-i * 0.943}s`,
  animationDuration: `${6 + (i % 9)}s`,
}));

export function StudioStage({ index, map, trip, reading, enter, arrive, overview }: StageProps) {
  const stage = useRef<HTMLDivElement>(null);
  const tracer = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pins = useRef<(HTMLButtonElement | null)[]>([]);
  const glints = useRef<HTMLDivElement>(null);
  const view = useRef({ index, map, trip, reading, enter, arrive, overview });
  const [resetId, setResetId] = useState(0);
  const [moved, setMoved] = useState(false);
  const reset = useRef(resetId);
  const station = STATIONS[index];

  useLayoutEffect(() => {
    view.current = { index, map, trip, reading, enter, arrive, overview };
    reset.current = resetId;
  }, [index, map, trip, reading, enter, arrive, overview, resetId]);

  useEffect(() => {
    const surface = stage.current!;
    const art = picture.current!;
    const drawing = canvas.current!;
    let renderer = rendererFor(drawing);
    const software = softwareGraphics(renderer);
    const fallbackCanvas = surface.querySelector<HTMLCanvasElement>('.drawing-fallback')!;
    const fallback = fallbackCanvas.getContext('2d');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const points = new Map<number, Vector2>();
    const press = new Vector2();
    const aim = new Vector2();
    const drag = new Vector2();
    const pan = new Vector2();
    const wanted = new Vector2();
    let w = 0,
      h = 0;
    let mode = '';
    let zoom = 1,
      zoomGoal = 1,
      pinch = 0,
      dragged = false;
    let last = performance.now(),
      start = last;
    let lastGesture = last;
    let mapBaked = false;
    let frame = 0;
    let atlas: Atlas | null = null;
    let terrace: Terrace | null = null;
    let lights: HTMLElement[] = [];
    let currentReset = reset.current;
    const resize = () => {
      if (w === surface.clientWidth && h === surface.clientHeight) return;
      mapBaked = false;
      w = Math.max(1, surface.clientWidth);
      h = Math.max(1, surface.clientHeight);
      fallbackCanvas.width = w;
      fallbackCanvas.height = h;
      renderer?.setSize(w, h, false);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    function hit(e: PointerEvent) {
      const v = view.current;
      if (v.trip) return -1;
      return v.map
        ? (atlas?.pick(e.clientX, e.clientY) ?? -1)
        : terrace?.hit(e.clientX, e.clientY)
          ? v.index
          : -1;
    }
    function setZoom(value: number) {
      const v = view.current;
      const [min, max] = v.map ? ZOOM.map : ZOOM.room;
      // Pulling back past the room's floor lifts the camera out to the
      // overview, where every unit of the archipelago is in frame.
      if (!v.map && value < min && zoomGoal <= min) {
        v.overview();
        return;
      }
      zoomGoal = MathUtils.clamp(value, min, max);
      setMoved(true);
    }
    function setDrag(x: number, y: number) {
      // The room turns a full circle each way; the map orbits a full circle and
      // tilts from straight above down to below the horizon.
      const map = view.current.map;
      // Horizontal is unbounded: turning all the way round keeps going, seamless.
      // Vertical has ends, because the room stops at the zenith and the nadir.
      drag.set(
        x,
        map ? MathUtils.clamp(y, MAP_PITCH.min, MAP_PITCH.max) : MathUtils.clamp(y, -ROOM_TILT, ROOM_TILT),
      );
    }
    function pressDown(e: PointerEvent) {
      // The view moves only while a mouse button is held: left or right. Touch
      // and pen report button 0 on press, so they keep working unchanged.
      if (view.current.trip || (e.button !== 0 && e.button !== 2) || (e.target as Element).closest('button'))
        return;
      surface.setPointerCapture(e.pointerId);
      points.set(e.pointerId, new Vector2(e.clientX, e.clientY));
      press.set(e.clientX, e.clientY);
      aim.copy(drag);
      dragged = points.size > 1;
      if (points.size === 2) {
        const [a, b] = Array.from(points.values());
        pinch = Math.max(1, a.distanceTo(b));
      }
    }
    function move(e: PointerEvent) {
      if (view.current.trip) return;
      if (!points.has(e.pointerId)) {
        // Hovering never steers the camera; only a held left/right button (or a
        // touch) moves the view.
        surface.style.cursor = hit(e) >= 0 ? 'pointer' : 'grab';
        return;
      }
      points.get(e.pointerId)!.set(e.clientX, e.clientY);
      if (points.size >= 2) {
        const [a, b] = Array.from(points.values());
        const span = Math.max(1, a.distanceTo(b));
        setZoom((zoomGoal * span) / pinch);
        pinch = span;
        return;
      }
      if (!dragged && Math.hypot(press.x - e.clientX, press.y - e.clientY) < 5) return;
      dragged = true;
      surface.style.cursor = 'grabbing';
      // A full-width swipe turns the room ~245° and the map a full circle.
      const k = view.current.map ? 3.4 : 4.6;
      setDrag(aim.x + ((press.x - e.clientX) * k) / w, aim.y + ((e.clientY - press.y) * k) / h);
      setMoved(true);
    }
    function up(e: PointerEvent) {
      if (!points.delete(e.pointerId)) return;
      if (points.size === 1) {
        press.copy(Array.from(points.values())[0]);
        aim.copy(drag);
      }
      if (!dragged && e.type === 'pointerup' && e.button === 0) {
        const target = hit(e);
        if (target >= 0) view.current.enter(target);
      }
      surface.style.cursor = 'grab';
    }
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || view.current.trip) return;
      // Panels that scroll keep their own wheel; everywhere else the wheel is
      // the camera's, even right over the guide (she sits on the stage).
      if ((e.target as Element | null)?.closest?.('.reading-panel, #fxPanel, .map-pins, [role="dialog"]')) return;
      e.preventDefault();
      setZoom(zoomGoal * Math.exp(-e.deltaY * 0.0012));
    }
    const lose = (event: Event) => {
      event.preventDefault();
      renderer?.dispose();
      renderer = null;
      drawing.hidden = true;
      mode = '';
    };
    drawing.addEventListener('webglcontextlost', lose);
    surface.addEventListener('pointerdown', pressDown);
    surface.addEventListener('pointermove', move);
    surface.addEventListener('pointerup', up);
    surface.addEventListener('pointercancel', up);
    // The right button drags the view, so the browser menu must not pop up.
    const noMenu = (e: Event) => e.preventDefault();
    surface.addEventListener('contextmenu', noMenu);
    window.addEventListener('wheel', wheel, { passive: false });

    const loop = (now: number) => {
      if (!surface.isConnected) return;
      frame = requestAnimationFrame(loop);
      const v = view.current;
      const tag = v.trip ? `trip${v.trip.started}` : v.map ? 'overview' : STATIONS[v.index].id;
      const changed = mode !== tag;
      if (document.hidden || (!changed && now - last < 1000 / (v.trip ? 61 : 36))) return;
      const dt = MathUtils.clamp((now - last) / 1000, 0, 0.1);
      last = now;
      if (changed || currentReset !== reset.current) {
        currentReset = reset.current;
        setMoved(false);
        points.clear();
        zoomGoal = 1;
        aim.set(0, 0);
        drag.set(0, 0);
        mapBaked = false;
      }
      if (changed) {
        mode = tag;
        start = now;
        zoom = 1;
        pan.set(0, 0);
        terrace?.dispose();
        terrace = null;
        renderer?.clear();
        fallback?.clearRect(0, 0, w, h);
        surface.style.cursor = v.trip ? 'default' : 'grab';
        if (!v.map && !v.trip) {
          terrace = new Terrace(STATIONS[v.index], art);
          lights = Array.from(glints.current?.children ?? []) as HTMLElement[];
        }
      }
      const k = Math.min(1, dt * (software ? 18 : 9));
      wanted.copy(drag);
      pan.lerp(wanted, k);
      if (pan.distanceTo(wanted) < 0.002) pan.copy(wanted);
      zoom += (zoomGoal - zoom) * k;
      if (Math.abs(zoomGoal - zoom) < 0.0005) zoom = zoomGoal;
      const time = reduced.matches ? 0 : (now - start) / 1000;
      if (terrace) {
        // The room is a 360° panorama now, so it renders on the GPU when there is
        // one; the CSS fallback only covers devices without WebGL at all.
        drawing.hidden = !renderer;
        fallbackCanvas.hidden = true;
        terrace.draw(renderer, w, h, time, pan, zoom, reduced.matches, lights, v.reading, tracer.current);
        return;
      }
      const portrait = w / h < 0.98;
      if (!atlas || portrait !== atlas.portrait) {
        atlas?.dispose();
        atlas = new Atlas(portrait, artwork);
      }
      const progress = v.trip ? MathUtils.clamp((now - v.trip.started) / v.trip.duration, 0, 1) : 0;
      sky.current!.style.transform = `scale(1.1) translate3d(${-pan.x * 3 - progress * 1.5}%,${pan.y * 2 + progress}%,0)`;
      const moving = changed || points.size > 0 || zoom !== zoomGoal || !pan.equals(wanted);
      if (moving) {
        lastGesture = now;
        mapBaked = false;
      }
      // On a software rasterizer, use cached projections during motion. Still
      // render the complete map at its new viewing angle when the drag ends.
      const full = !!renderer && (!software || (!v.trip && now - lastGesture > 230));
      if (software && mapBaked && !moving && !v.trip) return;
      drawing.hidden = !full;
      fallbackCanvas.hidden = full;
      atlas.draw(
        full ? renderer : null,
        fallback,
        pins.current,
        w,
        h,
        v.index,
        v.trip,
        progress,
        time,
        pan,
        zoom,
      );
      mapBaked = full || (!renderer && !moving && !v.trip && !!artwork.naturalWidth);
      if (progress >= 1) v.arrive();
    };
    const artwork = new Image();
    if (software) artwork.src = '/scenes/islets.webp';
    loop(last);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      drawing.removeEventListener('webglcontextlost', lose);
      surface.removeEventListener('pointerdown', pressDown);
      surface.removeEventListener('pointermove', move);
      surface.removeEventListener('pointerup', up);
      surface.removeEventListener('pointercancel', up);
      surface.removeEventListener('contextmenu', noMenu);
      window.removeEventListener('wheel', wheel);
      atlas?.dispose();
      terrace?.dispose();
      renderer?.resetState();
      renderer?.dispose();
      guide.pose = null;
    };
  }, []);

  const inSky = map || !!trip;
  return (
    <>
      <div
        className="studio-stage"
        ref={stage}
        aria-label={inSky ? '立體單元地圖' : `${station.label} 3D 場景`}
      >
        <div ref={sky} className="deep-sky" />
        <img
          ref={picture}
          className="sky-art"
          src={backdrop(station)}
          draggable="false"
          alt=""
          hidden={inSky}
          fetchPriority="high"
        />
        <canvas ref={canvas} className="studio-canvas" aria-hidden="true" />
        <canvas className="drawing-fallback" aria-hidden="true" hidden={!inSky} />
        <div className="sparkle-field" aria-hidden="true">
          {dots.map((style, i) => (
            <i style={style} key={i} />
          ))}
          <span className="meteor" />
        </div>
        <div ref={glints} className="glint-layer" hidden={inSky} aria-hidden="true">
          {station.glints.map((_, i) => (
            <i key={i} style={{ animationDelay: `${-1.4 * i}s` }} />
          ))}
        </div>
        {!inSky && index < 2 && (
          <div ref={tracer} className="orbital-tracer" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <i key={i} style={{ animationDelay: `${-4.75 + i * 0.034}s`, scale: 1 - i * 0.075 }} />
            ))}
          </div>
        )}
        <div className="canopy" aria-hidden="true" />
        {map && !trip && (
          <div className="map-pins">
            {STATIONS.map((st, i) => (
              <button
                key={st.id}
                ref={(node) => {
                  pins.current[i] = node;
                }}
                type="button"
                onClick={() => enter(i)}
                aria-label={`前往${st.label}`}
                aria-current={i === index ? 'location' : undefined}
              >
                {st.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {moved && !trip && (
        <button
          type="button"
          className="reset-view"
          aria-label="重設視角"
          title="重設視角"
          onClick={() => setResetId((n) => n + 1)}
        >
          <Focus size={19} />
        </button>
      )}
    </>
  );
}
