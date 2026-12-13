import * as T from 'three';
import { FRONT, tread, type Route } from './Stairs';
import { STATIONS } from './stations';

const TAU = Math.PI * 2;
const brass = 0xdba766;
const edge = 0xffdf91;
const navy = 0x19294d;
const marble = 0xe3d6c8;
const bronze = 0x825031;
const Y = new T.Vector3(0, 1, 0);

type Shape = 'block' | 'drum' | 'dome' | 'ball' | 'orb' | 'diamond' | 'fern' | 'ring' | 'wire' | 'spire';
type Dimensions = [number, number, number];

function geometries() {
  return {
    block: new T.BoxGeometry(),
    drum: new T.CylinderGeometry(1, 1, 1, 32),
    dome: new T.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2),
    ball: new T.SphereGeometry(1, 16, 12),
    orb: new T.SphereGeometry(1, 10, 8),
    diamond: new T.OctahedronGeometry(),
    fern: new T.DodecahedronGeometry(),
    ring: new T.TorusGeometry(1, 0.047, 6, 48),
    wire: new T.TorusGeometry(1, 0.012, 5, 48),
    spire: new T.ConeGeometry(1, 1, 8),
  };
}

// Batch the many balusters, carved rims and marble steps by primitive, not by
// island. The static architecture needs just a handful of draw calls.
class Masonry {
  private shapes = geometries();
  private material = new T.MeshPhongMaterial({ shininess: 35, specular: 0x676366 });
  private unlit = new T.MeshBasicMaterial();
  private pieces = new Map<Shape, { matrix: T.Matrix4; color: T.Color }[]>();
  private dummy = new T.Object3D();

  add(
    kind: Shape,
    color: T.ColorRepresentation,
    p: T.Vector3,
    scale: Dimensions,
    rotation: Dimensions = [0, 0, 0],
  ) {
    const dummy = this.dummy;
    dummy.position.copy(p);
    dummy.scale.set(...scale);
    dummy.rotation.set(...rotation);
    dummy.updateMatrix();
    if (!this.pieces.has(kind)) this.pieces.set(kind, []);
    this.pieces.get(kind)!.push({ matrix: dummy.matrix.clone(), color: new T.Color(color) });
  }

  strut(a: T.Vector3, b: T.Vector3, radius: number, color: number) {
    const dir = b.clone().sub(a);
    const rot = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(Y, dir.normalize()));
    this.add(
      'block',
      color,
      a.clone().lerp(b, 0.5),
      [radius, a.distanceTo(b), radius],
      [rot.x, rot.y, rot.z],
    );
  }

  finish(parent: T.Object3D) {
    this.pieces.forEach((list, kind) => {
      const m = new T.InstancedMesh(
        this.shapes[kind],
        kind === 'orb' ? this.unlit : this.material,
        list.length,
      );
      list.forEach(({ matrix, color }, i) => {
        m.setMatrixAt(i, matrix);
        m.setColorAt(i, color);
      });
      parent.add(m);
    });
    this.pieces.clear();
  }
}

function floorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 768;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(384, 384);
  const gradient = ctx.createRadialGradient(0, -90, 10, 0, 0, 390);
  gradient.addColorStop(0, '#496594');
  gradient.addColorStop(0.68, '#182646');
  gradient.addColorStop(0.7, '#c69e63');
  gradient.addColorStop(0.71, '#253762');
  gradient.addColorStop(1, '#0f1730');
  ctx.fillStyle = gradient;
  ctx.fillRect(-384, -384, 768, 768);
  ctx.strokeStyle = '#ffc574';
  ctx.lineWidth = 2;
  for (const radius of [40, 108, 164, 169, 231, 270, 299, 307, 338, 370, 380]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < 96; i++) {
    ctx.rotate(TAU / 96);
    ctx.fillStyle = '#ffe5a0';
    ctx.fillRect(-1.5, 343, 3, i % 4 === 0 ? 25 : 12);
    if (i % 4 === 0) {
      ctx.beginPath();
      ctx.moveTo(0, 289);
      ctx.lineTo(24, 321);
      ctx.lineTo(0, 339);
      ctx.lineTo(-24, 321);
      ctx.closePath();
      ctx.stroke();
    }
    if (i % 12 === 0) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-36, 70);
      ctx.lineTo(0, i % 24 === 0 ? 285 : 192);
      ctx.lineTo(36, 70);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ac692f';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-36, 70);
      ctx.lineTo(0, i % 24 === 0 ? 285 : 192);
      ctx.fill();
    }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
  g.addColorStop(0, '#ffffef');
  g.addColorStop(0.11, '#fffbddaa');
  g.addColorStop(0.27, '#fff9e44a');
  g.addColorStop(1, '#fff3ce00');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}

function glow(group: T.Object3D, p: T.Vector3, size: number, color: T.ColorRepresentation, tex: T.Texture) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      color,
      map: tex,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  sprite.position.copy(p);
  sprite.scale.setScalar(size);
  group.add(sprite);
  return sprite;
}

function landmark(index: number, tex: T.Texture) {
  const m = new Masonry();
  const g = new T.Group();
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const tint = STATIONS[index].tint;
  const center = new T.Vector3();
  const goldRing = (r: number, a: number, b: number, thickness: 'ring' | 'wire' = 'ring') =>
    m.add(thickness, brass, center, [r, r, r], [a, b, 0]);
  switch (index) {
    case 0: {
      m.add('ball', 0x214b90, center, [0.76, 0.76, 0.76]);
      goldRing(1.23, 0, 0.2);
      goldRing(1.02, 1.07, -0.52);
      goldRing(1.38, 1.02, 0.42, 'wire');
      goldRing(0.8, 0, -1, 'wire');
      goldRing(0.8, 1.2, 0, 'wire');
      for (let i = 0; i < 18; i++) {
        const a = (TAU * i) / 18;
        m.add('orb', edge, v(1.23 * Math.cos(a), 1.23 * Math.sin(a), 0), [0.052, 0.052, 0.052]);
      }
      m.add('ball', edge, v(1.15, 0.64, 0), [0.19, 0.19, 0.19]);
      m.add('ball', brass, v(-1.18, -0.47, 0), [0.13, 0.13, 0.13]);
      glow(g, v(0.2, 0.25, 0.75), 1.1, '#b2dcff', tex);
      break;
    }
    case 1: {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        m.add('ring', edge, center, [1.43, 0.56, 0.77], [0, 0, a]);
        const sign = i === 0 ? -1 : 1;
        const p = v(sign * 1.43 * Math.cos(a), sign * 1.43 * Math.sin(a), 0);
        m.add('orb', tint, p, [0.17, 0.17, 0.17]);
        glow(g, p, 1.3, tint, tex);
      }
      for (let i = 0; i < 7; i++) {
        m.add(
          'ball',
          i % 2 ? 0x269fbe : brass,
          v(0.28 * Math.sin(i * 2), 0.26 * Math.cos(i * 2), 0.21 * Math.cos(i)),
          [0.29, 0.29, 0.29],
        );
      }
      break;
    }
    case 2: {
      goldRing(1.16, 0, 0);
      goldRing(0.94, 0, 0);
      goldRing(1.32, 0, 0, 'wire');
      for (let i = 0; i < 10; i++) {
        const a = (TAU * i) / 10;
        m.add(
          'diamond',
          i % 2 ? 0x9c49dd : brass,
          v(1.18 * Math.sin(a), 1.18 * Math.cos(a), 0),
          [0.15, 0.33, 0.15],
          [0, 0, -a],
        );
        m.add('wire', 0xe5aeff, center, [0.2 + i * 0.071, 0.33 + i * 0.066, 0.95], [0, 0, a * 0.5]);
      }
      glow(g, center, 3.6, 0xb664ff, tex);
      break;
    }
    case 3: {
      for (const s of [-1, 1]) {
        m.add('block', brass, v(0.6 * s, -0.1, 0), [1.34, 0.21, 1.84], [0.84, 0, s * 0.34]);
        m.add('block', 0xffebbe, v(0.6 * s, 0.01, 0.13), [1.2, 0.22, 1.69], [0.84, 0, s * 0.31]);
        m.add('block', 0xffedcf, v(0.47 * s, 0.29, 0.32), [1.2, 0.04, 1.61], [0.84, 0, s * 0.75]);
      }
      m.add('diamond', 0x65e6ff, v(0, 1.18, 0), [0.25, 0.52, 0.25]);
      glow(g, v(0, 0.99, 0), 2, tint, tex);
      break;
    }
    case 4: {
      m.add('drum', navy, center, [1.06, 0.26, 1.06], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 12; i++) {
        const a = (TAU * i) / 12;
        m.add(
          'block',
          edge,
          v(Math.sin(a) * 0.87, Math.cos(a) * 0.87, 0.14),
          [0.058, 0.17, 0.08],
          [0, 0, -a],
        );
        m.add('diamond', brass, v(Math.sin(a) * 1.15, Math.cos(a) * 1.15, 0), [0.11, 0.36, 0.13], [0, 0, -a]);
      }
      m.strut(v(0, 0, 0.19), v(-0.55, 0.32, 0.19), 0.09, edge);
      m.strut(v(0, 0, 0.19), v(0.42, 0.68, 0.19), 0.07, edge);
      m.add('ring', brass, v(0, 0, 0.16), [1, 1, 1]);
      break;
    }
    case 5: {
      for (let i = -2; i <= 2; i++) {
        const h = 2.6 - Math.abs(i) * 0.62;
        const color = [0x41d9ba, 0x468af8, 0x41e58f, 0xff9961, 0x04bdbf][i + 2];
        m.add('block', color, v(i * 0.51, h / 2 - 1.12, 0), [0.4, h, 0.4], [0, Math.PI / 4, 0]);
        m.add('diamond', color, v(i * 0.51, h - 1.12, 0), [0.29, 0.48, 0.29]);
        m.add('block', edge, v(i * 0.51, h - 1.12, 0), [0.43, 0.054, 0.43], [0, Math.PI / 4, 0]);
        glow(g, v(i * 0.51, h - 1.03, 0.33), 1.2, color, tex);
      }
      break;
    }
    case 6: {
      for (let i = 0; i < 10; i++) {
        const a = (i * TAU) / 10;
        const x = Math.sin(a),
          z = Math.cos(a);
        m.add('drum', marble, v(x, -0.27, z), [0.082, 1.72, 0.082]);
        m.add('orb', edge, v(x * 0.86, 0.45, z * 0.86), [0.12, 0.16, 0.12]);
      }
      m.add('dome', 0x1a4972, v(0, 0.59, 0), [1.06, 1, 1.06]);
      m.add('drum', brass, v(0, 0.58, 0), [1.2, 0.17, 1.2]);
      m.add('spire', edge, v(0, 1.77, 0), [0.15, 0.74, 0.15]);
      m.add('drum', 0xe79935, v(0, -0.38, 0), [0.54, 1.68, 0.54]);
      glow(g, v(0, 0, 1), 2, tint, tex);
      break;
    }
    case 7: {
      for (const x of [-0.65, 0, 0.65]) m.strut(v(0, 0, 0), v(x, -1.42, 0.65 - Math.abs(x)), 0.1, brass);
      const rod = (x: number, length: number, radius: number, color: number) =>
        m.add('drum', color, v(x, 0.6 * x + 0.21, 0), [radius, length, radius], [0, 0, -1.03]);
      rod(-0.74, 1.34, 0.26, brass);
      rod(0.42, 1.8, 0.46, navy);
      rod(0.05, 0.08, 0.49, brass);
      rod(1.2, 0.26, 0.55, brass);
      rod(1.31, 0.07, 0.44, 0x5bb6ed);
      rod(-0.29, 0.25, 0.52, brass);
      glow(g, v(1.43, 1, 0), 1.45, tint, tex);
      break;
    }
  }
  m.finish(g);
  return g;
}

export function buildArchitecture(route: Route, scene: T.Scene, halo: T.Texture) {
  const stone = new Masonry();
  const dial = new T.MeshPhongMaterial({ map: floorTexture(), shininess: 30 });
  const floor = new T.CircleGeometry(2.065, 64);
  const landmarks: T.Group[] = [];
  const beacons: T.Sprite[] = [];
  const offset = (v: T.Vector3, x: number, y: number, z: number) => new T.Vector3(v.x + x, v.y + y, v.z + z);
  let seed = 94;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lamp = (base: T.Vector3) => {
    stone.add('block', brass, offset(base, 0, 0.05, 0), [0.27, 0.14, 0.27]);
    stone.add('orb', 0xffedbd, offset(base, 0, 0.27, 0), [0.13, 0.21, 0.13]);
    stone.add('spire', brass, offset(base, 0, 0.54, 0), [0.19, 0.26, 0.19]);
    glow(scene, offset(base, 0, 0.26, 0.13), 1.5, 0xfda73b, halo);
  };
  route.landings.forEach((feet, index) => {
    const color = STATIONS[index].tint;
    const origin = offset(feet, 0, 0, -FRONT);
    const p = (x: number, y: number, z: number) => offset(origin, x, y, z);
    const layers = [
      [2.15, -0.1, 0.19, marble],
      [2.19, -0.208, 0.065, edge],
      [2.05, -0.47, 0.5, navy],
      [2.16, -0.74, 0.09, brass],
      [1.91, -0.86, 0.18, marble],
      [1.7, -0.99, 0.1, brass],
      [1.48, -1.1, 0.2, navy],
      [1.14, -1.24, 0.13, bronze],
    ];
    for (const [radius, y, height, col] of layers)
      stone.add('drum', col, p(0, y, 0), [radius, height, radius]);
    stone.add('spire', navy, p(0, -1.63, 0), [1.17, 1.04, 1.17], [Math.PI, 0, 0]);
    stone.add('diamond', brass, p(0, -2.05, 0), [0.29, 0.5, 0.29]);
    stone.add('orb', color, p(0, -2.56, 0), [0.09, 0.13, 0.09]);
    beacons.push(glow(scene, p(0, -2.55, 0), 1.5, color, halo));
    const panel = new T.Mesh(floor, dial);
    panel.rotation.x = -Math.PI / 2;
    panel.position.copy(origin);
    scene.add(panel);
    for (let j = 0; j < 32; j++) {
      const a = ((j + 0.5) * TAU) / 32;
      const x = Math.sin(a),
        z = Math.cos(a);
      stone.add('block', brass, p(x * 2.046, -0.47, z * 2.046), [0.056, 0.48, 0.069], [0, a, 0]);
      stone.add(
        'diamond',
        j % 2 ? brass : edge,
        p(Math.sin(a - TAU / 64) * 2.06, -0.47, Math.cos(a - TAU / 64) * 2.06),
        [0.075, 0.186, 0.073],
        [0, a, 0],
      );
      if (j % 2 === 1)
        stone.add(
          'spire',
          0x496285,
          p(x * 1.46, -1.23, z * 1.46),
          [0.31, 0.45 + 0.46 * rand(), 0.31],
          [Math.PI, a, 0],
        );
      if (z < -0.25 && Math.abs(x) > 0.36) {
        stone.add('block', marble, p(x * 2, 0.3, z * 2), [0.155, 0.64, 0.155], [0, a, 0]);
        stone.add('block', brass, p(x * 2, 0.62, z * 2), [0.43, 0.083, 0.125], [0, a, 0]);
        if (j === 10 || j === 21) lamp(p(x * 2, 0.66, z * 2));
      }
    }
    for (const sign of [-1, 1]) {
      const crown = p(sign * 1.41, 1.02, -1.05);
      const palette =
        index % 3 === 0
          ? [0xffbd41, 0xd56518, 0x993626]
          : index % 3 === 1
            ? [0x1cad9e, 0x21618a, 0x3cd3c1]
            : [0x9557b4, 0x5c529a, 0xcc85ce];
      stone.strut(p(sign * 1.43, 0, -1.05), crown, 0.1, bronze);
      for (let j = 0; j < 19; j++) {
        const size = 0.14 + 0.17 * rand();
        stone.add(
          'fern',
          palette[j % 3],
          offset(crown, rand() * 0.84 - 0.42, rand() * 0.47 - (j % 4 === 0 ? 0.28 : 0), rand() * 0.7 - 0.28),
          [size, size * 0.88, size],
          [rand(), rand(), rand()],
        );
        const x = sign * (0.58 + rand() * 0.76);
        const z = Math.sqrt(4.1 - x * x);
        stone.add('fern', j % 4 ? 0x145758 : palette[0], p(x, 0.14 - 0.34 * rand(), z), [0.2, size, 0.21]);
        if (j % 3 === 0) stone.add('orb', edge, p(x, 0.22, z + 0.07), [0.035, 0.055, 0.035]);
      }
      lamp(p(sign * 1.29, 0.2, 1.59));
    }
    stone.add('drum', navy, p(0, 0.16, -0.59), [1.02, 0.34, 1.02]);
    stone.add('drum', brass, p(0, 0.32, -0.59), [1.07, 0.09, 1.07]);
    stone.add('drum', marble, p(0, 0.41, -0.59), [0.88, 0.13, 0.88]);
    const model = landmark(index, halo);
    model.position.copy(p(0, index === 3 ? 1.39 : 1.85, -0.59));
    landmarks.push(model);
    scene.add(model);
  });

  route.flights.forEach((flight) => {
    const { steps, yaw, depth, direction, side } = flight;
    const angle: Dimensions = [0, yaw, 0];
    const from = tread(flight, 0);
    const to = tread(flight, steps - 1);
    for (let j = 0; j < steps; j++) {
      const here = tread(flight, j);
      stone.add('block', marble, offset(here, 0, -0.145, 0), [1.52, 0.286, depth + 0.018], angle);
      stone.add('block', navy, offset(here, 0, 0.003, 0), [0.89, 0.014, depth], angle);
      const lip = here.clone().addScaledVector(direction, -depth * 0.5);
      stone.add('block', brass, lip, [1.55, 0.044, 0.049], angle);
      for (const sign of [-1, 1]) {
        const post = here.clone().addScaledVector(side, 0.729 * sign);
        stone.add('block', bronze, offset(post, 0, 0.32, 0), [0.078, 0.64, 0.078], angle);
        stone.add('block', brass, offset(post, 0, 0.39, 0), [0.108, 0.12, 0.108], angle);
        if (j === 0 || j === steps - 1) lamp(offset(post, 0, 0.64, 0));
      }
    }
    for (const sign of [-1, 1]) {
      for (const h of [-0.24, 0.63]) {
        const d = side
          .clone()
          .multiplyScalar(0.73 * sign)
          .setY(h);
        stone.strut(from.clone().add(d), to.clone().add(d), h > 0 ? 0.092 : 0.156, brass);
      }
    }
  });
  stone.finish(scene);
  scene.add(new T.HemisphereLight(0xfff3ea, 0x5751a9, 1.58));
  const key = new T.DirectionalLight(0xffecc8, 2.1);
  key.position.set(-6, 10, 5);
  const rim = new T.DirectionalLight(0xffcf9d, 2.9);
  rim.position.set(3, 5, -8);
  scene.add(key, rim);
  return (time: number, active: number) => {
    landmarks.forEach((model, index) => {
      model.rotation.y = index === 0 || index === 1 ? time * 0.38 : Math.sin(time * 0.64 + index) * 0.2;
      if ([0, 1, 2, 3].includes(index))
        model.position.y =
          route.landings[index].y + (index === 3 ? 1.4 : 1.87) + Math.sin(time * 1.5 + index) * 0.085;
      beacons[index].scale.setScalar(index === active ? 3 + Math.sin(time * 2) * 0.35 : 1.3);
    });
  };
}

export function disposeNode(root: T.Object3D) {
  const resources = new Set<{ dispose(): void }>();
  root.traverse((object) => {
    const mesh = object as T.Mesh;
    if (mesh.geometry && !(object instanceof T.Sprite)) resources.add(mesh.geometry);
    if (mesh instanceof T.InstancedMesh) resources.add(mesh);
    if (mesh.material) {
      for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        resources.add(mat);
        const tex = (mat as T.MeshBasicMaterial).map;
        if (tex) resources.add(tex);
      }
    }
  });
  for (const resource of resources) resource.dispose();
  root.clear();
}
