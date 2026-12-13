import { MathUtils } from 'three';

/** Position of the guide's feet, projected by the active camera into CSS pixels. */
export type GuidePose = {
  x: number;
  y: number;
  height: number;
  yaw: number;
  pace: number;
  map?: boolean;
  travelling?: boolean;
  swing?: number;
  roll?: number;
  tilt?: number;
  opacity?: number;
};

// One model and one mixer are shared with the original atmosphere add-on. When
// pose is null it uses its original screen-edge patrol, including drag and drop.
export const guide: {
  pose: GuidePose | null;
  next: (() => void) | null;
  enabled: boolean;
  height: number;
} = { pose: null, next: null, enabled: false, height: 1 };

export function promenade(t: number, reduced: boolean) {
  // Walk across the front of the terrace, pausing at either side to face the reader.
  const phase = reduced ? 0 : t % 20;
  const goingRight = phase < 10;
  const p = MathUtils.clamp(((phase % 10) - 6.6) / 3.4, 0, 1);
  const speed = Math.min(1, p * 9, (1 - p) * 9);
  const facing = goingRight ? 1 : -1;
  const offset = facing * (MathUtils.smootherstep(p, 0, 1) * 2 - 1);
  return { offset, pace: speed * 0.82, yaw: facing * (0.15 + speed * 1.14) };
}
