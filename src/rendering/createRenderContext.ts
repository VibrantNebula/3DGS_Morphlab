import { SparkRenderer } from "@sparkjsdev/spark";
import * as THREE from "three";

export interface RenderContext {
  readonly camera: THREE.PerspectiveCamera;
  readonly localFrame: THREE.Group;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly sparkRenderer: SparkRenderer;
  readonly canvas: HTMLCanvasElement;
  resize(): void;
  dispose(): void;
}

export function createRenderContext(canvas: HTMLCanvasElement): RenderContext {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#111111");

  const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.01,
    1000,
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    canvas,
    powerPreference: "high-performance",
  });
  renderer.xr.enabled = true;

  const sparkRenderer = new SparkRenderer({
    renderer,
    maxStdDev: Math.sqrt(4),
    pagedExtSplats: true,
    coneFov0: 70,
    coneFov: 120,
    behindFoveate: 0.2,
    coneFoveate: 0.4,
  });
  scene.add(sparkRenderer);

  const localFrame = new THREE.Group();
  localFrame.add(camera);
  scene.add(localFrame);

  const resize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  resize();
  window.addEventListener("resize", resize);

  return {
    camera,
    localFrame,
    renderer,
    scene,
    sparkRenderer,
    canvas,
    resize,
    dispose() {
      window.removeEventListener("resize", resize);
      renderer.dispose();
    },
  };
}
