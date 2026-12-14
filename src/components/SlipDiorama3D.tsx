import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

interface SlipDiorama3DProps {
  formula: string;
  freq: number;
  wavelength: number;
  dark: boolean;
}

export function SlipDiorama3D({ formula, freq, wavelength, dark }: SlipDiorama3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef({ freq, wavelength, dark });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMounted(true);
          io.disconnect();
        }
      },
      { rootMargin: '90px' },
    );
    io.observe(mountRef.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    paramsRef.current = { freq, wavelength, dark };
  }, [freq, wavelength, dark]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !mounted) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const surface = document.createElement('canvas');
      const context = surface.getContext('webgl2', { alpha: true, antialias: true });
      if (!context) return;
      renderer = new THREE.WebGLRenderer({ canvas: surface, context, antialias: true, alpha: true });
    } catch {
      return;
    }

    const getSize = () => ({
      w: Math.max(1, container.clientWidth),
      h: Math.max(1, container.clientHeight),
    });

    const { w, h } = getSize();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    container.dataset.live = 'true';

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 60);
    camera.position.set(0, 1.55, 6.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enableZoom = false;
    controls.enablePan = false;
    // Hold either mouse button to turn the diorama; never on hover alone.
    controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
    controls.minPolarAngle = 0.45;
    controls.maxPolarAngle = Math.PI * 0.62;
    // The right button rotates, so keep the browser menu from popping up.
    const noMenu = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('contextmenu', noMenu);

    const hemi = new THREE.HemisphereLight('#fffaf0', '#9f9687', 1.8);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#fff0d8', 1.7);
    key.position.set(4, 6, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight('#c47a3a', 0.8);
    rim.position.set(-5, 2, -4);
    scene.add(rim);

    // Subtle 3D floor grid
    const grid = new THREE.GridHelper(10, 16, 0x8a847b, 0x8a847b);
    grid.position.y = -1.25;
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.16;
    });
    scene.add(grid);

    // Shared materials
    const brass = new THREE.MeshStandardMaterial({ color: '#c9a66b', metalness: 0.37, roughness: 0.24 });
    const sage = new THREE.MeshStandardMaterial({ color: '#4f5f53', metalness: 0.28, roughness: 0.34 });
    const amber = new THREE.MeshStandardMaterial({
      color: '#c47a3a',
      metalness: 0.22,
      roughness: 0.22,
      emissive: '#c47a3a',
      emissiveIntensity: 0.12,
    });
    const cream = new THREE.MeshStandardMaterial({ color: '#ede6d9', metalness: 0.08, roughness: 0.42 });

    let updateFn: (t: number) => void = () => {};

    if (formula === 'v = fλ') {
      camera.position.set(0.4, 1.45, 6.4);
      const count = 48;
      const span = 6.6;
      const beadGeo = new THREE.SphereGeometry(0.085, 10, 8);
      const beads: THREE.Mesh[] = [];
      const stems: THREE.Line[] = [];

      // Equilibrium brass axis
      const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, span + 0.4, 12), brass);
      axis.rotation.z = Math.PI / 2;
      scene.add(axis);

      for (let i = 0; i < count; i++) {
        const x = -span / 2 + (i / (count - 1)) * span;
        const m = new THREE.Mesh(beadGeo, i % 6 === 0 ? amber : sage);
        m.position.set(x, 0, 0);
        scene.add(m);
        beads.push(m);

        const sg = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x, 0, 0),
          new THREE.Vector3(x, 0.01, 0),
        ]);
        const sl = new THREE.Line(
          sg,
          new THREE.LineBasicMaterial({ color: '#8a847b', transparent: true, opacity: 0.35 }),
        );
        scene.add(sl);
        stems.push(sl);
      }

      // Smooth connecting wave curve line (front + subtle secondary back ribbon for 3D depth)
      const curvePts = new Float32Array(count * 3);
      const curveGeo = new THREE.BufferGeometry();
      curveGeo.setAttribute('position', new THREE.BufferAttribute(curvePts, 3));
      const curveLine = new THREE.Line(
        curveGeo,
        new THREE.LineBasicMaterial({ color: '#c47a3a', linewidth: 2 }),
      );
      scene.add(curveLine);

      const backPts = new Float32Array(count * 3);
      const backGeo = new THREE.BufferGeometry();
      backGeo.setAttribute('position', new THREE.BufferAttribute(backPts, 3));
      const backLine = new THREE.Line(
        backGeo,
        new THREE.LineBasicMaterial({ color: '#4f5f53', transparent: true, opacity: 0.45 }),
      );
      scene.add(backLine);

      // Sculptural translucent 3D wave ribbon mesh
      const ribbonPos = new Float32Array(count * 2 * 3);
      const ribbonIdx: number[] = [];
      for (let i = 0; i < count - 1; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        ribbonIdx.push(a, b, c, b, d, c);
      }
      const ribbonGeo = new THREE.BufferGeometry();
      ribbonGeo.setAttribute('position', new THREE.BufferAttribute(ribbonPos, 3));
      ribbonGeo.setIndex(ribbonIdx);
      const ribbonMat = new THREE.MeshStandardMaterial({
        color: '#c47a3a',
        metalness: 0.18,
        roughness: 0.35,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      scene.add(new THREE.Mesh(ribbonGeo, ribbonMat));

      // Wavelength caliper markers
      const calL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 12), amber);
      const calR = calL.clone();
      calL.rotation.x = Math.PI;
      calR.rotation.x = Math.PI;
      scene.add(calL, calR);
      const calBarGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-1, 1.05, 0),
        new THREE.Vector3(1, 1.05, 0),
      ]);
      const calBar = new THREE.Line(
        calBarGeo,
        new THREE.LineBasicMaterial({ color: '#c47a3a', transparent: true, opacity: 0.85 }),
      );
      scene.add(calBar);

      updateFn = (t) => {
        const { freq: f, wavelength: lam } = paramsRef.current;
        const visualLam = THREE.MathUtils.mapLinear(lam, 1.5, 8.0, 1.35, 5.2);
        const k = (Math.PI * 2) / visualLam;
        const omega = f * 2.5;
        const amp = 0.72;

        const cAttr = curveGeo.getAttribute('position') as THREE.BufferAttribute;
        const bAttr = backGeo.getAttribute('position') as THREE.BufferAttribute;
        const rAttr = ribbonGeo.getAttribute('position') as THREE.BufferAttribute;

        for (let i = 0; i < count; i++) {
          const x = -span / 2 + (i / (count - 1)) * span;
          const y = Math.sin(k * x - omega * t) * amp;
          const yBack = Math.sin(k * x - omega * t + 0.42) * amp * 0.82;
          beads[i].position.y = y;
          beads[i].scale.setScalar(0.92 + Math.abs(y) * 0.25);
          cAttr.setXYZ(i, x, y, 0);
          bAttr.setXYZ(i, x, yBack, -0.58);
          rAttr.setXYZ(i * 2, x, y, 0);
          rAttr.setXYZ(i * 2 + 1, x, yBack, -0.58);

          const sAttr = stems[i].geometry.getAttribute('position') as THREE.BufferAttribute;
          sAttr.setXYZ(1, x, y, 0);
          sAttr.needsUpdate = true;
        }
        cAttr.needsUpdate = true;
        bAttr.needsUpdate = true;
        rAttr.needsUpdate = true;
        ribbonGeo.computeVertexNormals();

        // Track wavelength caliper centered on scene
        const half = Math.min(span * 0.46, visualLam / 2);
        calL.position.set(-half, 1.02, 0);
        calR.position.set(half, 1.02, 0);
        const cb = calBarGeo.getAttribute('position') as THREE.BufferAttribute;
        cb.setXYZ(0, -half, 1.1, 0);
        cb.setXYZ(1, half, 1.1, 0);
        cb.needsUpdate = true;
      };
    } else if (formula === 'T = 2π√(L/g)') {
      camera.position.set(0.8, 0.9, 5.4);
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 16), brass);
      topBar.rotation.z = Math.PI / 2;
      topBar.position.y = 1.25;
      scene.add(topBar);
      [-1.1, 1.1].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.5, 12), brass);
        leg.position.set(x, 0, 0);
        scene.add(leg);
      });
      const pivot = new THREE.Group();
      pivot.position.set(0, 1.22, 0);
      scene.add(pivot);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 2.0, 10), sage);
      rod.position.y = -1.0;
      pivot.add(rod);
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 32), amber);
      bob.position.y = -2.02;
      pivot.add(bob);
      updateFn = (t) => {
        pivot.rotation.z = Math.sin(t * 2.1) * 0.48;
      };
    } else if (formula === 's = ½gt²') {
      camera.position.set(1.0, 0.8, 5.6);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.7, 12), brass);
      pillar.position.set(-1.5, 0.1, 0);
      scene.add(pillar);
      for (let i = 0; i <= 5; i++) {
        const tick = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.02), brass);
        tick.position.set(-1.42, -1.2 + i * 0.5, 0);
        scene.add(tick);
      }
      const heavy = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 32), brass);
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 32), sage);
      heavy.position.x = -0.45;
      light.position.x = 0.65;
      scene.add(heavy, light);
      updateFn = (t) => {
        const cycle = (t * 0.72) % 1.4;
        const fall = Math.min(1, cycle);
        const y = 1.25 - 2.15 * fall * fall;
        heavy.position.y = y;
        light.position.y = y - 0.12;
      };
    } else if (formula === 'F₁₂ = −F₂₁') {
      camera.position.set(0.6, 1.1, 5.5);
      const boxA = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), sage);
      const boxB = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), amber);
      boxA.position.set(-0.52, -0.5, 0);
      boxB.position.set(0.52, -0.5, 0);
      scene.add(boxA, boxB);
      const arrowL = new THREE.ArrowHelper(
        new THREE.Vector3(-1, 0, 0),
        new THREE.Vector3(-0.05, 0.4, 0),
        1.4,
        0x4f5f53,
        0.28,
        0.18,
      );
      const arrowR = new THREE.ArrowHelper(
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(0.05, 0.4, 0),
        1.4,
        0xc47a3a,
        0.28,
        0.18,
      );
      scene.add(arrowL, arrowR);
      updateFn = (t) => {
        const push = 0.5 + 0.5 * Math.sin(t * 2.2);
        const len = 0.75 + push * 0.95;
        arrowL.setLength(len, 0.26, 0.16);
        arrowR.setLength(len, 0.26, 0.16);
        boxA.position.x = -0.54 - (1 - push) * 0.18;
        boxB.position.x = 0.54 + (1 - push) * 0.18;
      };
    } else if (formula === 'V = IR') {
      camera.position.set(0, 2.2, 5.2);
      const pts = [
        new THREE.Vector3(-1.8, -0.4, -0.9),
        new THREE.Vector3(1.8, -0.4, -0.9),
        new THREE.Vector3(1.8, -0.4, 0.9),
        new THREE.Vector3(-1.8, -0.4, 0.9),
      ];
      const loopCurve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.15);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 80, 0.045, 12, true), brass));
      // Battery
      const bat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.7, 24), amber);
      bat.rotation.z = Math.PI / 2;
      bat.position.set(0, -0.4, 0.9);
      scene.add(bat);
      // Resistor
      const res = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.95, 24), sage);
      res.rotation.z = Math.PI / 2;
      res.position.set(0, -0.4, -0.9);
      scene.add(res);
      // Charge beads
      const charges: THREE.Mesh[] = [];
      for (let i = 0; i < 10; i++) {
        const c = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), amber);
        scene.add(c);
        charges.push(c);
      }
      updateFn = (t) => {
        charges.forEach((c, i) => {
          const u = (i / charges.length + t * 0.22) % 1;
          c.position.copy(loopCurve.getPointAt(u));
        });
      };
    } else if (formula === 'mgh = ½mv²') {
      camera.position.set(0.6, 0.9, 5.8);
      const pivot = new THREE.Group();
      pivot.position.set(-0.9, 1.15, 0);
      scene.add(pivot);
      const mount = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), brass);
      mount.position.copy(pivot.position);
      scene.add(mount);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.9, 10), brass);
      rod.position.y = -0.95;
      pivot.add(rod);
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.28, 28, 28), brass);
      bob.position.y = -1.9;
      pivot.add(bob);

      const peBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1, 0.42), amber);
      const keBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1, 0.42), sage);
      peBar.position.set(1.2, -0.7, 0);
      keBar.position.set(1.9, -0.7, 0);
      scene.add(peBar, keBar);

      updateFn = (t) => {
        const theta = Math.sin(t * 2.0) * 0.65;
        pivot.rotation.z = theta;
        const pe = Math.pow(Math.sin(t * 2.0), 2);
        const ke = 1 - pe;
        const ph = 0.12 + pe * 1.9;
        const kh = 0.12 + ke * 1.9;
        peBar.scale.y = ph;
        peBar.position.y = -1.2 + ph / 2;
        keBar.scale.y = kh;
        keBar.position.y = -1.2 + kh / 2;
      };
    } else {
      // Δx·Δp ≥ ℏ/2 — Quantum wave-packet cloud
      camera.position.set(0, 0.8, 5.4);
      const n = 260;
      const base = new Float32Array(n * 3);
      const pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const u = Math.random() * Math.PI * 2;
        const v = Math.acos(2 * Math.random() - 1);
        const r = Math.pow(Math.random(), 0.55);
        base[i * 3] = Math.sin(v) * Math.cos(u) * r;
        base[i * 3 + 1] = Math.sin(v) * Math.sin(u) * r;
        base[i * 3 + 2] = Math.cos(v) * r;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(
        geo,
        new THREE.PointsMaterial({ color: '#c47a3a', size: 0.085, transparent: true, opacity: 0.82 }),
      );
      scene.add(pts);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.018, 12, 96), sage);
      scene.add(ring);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 24), cream);
      scene.add(core);
      updateFn = (t) => {
        const spread = 0.65 + 0.85 * (0.5 + 0.5 * Math.sin(t * 1.3));
        const attr = geo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < n; i++) {
          attr.setXYZ(
            i,
            base[i * 3] * spread * 1.5,
            base[i * 3 + 1] * (1.25 / Math.sqrt(spread)),
            base[i * 3 + 2] * spread * 1.1,
          );
        }
        attr.needsUpdate = true;
        pts.rotation.y = t * 0.25;
        ring.rotation.x = t * 0.35;
        ring.rotation.y = t * 0.2;
      };
    }

    const distance = camera.position.length();
    const fitCamera = () => {
      const ratio = formula === 'v = fλ' ? 1.8 : 1.19;
      camera.position.setLength(distance * Math.max(1, ratio / camera.aspect));
    };
    fitCamera();
    const ro = new ResizeObserver(() => {
      const s = getSize();
      camera.aspect = s.w / s.h;
      fitCamera();
      camera.updateProjectionMatrix();
      renderer.setSize(s.w, s.h);
    });
    ro.observe(container);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(container);
    let previous = 0;
    const start = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || now - previous < (reduced ? 100 : 33)) return;
      previous = now;
      const t = ((now - start) / 1000) * (reduced ? 0.2 : 1);
      sage.color.set(paramsRef.current.dark ? '#9aab9c' : '#4f5f53');
      cream.color.set(paramsRef.current.dark ? '#3a342c' : '#ede6d9');
      updateFn(t);
      controls.update();
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('contextmenu', noMenu);
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material?.dispose();
      });
      delete container.dataset.live;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [formula, mounted]);

  return (
    <div
      ref={mountRef}
      role="img"
      aria-label={
        formula === 'v = fλ'
          ? `頻率 ${freq.toFixed(1)} Hz、波長 ${wavelength.toFixed(1)} m 的波形示意圖`
          : `${formula} 3D 示意圖`
      }
      className="slip-model relative h-52 w-full cursor-grab overflow-hidden rounded-2xl border border-glass-edge bg-wash/55 active:cursor-grabbing sm:h-60"
    >
      <svg viewBox="0 0 400 160" className="absolute inset-0 h-full w-full text-sage" aria-hidden="true">
        {formula === 'v = fλ' ? (
          <g>
            <path stroke="currentColor" opacity={0.5} d="M0 80h400" />
            {Array.from({ length: 86 }, (_, i) => (
              <circle
                key={i}
                cx={i * 4.7}
                cy={80 + Math.sin((i / wavelength) * 1.6) * 54}
                r="2.6"
                fill="currentColor"
              >
                <animate
                  attributeName="cy"
                  values="26;80;134;80;26"
                  dur={`${1 / freq}s`}
                  begin={`${((-i / wavelength) * 0.2) / freq}s`}
                  repeatCount="indefinite"
                />
              </circle>
            ))}
          </g>
        ) : (
          <text fontSize="32" x="50%" y="55%" textAnchor="middle" fill="currentColor">
            {formula}
          </text>
        )}
      </svg>
    </div>
  );
}
