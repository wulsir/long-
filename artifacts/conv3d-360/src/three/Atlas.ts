import * as T from 'three';
import { buildArchitecture, disposeNode, glowTexture } from './Architecture';
import { followTrip, FRONT, INCLINE, layout, tread } from './Stairs';
import type { Trip } from './stations';
import { guide } from './Heroine';

const Y = new T.Vector3(0, 1, 0);
/** drag units → radians of the map's horizontal orbit (360° all the way round) */
const TURN_RATE = 1.9;
/** drag units → radians of the map's vertical orbit (180° top-down) */
const PITCH_RATE = 0.9;
/** Tilt range of the map: from just above eye level all the way to straight down
 *  from overhead. Lower angles fold the route onto itself and read as a wall. */
const PITCH_MIN = 0.46;
const PITCH_MAX = 1.5;

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function makeRig(parent: T.Scene, texture: T.Texture) {
  const swing = new T.Group();
  const gold = new T.MeshPhongMaterial({ color: 0xe3aa4b, emissive: 0x432010, shininess: 75 });
  const cable = new T.CylinderGeometry(0.023, 0.023, 1, 7);
  const left = new T.Mesh(cable, gold);
  const right = left.clone();
  const seat = new T.Mesh(new T.BoxGeometry(1.38, 0.105, 0.54), gold);
  const bar = new T.Mesh(new T.CylinderGeometry(0.059, 0.059, 1.5, 12), gold);
  bar.rotation.z = Math.PI / 2;
  swing.add(left, right, bar, seat);
  const portal = new T.Group();
  const ring = new T.Mesh(
    new T.TorusGeometry(1.18, 0.044, 10, 72),
    new T.MeshBasicMaterial({ color: 0xffdd8a }),
  );
  const second = ring.clone();
  second.scale.setScalar(0.82);
  portal.add(ring, second);
  const glow = new T.SpriteMaterial({
    map: texture,
    blending: T.AdditiveBlending,
    color: 0x76caff,
    depthWrite: false,
  });
  const center = new T.Sprite(glow);
  center.scale.setScalar(5);
  portal.add(center);
  const spark = new T.Mesh(new T.OctahedronGeometry(0.1), new T.MeshBasicMaterial({ color: 0xffebac }));
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const s = spark.clone();
    s.scale.set(0.6, i % 3 === 0 ? 2.4 : 0.85, 1);
    s.rotation.z = -a;
    s.position.set(Math.sin(a) * 1.18, Math.cos(a) * 1.18, 0);
    portal.add(s);
  }
  const crown = new T.Mesh(new T.OctahedronGeometry(0.32), gold);
  crown.scale.y = 1.45;
  swing.add(crown);
  parent.add(portal, swing);
  function hang(rope: T.Mesh, start: T.Vector3, end: T.Vector3) {
    rope.position.lerpVectors(start, end, 0.5);
    rope.scale.y = start.distanceTo(end);
    rope.quaternion.setFromUnitVectors(Y, end.clone().sub(start).normalize());
  }
  return {
    swing,
    portal,
    update(a: T.Vector3, b: T.Vector3, point: T.Vector3, t: number, yaw: number, pivot: T.Vector3) {
      if (swing.visible) {
        const top = pivot;
        const side = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(0.39 * guide.height);
        seat.position.copy(point);
        seat.position.y -= 0.05;
        seat.rotation.y = yaw;
        bar.position.copy(top);
        bar.rotation.y = yaw;
        crown.position.copy(top);
        hang(left, point.clone().add(side), top.clone().add(side));
        hang(right, point.clone().sub(side), top.clone().sub(side));
      } else if (portal.visible) {
        const amount = Math.min(1, t * 5, (1 - t) * 5);
        portal.position.copy(point).setY((t < 0.5 ? a.y : b.y) + 1.11);
        portal.rotation.set(-0.24, yaw, t * 4);
        portal.scale.setScalar(amount);
        glow.opacity = amount;
      }
    },
  };
}

export class Atlas {
  private scene = new T.Scene();
  private camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 420);
  private route;
  private rig;
  private animate;
  private cursor;
  private halo = glowTexture();
  private factor = 1;
  private w = 1;
  private h = 1;
  private pins: { x: number; y: number }[] = [];

  constructor(
    portrait: boolean,
    private artwork: HTMLImageElement,
  ) {
    this.route = layout(portrait);
    this.animate = buildArchitecture(this.route, this.scene, this.halo);
    this.rig = makeRig(this.scene, this.halo);
    this.cursor = new T.Mesh(
      new T.TorusGeometry(2.18, 0.034, 6, 64),
      new T.MeshBasicMaterial({ color: 0xffcb66 }),
    );
    this.cursor.rotation.x = Math.PI / 2;
    this.scene.add(this.cursor);
  }

  get portrait() {
    return this.route.portrait;
  }

  private project(point: T.Vector3) {
    const v = point.clone().project(this.camera);
    return { x: ((v.x + 1) * this.w) / 2, y: ((1 - v.y) * this.h) / 2 };
  }

  pick(x: number, y: number) {
    return this.pins.findIndex((p) => Math.hypot(x - p.x, y - p.y + 0.48 * this.factor) < 2.24 * this.factor);
  }

  draw(
    renderer: T.WebGLRenderer | null,
    fallback: CanvasRenderingContext2D | null,
    labels: (HTMLButtonElement | null)[],
    width: number,
    height: number,
    index: number,
    trip: Trip | null,
    progress: number,
    tick: number,
    drag: T.Vector2,
    zoom: number,
  ) {
    this.w = width;
    this.h = height;
    const world = this.route;
    const feet = world.landings[index];
    const portrait = world.portrait;
    const viewCenter = new T.Vector3(0, 0.74, 0);
    const reserved = Math.min(height * 0.32, portrait ? 188 : 238);
    let scale =
      Math.min(width / (portrait ? 14.6 : 30.8), (height - reserved) / (portrait ? 22.75 : 16.25)) * zoom;
    let turn = drag.x * TURN_RATE;
    let pitch = T.MathUtils.clamp(INCLINE + drag.y * PITCH_RATE, PITCH_MIN, PITCH_MAX);
    let heightShift = portrait ? -0.015 : -0.035;
    // Zooming out far enough pulls back to a full panorama of the archipelago.
    const panorama = T.MathUtils.smoothstep(zoom, 0.94, 0.62);
    if (panorama > 0) {
      turn *= 0.72;
      pitch = T.MathUtils.lerp(pitch, 0.8, panorama * 0.5);
      heightShift = T.MathUtils.lerp(heightShift, portrait ? -0.02 : -0.045, panorama);
    }
    const pose = trip ? followTrip(world, trip, progress) : null;
    const point = pose?.pos ?? feet;
    const roll = pose ? -Math.sin(2 * Math.PI * pose.ease) * 0.135 * pose.swing : 0;
    const pivot = point.clone();
    this.rig.swing.visible = trip?.method === 'swing' && guide.enabled;
    this.rig.portal.visible = trip?.method === 'portal';
    if (pose && trip) {
      const a = world.landings[trip.from],
        b = world.landings[trip.to];
      const track = b.clone().sub(a);
      const sideView = Math.atan2(-track.z, track.x);
      turn = Math.asin(Math.sin(sideView) * 0.85) * (Math.cos(sideView) >= 0 ? 1 : -1) + drag.x * 0.5;
      if (trip.method === 'stairs' && Math.abs(trip.to - trip.from) > 1) turn = -0.36;
      if (trip.method === 'portal') turn = 0.12;
      pitch = (trip.method === 'swing' ? 0.14 : 0.26) + drag.y * 0.3;
      const size = trip.method === 'swing' ? 9.4 : 7.5;
      scale = Math.min(height / size, width / 7.3);
      const intro = T.MathUtils.smoothstep(progress, 0, 0.25);
      const outro = T.MathUtils.smoothstep(progress, 0.76, 1);
      scale *= 0.85 + 0.15 * intro + 0.27 * outro;
      viewCenter.copy(point);
      viewCenter.y += trip.method === 'swing' ? 1.49 : 1.04;
      heightShift = -0.037;
      // The flying crossbar leans with the rider, keeping the ropes aligned
      // with her hands even on long, diagonal swings and at different sizes.
      const drop = Math.max(3.57, guide.height * 2.65);
      pivot.y += drop;
      pivot.addScaledVector(new T.Vector3(Math.cos(turn), 0, -Math.sin(turn)), drop * Math.tan(roll));
      this.rig.update(a, b, point, pose.t, turn, pivot);
    }
    const cam = this.camera;
    const halfW = width / scale / 2,
      halfH = height / scale / 2;
    this.factor = scale;
    cam.left = -halfW;
    cam.right = halfW;
    cam.top = halfH * (1 + 2 * heightShift);
    cam.bottom = cam.top - 2 * halfH;
    // Far enough out that the ring, the flights and every landing stay in front of
    // the camera at any azimuth and at any tilt up to straight above.
    cam.position
      .set(Math.sin(turn) * Math.cos(pitch), Math.sin(pitch), Math.cos(turn) * Math.cos(pitch))
      .multiplyScalar(340)
      .add(viewCenter);
    cam.lookAt(viewCenter);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const actor = this.project(point);
    guide.pose = {
      ...actor,
      map: true,
      travelling: !!trip,
      height: 1.91 * scale,
      pace: pose?.pace ?? 0,
      yaw: trip?.method === 'swing' ? 0 : wrapAngle((pose?.yaw || 0) - turn),
      roll,
      swing: pose?.swing,
      opacity: pose?.opacity,
      tilt: pitch * 0.5,
    };
    this.pins = world.landings.map((p, i) => {
      const pos = this.project(p);
      const label = labels[i];
      if (label) {
        const y = pos.y + scale * 1.3;
        label.style.transform = `translate3d(${pos.x}px,${y}px,0) translateX(-50%)`;
        label.hidden = y < 28 || y > height - 50 || pos.x < 0 || pos.x > width;
      }
      return pos;
    });
    this.cursor.position.copy(feet).add(new T.Vector3(0, 0, -FRONT));
    this.animate(tick, index);
    if (renderer) renderer.render(this.scene, cam);
    else if (fallback) this.paintPlan(fallback, trip, point, progress, turn, pitch, pivot);
  }

  // A projected drawing uses the same route and camera on software-only devices.
  private paintPlan(
    ctx: CanvasRenderingContext2D,
    trip: Trip | null,
    point: T.Vector3,
    progress: number,
    turn: number,
    pitch: number,
    top: T.Vector3,
  ) {
    const s = this.factor;
    ctx.clearRect(0, 0, this.w, this.h);
    const above = (a: T.Vector3, y: number) => a.clone().addScaledVector(Y, y);
    const facet = (vertices: T.Vector3[], color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      vertices.forEach((p, i) => {
        const v = this.project(p);
        if (i === 0) ctx.moveTo(v.x, v.y);
        else ctx.lineTo(v.x, v.y);
      });
      ctx.closePath();
      ctx.fill();
    };
    const line = (a: T.Vector3, b: T.Vector3, w: number, color: string) => {
      const p = this.project(a),
        q = this.project(b);
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    };
    function glow(ctx: CanvasRenderingContext2D, x: number, y: number, sw: number) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, sw);
      g.addColorStop(0, '#fffce6');
      g.addColorStop(0.21, '#ffe2a4');
      g.addColorStop(0.49, '#feba5f66');
      g.addColorStop(1, '#ffbe5900');
      ctx.fillStyle = g;
      ctx.fillRect(x - sw, y - sw, sw * 2, sw * 2);
    }
    for (const flight of this.route.flights) {
      const side = flight.side.clone().multiplyScalar(0.76);
      const depth = flight.direction.clone().multiplyScalar(flight.depth * 0.51);
      const start = tread(flight, 0),
        end = tread(flight, flight.steps - 1);
      const handrail = (sign: number) => {
        const bottom = start.clone().addScaledVector(side, sign);
        const top = end.clone().addScaledVector(side, sign);
        for (let j = 0; j < flight.steps; j++) {
          const p = bottom.clone().lerp(top, j / (flight.steps - 1));
          line(p, above(p, 0.67), 0.072 * s, '#84522c');
          line(above(p, 0.21), above(p, 0.52), 0.096 * s, '#dca850');
        }
        line(above(bottom, 0.63), above(top, 0.63), s * 0.108, '#7a4024');
        line(above(bottom, 0.66), above(top, 0.66), s * 0.078, '#ffd584');
        for (const p of [bottom, top]) {
          const q = this.project(above(p, 0.91));
          line(above(p, 0.71), above(p, 1.12), 0.19 * s, '#ffe5b1');
          glow(ctx, q.x, q.y, s * 0.85);
        }
      };
      const sign = side.dot(this.camera.position.clone().sub(point)) > 0 ? 1 : -1;
      handrail(-sign);
      const a = start.clone().addScaledVector(side, sign);
      const b = end.clone().addScaledVector(side, sign);
      facet([a, b, above(b, -0.37), above(a, -0.37)], '#94623a');
      line(above(a, -0.33), above(b, -0.33), s * 0.09, '#e8bf7f');
      const reversed = this.camera.position.clone().sub(point).dot(flight.direction) > 0;
      for (let i = 0; i < flight.steps; i++) {
        const step = tread(flight, reversed ? i : flight.steps - i - 1);
        const l = step.clone().add(side),
          r = step.clone().sub(side);
        const front = l.clone().sub(depth),
          back = r.clone().sub(depth);
        facet([front, back, above(back, -0.26), above(front, -0.26)], '#807995');
        facet([l.clone().add(depth), r.clone().add(depth), back, front], '#ffe5c0');
        facet(
          [
            step.clone().add(depth).addScaledVector(side, 0.62),
            step.clone().add(depth).addScaledVector(side, -0.62),
            step.clone().sub(depth).addScaledVector(side, -0.62),
            step.clone().sub(depth).addScaledVector(side, 0.62),
          ],
          '#233657',
        );
        line(front, back, s * 0.038, '#ffc374');
      }
      handrail(sign);
    }
    for (let i = this.pins.length - 1; i >= 0; i--) {
      const anchor = this.route.landings[i].clone();
      anchor.z -= FRONT;
      const { x, y } = this.project(anchor);
      if (x < -3 * s || x > this.w + 3 * s || y > this.h + 5 * s || y < -4 * s) continue;
      if (this.artwork.naturalWidth) {
        ctx.drawImage(
          this.artwork,
          (i % 4) * 544,
          Math.floor(i / 4) * 792,
          544,
          792,
          x - 2.72 * s,
          y - 4.6 * s,
          5.44 * s,
          7.92 * s,
        );
      } else {
        ctx.fillStyle = '#1e3655';
        ctx.strokeStyle = '#ffd998';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(x, y, 2.14 * s, Math.sin(pitch) * s * 2.14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        glow(ctx, x, y - s, s * 0.96);
      }
    }
    if (trip?.method === 'swing' && guide.enabled) {
      const horizontal = new T.Vector3(Math.cos(turn), 0, -Math.sin(turn));
      const edge = (pos: T.Vector3, x: number) => pos.clone().addScaledVector(horizontal, x);
      line(edge(point, -0.66), edge(point, 0.66), 0.12 * s, '#a97642');
      line(edge(top, -0.74), edge(top, 0.74), 0.12 * s, '#f6d695');
      line(edge(point, -0.66), edge(point, 0.66), 0.052 * s, '#ffe8a4');
      const grip = 0.39 * guide.height;
      for (const x of [-grip, grip]) line(edge(top, x), edge(point, x), 0.04 * s, '#edc385');
      const q = this.project(top);
      glow(ctx, q.x, q.y, 0.7 * s);
    }
    if (trip?.method === 'portal') {
      const { x, y } = this.project(point);
      const radius = s * 1.2 * Math.sin(Math.PI * progress);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffda8e';
      for (const r of [1, 0.96, 0.81]) {
        ctx.beginPath();
        ctx.arc(x, y - s, radius * r, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 14; i++) {
        const a = (progress + i / 14) * 2 * Math.PI;
        glow(ctx, x + radius * Math.cos(a), y - s + radius * Math.sin(a), s * 0.32);
      }
    }
  }

  dispose() {
    disposeNode(this.scene);
  }
}
