import { useFrame, useThree } from "@react-three/fiber";
import { SparkRenderer, SplatMesh } from "@sparkjsdev/spark";
import { useEffect, useRef } from "react";
import { Euler, Group } from "three";
import type { MorphEffectsState } from "../morphEffects/morphEffectTypes";
import {
  type MorphMaskModifierControls,
  type MorphMaskRole,
  createMorphMaskModifierControls,
} from "../morphEffects/morphMaskModifier";
import type { PerformanceSettings } from "../performance/performanceTypes";
import { anchorOffsetToRadians } from "../sceneAnchor/sceneAnchorMath";
import type { SceneAnchorOffset } from "../sceneAnchor/sceneAnchorTypes";
import { selectSceneAssetUrl } from "../services/sceneAssetSelection";
import type { SceneDefinition } from "../types/scene";

export interface MorphSceneProps {
  readonly anchorOffset: SceneAnchorOffset;
  readonly currentScene: SceneDefinition | null;
  readonly morphEffects: MorphEffectsState;
  readonly onError: (message: string) => void;
  readonly onLoadDuration: (durationMs: number) => void;
  readonly onLoading: (label: string) => void;
  readonly onReady: (metrics: {
    readonly fileSizeBytes: number | null;
    readonly message: string;
    readonly progressPercent: number | null;
    readonly splatCount: number | null;
  }) => void;
  readonly performanceSettings: PerformanceSettings;
  readonly targetScene: SceneDefinition | null;
}

export function MorphScene({
  anchorOffset,
  currentScene,
  morphEffects,
  onError,
  onLoadDuration,
  onLoading,
  onReady,
  performanceSettings,
  targetScene,
}: MorphSceneProps) {
  const { gl, scene: threeScene } = useThree();
  const anchorGroupRef = useRef<Group | null>(null);
  const maskControlsRef = useRef<MorphMaskModifierControls[]>([]);
  const meshesRef = useRef<SplatMesh[]>([]);
  const rendererRef = useRef<SparkRenderer | null>(null);
  const settingsRef = useRef(morphEffects.settings);
  const settings = morphEffects.settings;
  const forceLowResolution =
    settings.assetMode === "forceLR" || performanceSettings.forceLowResolution;
  const sourceUrl = currentScene
    ? selectSceneAssetUrl(currentScene, {
        forceHighResolution: performanceSettings.forceHighResolution,
        forceLowResolution,
      })
    : null;
  const targetUrl = targetScene
    ? selectSceneAssetUrl(targetScene, {
        forceHighResolution: performanceSettings.forceHighResolution,
        forceLowResolution,
      })
    : null;

  useFrame(() => {
    settingsRef.current = morphEffects.settings;
    for (const controls of maskControlsRef.current) {
      controls.update(settingsRef.current);
    }
    markSplatMeshesDirty(meshesRef.current);
  });

  useEffect(() => {
    settingsRef.current = morphEffects.settings;
    for (const controls of maskControlsRef.current) {
      controls.update(settingsRef.current);
    }
    markSplatMeshesDirty(meshesRef.current);
  }, [morphEffects.settings]);

  useEffect(() => {
    const anchorGroup = new Group();
    anchorGroup.name = "MorphLab.MorphSceneAnchor";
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
    if (!currentScene || !targetScene || !sourceUrl || !targetUrl || !anchorGroup) {
      return;
    }

    onLoading(`${currentScene.label} → ${targetScene.label}`);
    const loadStartedAtMs = performance.now();
    const container = new Group();
    container.name = "MorphLab.MorphEffectRoot";
    const sourceInstance = createMaskedSplatMesh({
      forceLowResolution,
      role: "source",
      scene: currentScene,
      settings: settingsRef.current,
      sourceUrl,
      performanceSettings,
    });
    const targetInstance = createMaskedSplatMesh({
      forceLowResolution,
      role: "target",
      scene: targetScene,
      settings: settingsRef.current,
      sourceUrl: targetUrl,
      performanceSettings,
    });
    const instances = [sourceInstance, targetInstance];
    maskControlsRef.current = instances.map((instance) => instance.maskControls);
    meshesRef.current = instances.map((instance) => instance.mesh);
    container.add(sourceInstance.mesh, targetInstance.mesh);

    void Promise.all([
      sourceInstance.mesh.initialized,
      targetInstance.mesh.initialized,
      readFileSize(sourceUrl),
      readFileSize(targetUrl),
    ])
      .then((results) => {
        onLoadDuration(performance.now() - loadStartedAtMs);
        const fileSizeBytes = readTotalFileSize(results.slice(-2));
        if (!active) {
          disposeMeshes(instances.map((instance) => instance.mesh));
          return;
        }

        anchorGroup.add(container);
        const splatCount = instances.reduce(
          (total, instance) => total + (readSplatCount(instance.mesh) ?? 0),
          0,
        );
        onReady({
          fileSizeBytes,
          message: `Morphing ${readFileName(sourceUrl)} → ${readFileName(targetUrl)}.`,
          progressPercent: 100,
          splatCount,
        });
      })
      .catch((error: unknown) => {
        onLoadDuration(performance.now() - loadStartedAtMs);
        disposeMeshes(instances.map((instance) => instance.mesh));
        if (active) {
          onError(error instanceof Error ? error.message : "Morph scene failed to load.");
        }
      });

    return () => {
      active = false;
      anchorGroup.remove(container);
      maskControlsRef.current = [];
      meshesRef.current = [];
      requestAnimationFrame(() => disposeMeshes(instances.map((instance) => instance.mesh)));
    };
  }, [
    currentScene,
    forceLowResolution,
    onError,
    onLoadDuration,
    onLoading,
    onReady,
    performanceSettings,
    sourceUrl,
    targetScene,
    targetUrl,
  ]);

  return null;
}

function createMaskedSplatMesh({
  forceLowResolution,
  performanceSettings,
  role,
  scene,
  settings,
  sourceUrl,
}: {
  readonly forceLowResolution: boolean;
  readonly performanceSettings: PerformanceSettings;
  readonly role: MorphMaskRole;
  readonly scene: SceneDefinition;
  readonly settings: MorphEffectsState["settings"];
  readonly sourceUrl: string;
}) {
  const maskControls = createMorphMaskModifierControls(role);
  maskControls.update(settings);
  const usesRadAsset = sourceUrl.endsWith(".rad");
  const mesh = new SplatMesh({
    lod: Boolean(
      scene.lod && performanceSettings.lodEnabled && (!forceLowResolution || usesRadAsset),
    ),
    objectModifier: maskControls.modifier,
    paged: Boolean(scene.paged && (!forceLowResolution || usesRadAsset)),
    url: sourceUrl,
  });
  mesh.name = `MorphLab.Morph${role === "source" ? "Source" : "Target"}`;
  mesh.position.set(...scene.transform.position);
  mesh.quaternion.set(...scene.transform.rotationQuaternion).normalize();
  mesh.scale.setScalar(scene.transform.uniformScale);
  return { maskControls, mesh };
}

function disposeMeshes(meshes: readonly SplatMesh[]) {
  for (const mesh of meshes) {
    mesh.dispose();
  }
}

function markSplatMeshesDirty(meshes: readonly SplatMesh[]) {
  for (const mesh of meshes) {
    mesh.updateVersion();
  }
}

async function readFileSize(sourceUrl: string): Promise<number | null> {
  const response = await fetch(sourceUrl, { method: "HEAD" }).catch(() => null);
  if (!response?.ok) {
    return null;
  }

  const contentLength = response.headers.get("content-length");
  if (!contentLength) {
    return null;
  }

  const fileSizeBytes = Number(contentLength);
  return Number.isFinite(fileSizeBytes) ? fileSizeBytes : null;
}

function readTotalFileSize(values: readonly unknown[]): number | null {
  const sizes = values.filter((value): value is number => typeof value === "number");
  return sizes.length > 0 ? sizes.reduce((total, value) => total + value, 0) : null;
}

function readSplatCount(mesh: SplatMesh | null): number | null {
  if (!mesh) {
    return null;
  }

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
