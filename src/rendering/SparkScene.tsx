import { useThree } from "@react-three/fiber";
import { SparkRenderer, SplatMesh } from "@sparkjsdev/spark";
import { useEffect, useRef } from "react";
import type { SceneDefinition } from "../types/scene";

export interface SparkSceneProps {
  readonly lodEnabled: boolean;
  readonly onError: (message: string) => void;
  readonly onLoadDuration: (durationMs: number) => void;
  readonly onLoading: (label: string) => void;
  readonly onReady: (metrics: {
    readonly fileSizeBytes: number | null;
    readonly message: string;
    readonly splatCount: number | null;
  }) => void;
  readonly scene: SceneDefinition | null;
}

export function SparkScene({
  lodEnabled,
  onError,
  onLoadDuration,
  onLoading,
  onReady,
  scene,
}: SparkSceneProps) {
  const { gl, scene: threeScene } = useThree();
  const rendererRef = useRef<SparkRenderer | null>(null);
  const effectiveLod = Boolean(scene?.lod && lodEnabled);

  useEffect(() => {
    const sparkRenderer = new SparkRenderer({
      renderer: gl,
      maxStdDev: Math.sqrt(4),
      pagedExtSplats: true,
      coneFov0: 70,
      coneFov: 120,
      behindFoveate: 0.2,
      coneFoveate: 0.4,
    });
    rendererRef.current = sparkRenderer;
    threeScene.add(sparkRenderer);

    return () => {
      threeScene.remove(sparkRenderer);
      rendererRef.current = null;
    };
  }, [gl, threeScene]);

  useEffect(() => {
    let active = true;
    if (!scene) {
      return;
    }

    onLoading(scene.label);
    const loadStartedAtMs = performance.now();
    const mesh = new SplatMesh({
      url: scene.sourceUrl,
      lod: effectiveLod,
      paged: scene.paged,
    });
    mesh.position.set(...scene.transform.position);
    mesh.quaternion.set(...scene.transform.rotationQuaternion).normalize();
    mesh.scale.setScalar(scene.transform.uniformScale);

    void Promise.all([mesh.initialized, readFileSize(scene.sourceUrl)])
      .then(([, fileSizeBytes]) => {
        onLoadDuration(performance.now() - loadStartedAtMs);
        if (!active) {
          mesh.dispose();
          return;
        }

        threeScene.add(mesh);
        onReady({
          fileSizeBytes,
          message: `Loaded ${scene.label}.`,
          splatCount: readSplatCount(mesh),
        });
      })
      .catch((error: unknown) => {
        onLoadDuration(performance.now() - loadStartedAtMs);
        mesh.dispose();
        if (active) {
          onError(error instanceof Error ? error.message : `Failed to load ${scene.label}.`);
        }
      });

    return () => {
      active = false;
      threeScene.remove(mesh);
      mesh.dispose();
    };
  }, [effectiveLod, onError, onLoadDuration, onLoading, onReady, scene, threeScene]);

  return null;
}

async function readFileSize(sourceUrl: string): Promise<number | null> {
  const response = await fetch(sourceUrl, { method: "HEAD" });
  if (!response.ok) {
    return null;
  }

  const contentLength = response.headers.get("content-length");
  if (!contentLength) {
    return null;
  }

  const fileSizeBytes = Number(contentLength);
  return Number.isFinite(fileSizeBytes) ? fileSizeBytes : null;
}

function readSplatCount(mesh: SplatMesh): number | null {
  const candidates = [
    readNestedNumber(mesh, ["splats", "lodSplats", "numSplats"]),
    readNestedNumber(mesh, ["splats", "numSplats"]),
    readNestedNumber(mesh, ["packedSplats", "numSplats"]),
    readNestedNumber(mesh, ["extSplats", "numSplats"]),
  ];

  return candidates.find((value) => value !== null) ?? null;
}

function readNestedNumber(value: unknown, path: readonly string[]): number | null {
  let cursor = value;
  for (const key of path) {
    if (!isRecord(cursor)) {
      return null;
    }
    cursor = cursor[key];
  }

  return typeof cursor === "number" && Number.isFinite(cursor) ? cursor : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
