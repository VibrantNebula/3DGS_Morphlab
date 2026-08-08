export interface PerformanceSettings {
  readonly forceHighResolution: boolean;
  readonly forceLowResolution: boolean;
  readonly lodBase: number;
  readonly lodDetailScale: number;
  readonly lodEnabled: boolean;
  readonly lodTriggerAbove: number;
  readonly rendererPixelRatio: number;
  readonly showFpsOverlay: boolean;
  readonly xrFoveationEnabled: boolean;
}

export interface PerformanceSnapshot {
  readonly assetNodes: number;
  readonly canvasHeight: number;
  readonly canvasWidth: number;
  readonly controlsUpdateMs: number;
  readonly drawCalls: number;
  readonly frameTimeMs: number;
  readonly fps: number;
  readonly fps30sAverage: number;
  readonly geometries: number;
  readonly gpuPrimitives: number;
  readonly jsHeapBytes: number | null;
  readonly lastSceneLoadMs: number | null;
  readonly mountedSplatAssets: number;
  readonly pixelRatio: number;
  readonly points: number;
  readonly renderBoundaryMs: number;
  readonly sceneNodes: number;
  readonly textures: number;
  readonly xrActive: boolean;
  readonly xrBufferScale: number | null;
  readonly xrFoveationActive: boolean | null;
  readonly xrFoveation: number | null;
}

export interface PerformanceDiagnosticsState {
  readonly recordControlsUpdate: (durationMs: number) => void;
  readonly recordSceneLoad: (durationMs: number) => void;
  readonly settings: PerformanceSettings;
  readonly setLodBase: (value: number) => void;
  readonly setLodDetailScale: (value: number) => void;
  readonly setLodEnabled: (enabled: boolean) => void;
  readonly setLodTriggerAbove: (value: number) => void;
  readonly setForceHighResolution: (enabled: boolean) => void;
  readonly setForceLowResolution: (enabled: boolean) => void;
  readonly setRendererPixelRatio: (value: number) => void;
  readonly setShowFpsOverlay: (enabled: boolean) => void;
  readonly setXrFoveationEnabled: (enabled: boolean) => void;
  readonly snapshotStore: PerformanceSnapshotStore;
  readonly updateSnapshot: (snapshot: PerformanceSnapshot) => void;
}
import type { PerformanceSnapshotStore } from "./performanceSnapshotStore";
