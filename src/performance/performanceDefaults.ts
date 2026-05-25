import type { PerformanceSettings, PerformanceSnapshot } from "./performanceTypes";

export const QUEST_TARGET_FPS = 72;
export const PERFORMANCE_SAMPLE_INTERVAL_MS = 500;
export const FPS_WINDOW_MS = 30_000;

export const DEFAULT_PERFORMANCE_SETTINGS: PerformanceSettings = {
  forceHighResolution: false,
  forceLowResolution: false,
  lodBase: 1,
  lodDetailScale: 1,
  lodEnabled: true,
  lodTriggerAbove: 750_000,
  rendererPixelRatio: 1,
  showFpsOverlay: false,
  xrFoveationEnabled: true,
};

export const INITIAL_PERFORMANCE_SNAPSHOT: PerformanceSnapshot = {
  assetNodes: 0,
  canvasHeight: 0,
  canvasWidth: 0,
  controlsUpdateMs: 0,
  drawCalls: 0,
  frameTimeMs: 0,
  fps: 0,
  fps30sAverage: 0,
  geometries: 0,
  gpuPrimitives: 0,
  jsHeapBytes: null,
  lastSceneLoadMs: null,
  mountedSplatAssets: 0,
  pixelRatio: DEFAULT_PERFORMANCE_SETTINGS.rendererPixelRatio,
  points: 0,
  renderBoundaryMs: 0,
  sceneNodes: 0,
  textures: 0,
  xrActive: false,
  xrBufferScale: null,
  xrFoveationActive: null,
  xrFoveation: null,
};
