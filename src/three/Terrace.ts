import * as T from 'three';
import { guide, promenade } from './Heroine';
import { type Station } from './stations';

const TAU = Math.PI * 2;
/** Rest framing of the painted room, matching the flat artwork exactly. */
const BASE_FOV = 42;
/** drag units → radians of horizontal look-around */
const YAW_RATE = 0.92;
/** drag units → radians of vertical look-around */
const PITCH_RATE = 1.1;
/** ±90°: a full 180° vertical sweep, from the zenith down to the nadir. */
const PITCH_MAX = Math.PI / 2;
/** The ring carries the painting a little past both its edges, so no gap opens
 *  at the horizon; the dome and the cloud sea fill the rest of the sphere. */
const EDGE = 0.06;

export function roomBounds(station: Station, w: number, h: number) {
  const portrait = w / h < 0.95;
  const height = h * (portrait ? (w / h > 0.68 ? 0.645 : 0.632) : 1.075);
  const width = Math.max(
    Math.min(height * station.ratio, w * (portrait ? 2.42 : 1.39)),
    w * (portrait ? 1.34 : 0.85),
  );
  const target = portrait ? 0.515 : w / h < 1.21 ? 0.747 : 0.705;
  const left = Math.max(w * target - station.focus[0] * width, w + 14 - width);
  const top = h * (portrait ? -0.002 : -0.031);
  return { width, height, left, top, portrait };
}

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// The painted terrace is wrapped into a full 360° ring around the visitor, so the
// camera can turn all the way round, tilt from zenith to nadir and dolly from the
// guide's face out to the whole panorama without ever leaving the scene. Around the
// ring the painting repeats mirrored, which keeps every seam continuous.
export class Terrace {
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(BASE_FOV, 1, 1, 200000);
  private geometry = new T.PlaneGeometry(1, 1, 220, 96);
  // The ring is seen from the inside, so both faces have to draw.
  private material = new T.MeshBasicMaterial({ toneMapped: false, side: T.DoubleSide });
  // The floor she stands on, shown only when tilting below the horizon.
  private nadir = new T.Mesh(
    new T.CircleGeometry(1, 72),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }),
  );
  // Sky dome over the top, so tilting up never shows a void.
  private dome = new T.Mesh(
    new T.SphereGeometry(1, 48, 32),
    new T.MeshBasicMaterial({
      side: T.BackSide,
      toneMapped: false,
      depthWrite: false,
      transparent: true,
    }),
  );
  // Stars are real points on the dome, so they never smear at the zenith the
  // way a mapped texture does.
  private stars = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      size: 2.6,
      sizeAttenuation: false,
      map: (() => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 64;
        const ctx = canvas.getContext('2d')!;
        const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        glow.addColorStop(0, 'rgba(255,255,255,1)');
        glow.addColorStop(0.22, 'rgba(255,255,255,0.85)');
        glow.addColorStop(0.55, 'rgba(190,210,255,0.22)');
        glow.addColorStop(1, 'rgba(160,190,255,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 64, 64);
        const texture = new T.CanvasTexture(canvas);
        texture.colorSpace = T.SRGBColorSpace;
        return texture;
      })(),
      alphaTest: 0.02,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexColors: true,
    }),
  );
  private previous = new T.Vector3(Infinity, 0, 0);
  private feet = new T.Vector3();
  private d = 1;
  /** Radians of ring per composition unit of the painting. */
  private span = 1;
  /** Camera fov at rest, chosen so the painting keeps its framing. */
  private base = BASE_FOV;
  private fov = BASE_FOV;
  private size = new T.Vector2();
  private point = new T.Vector3();
  private screen = new T.Vector3();
  private bounds: ReturnType<typeof roomBounds>;

  constructor(
    private station: Station,
    private image: HTMLImageElement,
  ) {
    this.bounds = roomBounds(station, 1, 1);
    const mesh = new T.Mesh(this.geometry, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.nadir.rotation.x = -Math.PI / 2;
    this.nadir.visible = false;
    this.scene.add(this.nadir);
    this.dome.visible = false;
    this.dome.renderOrder = -1;
    this.scene.add(this.dome);
    this.stars.visible = false;
    this.stars.renderOrder = -1;
    this.scene.add(this.stars);
  }

  /** Height on the flat painting, in pixels (0 = its top edge). */
  private flatY(v: number) {
    return this.size.y / 2 - this.bounds.top - v * this.bounds.height;
  }

  /** Composition column of a painted point → heading on the ring. Uniform in
   *  the angle, like a panorama, so the whole ring has one consistent scale. */
  private heading(c: number) {
    return (c - this.station.focus[0]) * this.span;
  }

  /** Row of the painting → elevation, exactly as the flat camera saw it. */
  private elevation(v: number) {
    return Math.atan2(this.flatY(v), this.d);
  }

  private ringPoint(c: number, v: number, out: T.Vector3) {
    const scale = this.d;
    const theta = this.heading(c);
    const phi = this.elevation(v);
    return out.set(
      Math.sin(theta) * Math.cos(phi) * scale,
      Math.sin(phi) * scale,
      -Math.cos(theta) * Math.cos(phi) * scale,
    );
  }

  /** True when a ring point is in front of the camera (the camera sits at the
   *  centre, so anything behind it would project to a meaningless place). */
  private facing(out: T.Vector3) {
    out.applyMatrix4(this.camera.matrixWorldInverse);
    return out.z < -1;
  }

  private project(c: number, v: number) {
    this.ringPoint(c, v, this.point);
    this.screen.copy(this.point).project(this.camera);
    return { x: ((this.screen.x + 1) * this.size.x) / 2, y: ((1 - this.screen.y) * this.size.y) / 2 };
  }

  private resize(w: number, h: number) {
    this.size.set(w, h);
    this.bounds = roomBounds(this.station, w, h);
    const { left, top, width, height } = this.bounds;
    Object.assign(this.image.style, {
      width: `${1.5 * width}px`,
      height: `${height}px`,
      left: `${left - 0.5 * width}px`,
      top: `${top}px`,
    });
    // The painting (1.5 panels wide) repeats a whole number of times around the
    // ring, each copy mirrored onto the next, so every seam joins up. Its angle
    // is chosen near the old flat camera distance, which keeps the framing the
    // artwork was composed for.
    const flat = h / (2 * Math.tan((BASE_FOV * Math.PI) / 360));
    const angle = 2 * Math.atan((0.75 * width) / flat);
    const copies = T.MathUtils.clamp(Math.round(TAU / angle), 2, 8);
    this.span = TAU / copies;
    this.d = (0.75 * width) / Math.tan(this.span / 2);
    // One world unit is one pixel at the ring, so zooming is a pure lens change.
    this.base = (2 * Math.atan(h / (2 * this.d)) * 180) / Math.PI;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.buildRing();
    this.previous.set(Infinity, 0, 0);
  }

  private buildRing() {
    const points = this.geometry.getAttribute('position');
    const uv = this.geometry.getAttribute('uv');
    const R = this.d;
    for (let i = 0; i < points.count; i++) {
      const theta = (uv.getX(i) - 0.5) * TAU;
      // Plane row 0 is the top; the strip extends past both painting edges.
      const v = -EDGE + (1 - uv.getY(i)) * (1 + 2 * EDGE);
      // Painted column (0 = left edge, 1 = right edge of the painting).
      const c = this.station.focus[0] + theta / this.span;
      const phi = this.elevation(v);
      points.setXYZ(
        i,
        Math.sin(theta) * Math.cos(phi) * R,
        Math.sin(phi) * R,
        -Math.cos(theta) * Math.cos(phi) * R,
      );
      // Mirrored repeat wraps the column index on the GPU, so both edges of the
      // painting join up without a seam; vertically the edge rows stretch.
      // Textures are stored bottom-up, so the row is inverted.
      uv.setXY(i, c, 1 - v);
    }
    points.needsUpdate = true;
    uv.needsUpdate = true;
    this.geometry.computeBoundingSphere();
    // Close the floor under the terrace with a marbled dial out to the ring's
    // foot, and wrap the sky over the top, so a full 180° tilt never shows a gap.
    this.nadir.position.y = Math.sin(this.elevation(1)) * this.d;
    this.nadir.scale.setScalar(this.d * 0.9);
    this.dome.scale.setScalar(this.d * 3.2);
    this.buildStars();
  }

  /** A few thousand stars spread evenly over the dome. */
  private buildStars() {
    const count = 2200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    let seed = 17;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const tint = new T.Color();
    for (let i = 0; i < count; i++) {
      // Even distribution over a sphere: uniform in cos(latitude).
      const lon = rand() * TAU;
      const y = rand() * 2 - 1;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const x = Math.cos(lon) * r;
      const z = Math.sin(lon) * r;
      const radius = this.d * 2.6;
      positions.set([x * radius, y * radius, z * radius], i * 3);
      // Mostly faint pinpricks, a handful of bright ones.
      const bright = Math.pow(rand(), 2.6);
      tint.setHSL(0.56 + rand() * 0.1, 0.2 + rand() * 0.45, 0.4 + bright * 0.6);
      tint.multiplyScalar(0.45 + bright * 0.75);
      colors.set([tint.r, tint.g, tint.b], i * 3);
    }
    this.stars.geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    this.stars.geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    this.stars.geometry.computeBoundingSphere();
  }

  private skyTexture() {
    const width = 2048;
    const height = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    // Bottom of the dome meets the painting's upper sky, so it starts lighter
    // and deepens towards the zenith; that keeps the join invisible.
    const base = ctx.createLinearGradient(0, 0, 0, height);
    base.addColorStop(0, '#050b1d');
    base.addColorStop(0.35, '#0b1730');
    base.addColorStop(0.6, '#16274a');
    base.addColorStop(0.82, '#23375c');
    base.addColorStop(1, '#2f4368');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);
    // Milky way: broad, soft, low-contrast nebulae that survive pole compression.
    const nebula = (x: number, y: number, rx: number, ry: number, color: string) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(20,30,60,0)');
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
      ctx.translate(-x, -y);
      ctx.fillStyle = g;
      ctx.fillRect(x - rx * 2, y - ry * 2, rx * 4, ry * 4);
      ctx.restore();
    };
    nebula(width * 0.3, height * 0.44, 560, 170, 'rgba(128,148,232,0.4)');
    nebula(width * 0.62, height * 0.5, 480, 140, 'rgba(158,128,216,0.34)');
    nebula(width * 0.82, height * 0.38, 420, 150, 'rgba(98,140,200,0.3)');
    nebula(width * 0.08, height * 0.32, 360, 130, 'rgba(118,158,218,0.26)');
    nebula(width * 0.5, height * 0.12, 520, 260, 'rgba(96,124,190,0.22)');
    nebula(width * 0.16, height * 0.86, 420, 220, 'rgba(80,110,180,0.18)');
    // Haze along the horizon, where the dome takes over from the painting.
    nebula(width * 0.5, height * 0.97, 900, 150, 'rgba(120,150,205,0.4)');
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.wrapS = T.MirroredRepeatWrapping;
    texture.generateMipmaps = false;
    texture.minFilter = T.LinearFilter;
    return texture;
  }

  /** The floor underfoot: a marble terrace dial in the same palette as the
   *  painting, with concentric gold rings and radial spokes. */
  private floorTexture() {
    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const [cx, cy] = [size / 2, size / 2];
    const tint = new T.Color(this.station.tint);
    ctx.translate(cx, cy);
    const wash = ctx.createRadialGradient(0, 0, 10, 0, 0, cx);
    wash.addColorStop(0, '#16233f');
    wash.addColorStop(0.5, '#101b33');
    wash.addColorStop(1, '#080f22');
    ctx.fillStyle = wash;
    ctx.beginPath();
    ctx.arc(0, 0, cx, 0, TAU);
    ctx.fill();
    // Radial spokes of polished marble, alternating two shades.
    for (let i = 0; i < 96; i++) {
      ctx.rotate(TAU / 96);
      ctx.fillStyle = i % 2 ? '#15223d' : '#101a31';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-cx * 0.075, cx * 0.998);
      ctx.lineTo(cx * 0.075, cx * 0.998);
      ctx.closePath();
      ctx.fill();
    }
    const gold = (radius: number, width: number, alpha: number) => {
      ctx.strokeStyle = `rgba(255,206,128,${alpha})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, TAU);
      ctx.stroke();
    };
    for (const [radius, width, alpha] of [
      [cx * 0.98, 12, 0.75],
      [cx * 0.9, 4, 0.5],
      [cx * 0.7, 6, 0.4],
      [cx * 0.46, 5, 0.34],
      [cx * 0.26, 4, 0.3],
      [cx * 0.12, 8, 0.45],
    ] as const)
      gold(radius, width, alpha);
    for (let i = 0; i < 32; i++) {
      const a = (i * TAU) / 32;
      ctx.strokeStyle = 'rgba(255,214,150,0.22)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * cx * 0.12, Math.sin(a) * cx * 0.12);
      ctx.lineTo(Math.cos(a) * cx * 0.96, Math.sin(a) * cx * 0.96);
      ctx.stroke();
      const diamond = ctx.createLinearGradient(0, 0, 0, -cx * 0.06);
      diamond.addColorStop(0, 'rgba(255,229,170,0.85)');
      diamond.addColorStop(1, 'rgba(255,229,170,0.15)');
      ctx.fillStyle = diamond;
      ctx.save();
      ctx.rotate(a + TAU / 64);
      ctx.beginPath();
      ctx.moveTo(0, -cx * 0.935);
      ctx.lineTo(cx * 0.022, -cx * 0.9);
      ctx.lineTo(0, -cx * 0.865);
      ctx.lineTo(-cx * 0.022, -cx * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // The station's own colour at the very centre, like the inlaid compass.
    const centre = ctx.createRadialGradient(0, 0, 2, 0, 0, cx * 0.09);
    centre.addColorStop(0, 'rgba(255,236,190,0.34)');
    centre.addColorStop(0.4, `rgba(${Math.round(tint.r * 255)},${Math.round(tint.g * 255)},${Math.round(tint.b * 255)},0.3)`);
    centre.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = centre;
    ctx.beginPath();
    ctx.arc(0, 0, cx * 0.09, 0, TAU);
    ctx.fill();
    // Vignette towards the void beyond the balustrade.
    const edge = ctx.createRadialGradient(0, 0, cx * 0.7, 0, 0, cx);
    edge.addColorStop(0, 'rgba(6,11,24,0)');
    edge.addColorStop(0.7, 'rgba(6,11,24,0.55)');
    edge.addColorStop(1, 'rgba(6,11,24,0.98)');
    ctx.fillStyle = edge;
    ctx.beginPath();
    ctx.arc(0, 0, cx, 0, TAU);
    ctx.fill();
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.generateMipmaps = false;
    texture.minFilter = T.LinearFilter;
    return texture;
  }

  draw(
    renderer: T.WebGLRenderer | null,
    w: number,
    h: number,
    t: number,
    pan: T.Vector2,
    zoom: number,
    reduced: boolean,
    glints: HTMLElement[],
    reading: boolean,
    tracer: HTMLElement | null,
  ) {
    if (this.size.x !== w || this.size.y !== h) this.resize(w, h);
    const { width, height, portrait } = this.bounds;
    const [u, v] = this.station.focus;
    const camera = this.camera;
    const reset = this.previous.x !== pan.x || this.previous.y !== pan.y || this.previous.z !== zoom;

    const walk = promenade(t, reduced);
    const [lx, ly] = this.station.landing;
    const walking = [lx + walk.offset * 0.072, ly - 0.01 * walk.offset * walk.offset] as const;
    this.ringPoint(...walking, this.feet);

    // She is a screen-space sprite whose feet this camera projects, so her height
    // follows the lens exactly (a zoom is a pure focal-length change): the rest
    // view is pixel-for-pixel what it always was, and up close she frames herself.
    const heightBase = Math.min(height * (portrait ? 0.278 : 0.24), portrait ? 187 : 300);
    const raised = portrait && reading;
    const personHeight = Math.min(heightBase * zoom, h * 4.2);

    // Horizontal: spin around the ring. Vertical: tilt across the full 180°.
    let yaw = pan.x * YAW_RATE;
    let pitch = T.MathUtils.clamp(pan.y * PITCH_RATE, -PITCH_MAX, PITCH_MAX);
    // Zooming in locks the camera onto the guide, so her face fills the frame.
    const lock = raised ? 0 : T.MathUtils.smoothstep(zoom, 1.2, 2.0);
    if (lock > 0) {
      // Aim at her face, not her feet: at full zoom the camera is looking her in
      // the eye instead of at the floor she stands on. World units are pixels at
      // the ring, so her painted height is literally her height.
      const head = this.feet.y + (personHeight / zoom) * 0.88;
      const reach = Math.max(1, Math.hypot(this.feet.x, this.feet.z));
      yaw += wrapAngle(-Math.atan2(this.feet.x, -this.feet.z) - yaw) * lock;
      pitch += (Math.atan2(head, reach) - pitch) * lock;
    }

    const fov = (2 * Math.atan(Math.tan((this.base * Math.PI) / 360) / zoom) * 180) / Math.PI;
    if (Math.abs(fov - this.fov) > 0.01) {
      this.fov = fov;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.set(0, 0, 0);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    // Both caps fade in, so the floor and the sky never pop into view.
    const cap = this.nadir.material as T.MeshBasicMaterial;
    const shell = this.dome.material as T.MeshBasicMaterial;
    // The painting only covers ±~23°. Whenever the frame sees past its top or
    // bottom edge — by tilting or by widening the lens — the cap fades in, so
    // there is never a bare gap between the painting and the sky.
    const half = (fov * Math.PI) / 360;
    const topEdge = Math.atan2(this.flatY(0), this.d);
    const bottomEdge = Math.atan2(this.flatY(1), this.d);
    const over = pitch + half - topEdge;
    const under = bottomEdge - (pitch - half);
    shell.opacity = T.MathUtils.smoothstep(over, 0, 0.18);
    cap.opacity = T.MathUtils.smoothstep(under, 0, 0.18);
    this.nadir.visible = cap.opacity > 0.01;
    this.dome.visible = shell.opacity > 0.01;
    this.stars.visible = shell.opacity > 0.01;

    if (renderer && this.image.complete && this.image.naturalWidth) {
      if (!this.material.map) {
        const texture = new T.Texture(this.image);
        texture.colorSpace = T.SRGBColorSpace;
        texture.needsUpdate = true;
        texture.generateMipmaps = true;
        texture.minFilter = T.LinearMipmapLinearFilter;
        texture.wrapS = T.MirroredRepeatWrapping;
        texture.wrapT = T.ClampToEdgeWrapping;
        this.material.map = texture;
        this.material.needsUpdate = true;
        const cap = this.nadir.material as T.MeshBasicMaterial;
        cap.map = this.floorTexture();
        cap.needsUpdate = true;
        const shell = this.dome.material as T.MeshBasicMaterial;
        shell.map = this.skyTexture();
        shell.needsUpdate = true;
      }
      // The flat art would otherwise sit over the ring; once the panorama is
      // textured, it is the only thing that should be visible.
      this.image.style.visibility = 'hidden';
      if (reset || this.previous.x === Infinity) {
        renderer.render(this.scene, camera);
        this.previous.set(pan.x, pan.y, zoom);
      }
    } else if (!renderer && reset) {
      // Without WebGL: tilt and parallax the flat art, keeping the panorama readable.
      this.image.style.visibility = '';
      this.image.style.transformOrigin = `${((u + 0.5) / 1.5) * 100}% ${v * 100}%`;
      this.image.style.transform = `perspective(${this.d * 2}px) translate(${-pan.x * 9}px,${pan.y * 14}px) rotateY(${T.MathUtils.clamp(pan.x * 22, -38, 38)}deg) rotateX(${T.MathUtils.clamp(-pan.y * 18, -32, 32)}deg) scale(${T.MathUtils.lerp(1, zoom, 0.8)})`;
      this.previous.set(pan.x, pan.y, zoom);
    }

    if (reset) {
      if (tracer) {
        const center = this.project(u, v);
        tracer.style.left = `${center.x}px`;
        tracer.style.top = `${center.y}px`;
        tracer.style.width = `${width * 0.32 * zoom}px`;
        tracer.style.height = `${height * 0.18 * zoom}px`;
      }
      glints.forEach((el, i) => {
        const coords = this.station.glints[i] ?? this.station.focus;
        const pt = this.project(...coords);
        el.style.left = `${pt.x}px`;
        el.style.top = `${pt.y}px`;
      });
    }

    // She is a sprite, so she has to hide while the camera is turned away from
    // her — otherwise she would be pinned to the top edge of the frame.
    const visible = raised || this.facing(this.feet.clone());
    guide.pose = raised
      ? {
          x: w * 0.8 + walk.offset * w * 0.085,
          y: h * 0.285,
          height: Math.min(heightBase * 0.68, h * 0.42),
          yaw: walk.yaw,
          pace: walk.pace,
        }
      : {
          ...this.project(...walking),
          height: personHeight,
          // Up close she turns to face the visitor instead of walking off-frame.
          yaw: wrapAngle(walk.yaw * (1 - lock * 0.9) - yaw),
          pace: visible ? walk.pace : 0,
          tilt: -pitch * 0.45,
          opacity: visible ? 1 : 0,
        };
  }

  hit(x: number, y: number) {
    const p = this.project(...this.station.focus);
    return Math.hypot(x - p.x, y - p.y) < this.bounds.height * 0.21;
  }

  dispose() {
    this.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
    this.nadir.geometry.dispose();
    const cap = this.nadir.material as T.MeshBasicMaterial;
    cap.map?.dispose();
    cap.dispose();
    this.dome.geometry.dispose();
    const shell = this.dome.material as T.MeshBasicMaterial;
    shell.map?.dispose();
    shell.dispose();
    this.stars.geometry.dispose();
    (this.stars.material as T.PointsMaterial).dispose();
  }
}
