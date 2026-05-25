import { useFrame, useThree } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { useEffect, useRef } from "react";
import type { Object3D, WebGLRenderer } from "three";
import { FPS_WINDOW_MS, PERFORMANCE_SAMPLE_INTERVAL_MS } from "./performanceDefaults";
import type { PerformanceDiagnosticsState } from "./performanceTypes";

export interface PerformanceMonitorProps {
  readonly diagnostics: PerformanceDiagnosticsState;
}

interface FpsSample {
  readonly fps: number;
  readonly timeMs: number;
}

export function PerformanceMonitor({ diagnostics }: PerformanceMonitorProps) {
  const { gl, scene } = useThree();
  const session = useXR((state) => state.session);
  const samples = useRef<FpsSample[]>([]);
  const lastUiUpdateMs = useRef(0);

  useEffect(() => {
    gl.setPixelRatio(diagnostics.settings.rendererPixelRatio);
  }, [diagnostics.settings.rendererPixelRatio, gl]);

  useEffect(() => {
    gl.xr.setFoveation(diagnostics.settings.xrFoveationEnabled ? 1 : 0);
  }, [diagnostics.settings.xrFoveationEnabled, gl]);

  useFrame((_, deltaSeconds) => {
    const nowMs = performance.now();
    const fps = deltaSeconds > 0 ? 1 / deltaSeconds : 0;
    samples.current.push({ fps, timeMs: nowMs });
    samples.current = samples.current.filter((sample) => nowMs - sample.timeMs <= FPS_WINDOW_MS);

    if (nowMs - lastUiUpdateMs.current < PERFORMANCE_SAMPLE_INTERVAL_MS) {
      return;
    }
    lastUiUpdateMs.current = nowMs;

    const renderInfo = gl.info.render;
    const memoryInfo = gl.info.memory;
    const nodeCounts = countSceneNodes(scene);
    const canvas = gl.domElement;

    diagnostics.updateSnapshot({
      assetNodes: nodeCounts.assetNodes,
      canvasHeight: canvas.height,
      canvasWidth: canvas.width,
      controlsUpdateMs: 0,
      drawCalls: renderInfo.calls,
      frameTimeMs: deltaSeconds * 1000,
      fps,
      fps30sAverage: averageFps(samples.current),
      geometries: memoryInfo.geometries,
      gpuPrimitives: renderInfo.triangles,
      jsHeapBytes: readJsHeapBytes(),
      lastSceneLoadMs: null,
      mountedSplatAssets: nodeCounts.assetNodes,
      pixelRatio: gl.getPixelRatio(),
      points: renderInfo.points,
      renderBoundaryMs: 0,
      sceneNodes: nodeCounts.sceneNodes,
      textures: memoryInfo.textures,
      xrActive: Boolean(session),
      xrBufferScale: readXrBufferScale(session ?? null, gl),
      xrFoveation: readXrFoveation(session ?? null, gl),
      xrFoveationActive: readXrFoveationActive(session ?? null, gl),
    });
  });

  return null;
}

function averageFps(samples: readonly FpsSample[]): number {
  if (samples.length === 0) {
    return 0;
  }
  return samples.reduce((sum, sample) => sum + sample.fps, 0) / samples.length;
}

function countSceneNodes(root: Object3D): {
  readonly assetNodes: number;
  readonly sceneNodes: number;
} {
  let assetNodes = 0;
  let sceneNodes = 0;

  root.traverse((node) => {
    sceneNodes += 1;
    if (isSplatLikeNode(node)) {
      assetNodes += 1;
    }
  });

  return { assetNodes, sceneNodes };
}

function isSplatLikeNode(node: Object3D): boolean {
  const record = node as unknown as Record<string, unknown>;
  return (
    typeof record.splats === "object" ||
    typeof record.packedSplats === "object" ||
    typeof record.extSplats === "object"
  );
}

function readJsHeapBytes(): number | null {
  const memory = (
    performance as Performance & { readonly memory?: { readonly usedJSHeapSize?: number } }
  ).memory;
  return typeof memory?.usedJSHeapSize === "number" ? memory.usedJSHeapSize : null;
}

function readXrBufferScale(session: XRSession | null, gl: WebGLRenderer): number | null {
  const baseLayer = session?.renderState.baseLayer;
  if (!baseLayer || gl.domElement.width === 0) {
    return null;
  }
  return baseLayer.framebufferWidth / gl.domElement.width;
}

function readXrFoveation(session: XRSession | null, gl: WebGLRenderer): number | null {
  const baseLayer = session?.renderState.baseLayer as
    | (XRWebGLLayer & { readonly fixedFoveation?: number | null })
    | null
    | undefined;
  if (typeof baseLayer?.fixedFoveation === "number") {
    return baseLayer.fixedFoveation;
  }

  const rendererFoveation = gl.xr.getFoveation();
  return typeof rendererFoveation === "number" ? rendererFoveation : null;
}

function readXrFoveationActive(session: XRSession | null, gl: WebGLRenderer): boolean | null {
  const foveation = readXrFoveation(session, gl);
  return foveation === null ? null : foveation > 0;
}
