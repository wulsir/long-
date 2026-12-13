import { MathUtils, Vector3 } from 'three';
import { STATIONS, type Trip } from './stations';

export const INCLINE = 0.39;
export const FRONT = 0.8;
const PAD = 1.58;
const rise = 1.56;

export type Flight = {
  start: Vector3;
  end: Vector3;
  direction: Vector3;
  side: Vector3;
  length: number;
  steps: number;
  depth: number;
  yaw: number;
};

export function layout(portrait: boolean) {
  const columns = portrait ? 2 : 4;
  const rows = STATIONS.length / columns;
  const landings = STATIONS.map((_, i) => {
    const row = Math.floor(i / columns);
    const order = (i % columns) - (columns - 1) / 2;
    const gutter = portrait ? 1.12 : 1.47;
    const x = row % 2 === 0 ? order * 7.15 - gutter : -order * 7.15 + gutter;
    const y = (i - (STATIONS.length - 1) / 2) * rise;
    // Tier the landings in depth as well as altitude. Every flight still rises
    // by the same amount when the layout folds into four rows on a phone.
    const projected = (row - (rows - 1) / 2) * (portrait ? 5.65 : 7.35) + order * (portrait ? 0.58 : 0.68);
    const z = (y * Math.cos(INCLINE) - projected) / Math.sin(INCLINE);
    return new Vector3(x, y, z);
  });
  const flights = landings.slice(1).map((end, index): Flight => {
    const start = landings[index];
    const direction = end.clone().sub(start).setY(0);
    const length = direction.length();
    direction.normalize();
    const side = new Vector3(direction.z, 0, -direction.x);
    const steps = Math.round((length - PAD * 2) / 0.345);
    const depth = (length - PAD * 2) / steps;
    return { start, end, direction, side, length, steps, depth, yaw: Math.atan2(direction.x, direction.z) };
  });
  return { landings, flights, portrait };
}

export type Route = ReturnType<typeof layout>;

// Geometry, camera and character use exactly the same footpath, in either direction.
export function tread(flight: Flight, i: number) {
  const { start, direction, steps, depth } = flight;
  const point = start.clone().addScaledVector(direction, PAD + (i + 0.5) * depth);
  point.y += ((i + 1) / (steps + 1)) * rise;
  return point;
}

export function onFlight(flight: Flight, t: number) {
  const { start, direction, length, steps, depth } = flight;
  const dist = t * length;
  const step = MathUtils.clamp((dist - PAD) / depth + 0.5, 0, steps + 1);
  const n = Math.floor(step);
  const pos = start.clone().addScaledVector(direction, dist);
  const progress = MathUtils.smoothstep(step - n, 0.08, 0.9);
  pos.y += ((n + progress) * rise) / (steps + 1);
  pos.y += 0.036 * Math.abs(Math.sin((dist / depth) * Math.PI));
  return pos;
}

export function followTrip(route: Route, trip: Trip, progress: number) {
  const a = route.landings[trip.from];
  const b = route.landings[trip.to];
  const delta = trip.to - trip.from;
  const distance = Math.abs(delta);
  const t = MathUtils.clamp((progress - 0.085) / 0.79, 0, 1);
  const ease = MathUtils.smoothstep(t, 0, 1);
  const height = Math.sin(ease * Math.PI);
  let pos = a.clone().lerp(b, ease);
  let direction = b.clone().sub(a);
  let opacity = 1;
  let swing = 0;
  let pace = 0;
  if (trip.method === 'stairs') {
    const flightFraction = MathUtils.clamp((t * 0.76 + ease * 0.24) * distance, 0, distance);
    const leg = Math.min(distance - 1, Math.floor(flightFraction));
    const upwards = delta > 0;
    const flight = route.flights[upwards ? trip.from + leg : trip.from - 1 - leg];
    const time = flightFraction - leg;
    pos = onFlight(flight, upwards ? time : 1 - time);
    direction = flight.direction.clone().multiplyScalar(Math.sign(delta));
    pace = Math.min(1.94, 1.43 + 0.11 * distance) * Math.min(1, t * 24, (1 - t) * 24);
  } else if (trip.method === 'swing') {
    // Swing out towards the viewer so the seat clears intermediate islands.
    swing = Math.min(1, height * 4);
    pos.z += height * 3.5;
    pos.y += (2.7 + Math.min(1.2, distance * 0.2)) * height;
  } else {
    pos = (t < 0.5 ? a : b).clone();
    opacity = 1 - MathUtils.smoothstep(t, 0.1, 0.39) + MathUtils.smoothstep(t, 0.61, 0.9);
    pos.y += (1 - opacity) * 0.58;
    direction.set(0, 0, 1);
  }
  const yaw =
    trip.method === 'stairs' ? Math.atan2(direction.x, direction.z) : Math.sign(direction.x) * 0.56 * swing;
  return { pos, yaw, pace, swing, opacity, t, ease };
}
