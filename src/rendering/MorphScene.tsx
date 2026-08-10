import { useFrame } from "@react-three/fiber";
import { SplatMesh } from "@sparkjsdev/spark";
import { useEffect, useRef } from "react";
import { Group } from "three";
import type { MorphEffectsState } from "../morphEffects/morphEffectTypes";
import {
  type MorphMaskModifierControls,
  type MorphMaskRole,
  createMorphMaskModifierControls,
} from "../morphEffects/morphMaskModifier";
import type { SceneAnchorOffset } from "../sceneAnchor/sceneAnchorTypes";
import { selectMorphSceneAssetUrl } from "../services/sceneAssetSelection";
import type { SceneDefinition } from "../types/scene";
import {
  readAssetFileName,
  readSplatAssetMetrics,
  readSplatCount,
  sumKnownFileSizes,
} from "./splatAssetMetrics";
import { disposeSplatMeshes, markSplatMeshesDirty } from "./splatMeshLifecycle";
import { useSceneAnchorGroup } from "./useSceneAnchorGroup";
import { useSparkRenderer } from "./useSparkRenderer";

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
  readonly lodEnabled: boolean;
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
  lodEnabled,
  targetScene,
}: MorphSceneProps) {
  const anchorGroup = useSceneAnchorGroup("MorphLab.MorphSceneAnchor", anchorOffset);
  const maskControlsRef = useRef<MorphMaskModifierControls[]>([]);
  const meshesRef = useRef<SplatMesh[]>([]);
  const settingsRef = useRef(morphEffects.settings);
  useSparkRenderer();
  const sourceMode = morphEffects.settings.sourceMode;
  const sourceUrl = currentScene ? selectMorphSceneAssetUrl(currentScene) : null;
  const targetUrl = targetScene ? selectMorphSceneAssetUrl(targetScene) : null;

  useFrame(() => {
    const currentSettings = morphEffects.getSettings();
    if (currentSettings.playbackMode !== "play" && currentSettings.idleAnimationAmount <= 0) {
      return;
    }

    settingsRef.current = currentSettings;
    for (const controls of maskControlsRef.current) {
      controls.update(currentSettings);
    }
    markSplatMeshesDirty(meshesRef.current);
  });

  useEffect(() => {
    settingsRef.current = morphEffects.settings;
    if (
      morphEffects.settings.playbackMode === "play" ||
      morphEffects.settings.idleAnimationAmount > 0
    ) {
      return;
    }
    for (const controls of maskControlsRef.current) {
      controls.update(settingsRef.current);
    }
    markSplatMeshesDirty(meshesRef.current);
  }, [morphEffects.settings]);

  useEffect(() => {
    let active = true;
    if (!targetScene || !targetUrl || (sourceMode === "scene" && (!currentScene || !sourceUrl))) {
      return;
    }

    onLoading(
      sourceMode === "black"
        ? `Black → ${targetScene.label}`
        : `${currentScene?.label ?? "Scene"} → ${targetScene.label}`,
    );
    const loadStartedAtMs = performance.now();
    const container = new Group();
    container.name = "MorphLab.MorphEffectRoot";
    const targetInstance = createMaskedSplatMesh({
      lodEnabled,
      role: "target",
      scene: targetScene,
      settings: settingsRef.current,
      sourceUrl: targetUrl,
    });
    const sourceInstance =
      sourceMode === "scene" && currentScene && sourceUrl
        ? createMaskedSplatMesh({
            lodEnabled,
            role: "source",
            scene: currentScene,
            settings: settingsRef.current,
            sourceUrl,
          })
        : null;
    const instances = sourceInstance ? [sourceInstance, targetInstance] : [targetInstance];
    maskControlsRef.current = instances.map((instance) => instance.maskControls);
    meshesRef.current = instances.map((instance) => instance.mesh);
    container.add(...instances.map((instance) => instance.mesh));
    let disposed = false;
    const dispose = () => {
      if (disposed) {
        return;
      }
      disposed = true;
      disposeSplatMeshes(instances.map(({ mesh }) => mesh));
    };

    const assetUrls = sourceInstance && sourceUrl ? [sourceUrl, targetUrl] : [targetUrl];
    void Promise.all([
      Promise.all(instances.map((instance) => instance.mesh.initialized)),
      Promise.all(assetUrls.map(readSplatAssetMetrics)),
    ])
      .then(([, assetMetrics]) => {
        if (!active) {
          return;
        }

        onLoadDuration(performance.now() - loadStartedAtMs);
        anchorGroup.add(container);
        const splatCount = instances.reduce<number | null>((total, instance, index) => {
          const count = readSplatCount(instance.mesh) ?? assetMetrics[index]?.splatCount ?? null;
          return count === null ? total : (total ?? 0) + count;
        }, null);
        onReady({
          fileSizeBytes: sumKnownFileSizes(assetMetrics),
          message:
            sourceMode === "black"
              ? `Revealing ${readAssetFileName(targetUrl)} from black.`
              : `Morphing ${readAssetFileName(sourceUrl ?? "scene")} → ${readAssetFileName(targetUrl)}.`,
          progressPercent: 100,
          splatCount,
        });
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        onLoadDuration(performance.now() - loadStartedAtMs);
        dispose();
        onError(error instanceof Error ? error.message : "Morph scene failed to load.");
      });

    return () => {
      active = false;
      anchorGroup.remove(container);
      maskControlsRef.current = [];
      meshesRef.current = [];
      requestAnimationFrame(dispose);
    };
  }, [
    anchorGroup,
    currentScene,
    onError,
    onLoadDuration,
    onLoading,
    onReady,
    lodEnabled,
    sourceUrl,
    sourceMode,
    targetScene,
    targetUrl,
  ]);

  return null;
}

function createMaskedSplatMesh({
  lodEnabled,
  role,
  scene,
  settings,
  sourceUrl,
}: {
  readonly lodEnabled: boolean;
  readonly role: MorphMaskRole;
  readonly scene: SceneDefinition;
  readonly settings: MorphEffectsState["settings"];
  readonly sourceUrl: string;
}) {
  const maskControls = createMorphMaskModifierControls(role);
  maskControls.update(settings);
  const effectiveLod = Boolean(sourceUrl.endsWith(".rad") && scene.lod && lodEnabled);
  const mesh = new SplatMesh({
    lod: effectiveLod,
    objectModifier: maskControls.modifier,
    paged: Boolean(effectiveLod && scene.paged),
    url: sourceUrl,
  });
  mesh.name = `MorphLab.Morph${role === "source" ? "Source" : "Target"}`;
  mesh.position.set(...scene.transform.position);
  mesh.quaternion.set(...scene.transform.rotationQuaternion).normalize();
  mesh.scale.setScalar(scene.transform.uniformScale);
  return { maskControls, mesh };
}
