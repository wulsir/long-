import { useEffect } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ORIGIN } from '../data/siteData';
import { guide } from '../three/Heroine';
import originalFxSource from '../assets/original-fx.js?raw';
import originalHeroineSource from '../assets/original-heroine.js?raw';

interface OriginalHeroine {
  ready: Promise<unknown>;
  enable: () => void;
  disable: () => void;
  say: (text: string, ms?: number) => void;
  react: (text?: string) => void;
  onMusic?: () => void;
  setSize?: (size: number) => void;
}

declare global {
  interface Window {
    __fxAddon?: number;
    __physicsHeroineLoad?: () => Promise<unknown>;
    __heroineSize?: number;
    __heroine?: OriginalHeroine;
    PetEngine?: Record<string, unknown>;
  }
}

// Keep the source site's atmosphere panel, storage, playlist and keyboard controls.
function installOriginalAtmosphere() {
  if (window.__fxAddon || document.getElementById('physics-original-fx')) return;

  // Reuse the existing Three.js bundle instead of downloading a second engine.
  window.PetEngine = {
    WebGLRenderer: THREE.WebGLRenderer,
    Scene: THREE.Scene,
    OrthographicCamera: THREE.OrthographicCamera,
    HemisphereLight: THREE.HemisphereLight,
    DirectionalLight: THREE.DirectionalLight,
    AnimationMixer: THREE.AnimationMixer,
    TextureLoader: THREE.TextureLoader,
    SRGBColorSpace: THREE.SRGBColorSpace,
    Quaternion: THREE.Quaternion,
    Vector3: THREE.Vector3,
    Group: THREE.Group,
    GLTFLoader,
    MeshoptDecoder,
    guide,
  };

  window.__physicsHeroineLoad = () => {
    if (!window.__heroine) {
      const source = originalHeroineSource.replace(
        "href: '/物理實驗動畫/pendulum_energy.html'",
        `href: '${ORIGIN}/物理實驗動畫/pendulum_energy.html'`,
      );
      const script = document.createElement('script');
      script.id = 'physics-original-heroine';
      script.textContent = source;
      document.head.appendChild(script);
    }
    return window.__heroine?.ready ?? Promise.reject(new Error('Heroine unavailable'));
  };

  const source = originalFxSource.replace(
    "loadScript(HERO_BASE+'engine.js'+HERO_VER).then(()=>{window.__heroineSize=S.heroSize||0;return loadScript(HERO_BASE+'heroine.js'+HERO_VER)})",
    'Promise.resolve().then(()=>{window.__heroineSize=S.heroSize||0;return window.__physicsHeroineLoad()})',
  );

  const script = document.createElement('script');
  script.id = 'physics-original-fx';
  script.textContent = source;
  document.head.appendChild(script);
}

export function AtmosphereDock() {
  useEffect(() => {
    installOriginalAtmosphere();
  }, []);

  return null;
}
