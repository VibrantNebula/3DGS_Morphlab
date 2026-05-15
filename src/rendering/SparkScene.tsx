import { useThree } from "@react-three/fiber";
import { SparkRenderer, SplatMesh } from "@sparkjsdev/spark";
import { useEffect, useRef } from "react";
import { Euler, Group } from "three";
import { anchorOffsetToRadians } from "../sceneAnchor/sceneAnchorMath";
import type { SceneAnchorOffset } from "../sceneAnchor/sceneAnchorTypes";
import type { SceneDefinition } from "../types/scene";

export interface SparkSceneProps {
  readonly anchorOffset: SceneAnchorOffset;
  readonly forceHighResolution: boolean;
  readonly lodEnabled: boolean;
  readonly onError: (message: string) => void;
  readonly onLoadDuration: (durationMs: number) => void;
  readonly onLoading: (label: string) => void;
  readonly onReady: (metrics: {
    readonly fileSizeBytes: number | null;
    readonly message: string;
    readonly progressPercent: number | null;
    readonly splatCount: number | null;
  }) => void;
  readonly scene: SceneDefinition | null;
}

export function SparkScene({
  anchorOffset,
  forceHighResolution,
  lodEnabled,
  onError,
  onLoadDuration,
  onLoading,
  onReady,
  scene,
}: SparkSceneProps) {
  const { gl, scene: threeScene } = useThree();
  const anchorGroupRef = useRef<Group | null>(null);
  const rendererRef = useRef<SparkRenderer | null>(null);
  const effectiveLod = Boolean(scene?.lod && lodEnabled);
  const activeSourceUrl = scene
    ? forceHighResolution
      ? scene.assets.highResolutionUrl
      : scene.assets.lowResolutionUrl
    : null;

  useEffect(() => {
    const anchorGroup = new Group();
    anchorGroup.name = "MorphLab.SceneAnchor";
    anchorGroupRef.current = anchorGroup;
    threeScene.add(anchorGroup);

    return () => {
      threeScene.remove(anchorGroup);
      anchorGroupRef.current = null;
    };
  }, [threeScene]);

  useEffect(() => {
    const anchorGroup = anchorGroupRef.current;
    if (!anchorGroup) {
      return;
    }

    const rotation = anchorOffsetToRadians(anchorOffset);
    anchorGroup.position.set(anchorOffset.xMeters, anchorOffset.yMeters, anchorOffset.zMeters);
    anchorGroup.quaternion.setFromEuler(
      new Euler(rotation.pitchRadians, rotation.yawRadians, rotation.rollRadians, "YXZ"),
    );
    anchorGroup.scale.setScalar(anchorOffset.sceneScale);
  }, [anchorOffset]);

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
    const anchorGroup = anchorGroupRef.current;
    if (!scene || !anchorGroup || !activeSourceUrl) {
      return;
    }

    const activeFileName = readFileName(activeSourceUrl);
    onLoading(`${scene.label} (${activeFileName})`);
    const loadStartedAtMs = performance.now();
    const mesh = new SplatMesh({
      url: activeSourceUrl,
      lod: effectiveLod,
      paged: scene.paged,
    });
    mesh.position.set(...scene.transform.position);
    mesh.quaternion.set(...scene.transform.rotationQuaternion).normalize();
    mesh.scale.setScalar(scene.transform.uniformScale);

    void Promise.all([mesh.initialized, readFileSize(activeSourceUrl)])
      .then(([, fileSizeBytes]) => {
        onLoadDuration(performance.now() - loadStartedAtMs);
        if (!active) {
          mesh.dispose();
          return;
        }

        anchorGroup.add(mesh);
        onReady({
          fileSizeBytes,
          message: `Loaded ${activeFileName}.`,
          progressPercent: 100,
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
      anchorGroup.remove(mesh);
      requestAnimationFrame(() => mesh.dispose());
    };
  }, [activeSourceUrl, effectiveLod, onError, onLoadDuration, onLoading, onReady, scene]);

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

function readFileName(sourceUrl: string): string {
  return sourceUrl.split("/").pop() ?? sourceUrl;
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
