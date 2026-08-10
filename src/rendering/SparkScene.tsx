import { useFrame } from "@react-three/fiber";
import { SplatMesh } from "@sparkjsdev/spark";
import { useEffect, useRef } from "react";
import { Group, type Object3D } from "three";
import type { AudioReactivityState } from "../audio/audioReactiveTypes";
import type { WebcamHandFieldState } from "../handTracking/handTrackingTypes";
import type { SceneAnchorOffset } from "../sceneAnchor/sceneAnchorTypes";
import { selectSceneAssetUrl } from "../services/sceneAssetSelection";
import { MAX_VOLUMETRIC_KALEIDOSCOPE_INSTANCES } from "../splatEffects/splatEffectDefaults";
import type { SplatEffectsState } from "../splatEffects/splatEffectTypes";
import { createTwistModifierControls } from "../splatEffects/twistSplatModifier";
import { applyVolumetricKaleidoscopeLayout } from "../splatEffects/volumetricKaleidoscopeLayout";
import type { SceneDefinition } from "../types/scene";
import { readAssetFileName, readSplatAssetMetrics, readSplatCount } from "./splatAssetMetrics";
import { disposeSplatMeshes, markSplatMeshesDirty } from "./splatMeshLifecycle";
import { useSceneAnchorGroup } from "./useSceneAnchorGroup";
import { useSparkRenderer } from "./useSparkRenderer";

export interface SparkSceneProps {
  readonly audioReactivity: AudioReactivityState;
  readonly anchorOffset: SceneAnchorOffset;
  readonly forceHighResolution: boolean;
  readonly forceLowResolution: boolean;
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
  readonly splatEffects: SplatEffectsState;
  readonly webcamHandField: WebcamHandFieldState;
}

export function SparkScene({
  audioReactivity,
  anchorOffset,
  forceHighResolution,
  forceLowResolution,
  lodEnabled,
  onError,
  onLoadDuration,
  onLoading,
  onReady,
  scene,
  splatEffects,
  webcamHandField,
}: SparkSceneProps) {
  const anchorGroup = useSceneAnchorGroup("MorphLab.SceneAnchor", anchorOffset);
  const effectInstanceRootsRef = useRef<Object3D[]>([]);
  const splatMeshesRef = useRef<SplatMesh[]>([]);
  const splatEffectsRef = useRef(splatEffects.settings);
  const webcamHandSettingsRef = useRef(webcamHandField.settings);
  const audioSettingsRef = useRef(audioReactivity.settings);
  const twistControlsRef = useRef<ReturnType<typeof createTwistModifierControls> | null>(null);
  useSparkRenderer();
  const activeSourceUrl = scene
    ? selectSceneAssetUrl(scene, { forceHighResolution, forceLowResolution })
    : null;
  const usesRadAsset = Boolean(activeSourceUrl?.endsWith(".rad"));
  const effectiveLod = Boolean(scene?.lod && lodEnabled && (!forceLowResolution || usesRadAsset));
  const splatModifierEnabled =
    splatEffects.settings.mode !== "off" ||
    webcamHandField.settings.enabled ||
    audioReactivity.settings.enabled;
  const volumetricEnabled = splatEffects.settings.mode === "volumetricKaleidoscope";
  const volumetricInstanceCount = volumetricEnabled
    ? Math.min(
        splatEffects.settings.volumetricKaleidoscope.instanceCount,
        MAX_VOLUMETRIC_KALEIDOSCOPE_INSTANCES,
      )
    : 1;
  const effectivePaged = Boolean(scene?.paged && effectiveLod);

  useEffect(() => {
    const animatedSettings = splatEffects.getAnimatedSettings();
    splatEffectsRef.current = animatedSettings;
    webcamHandSettingsRef.current = webcamHandField.settings;
    audioSettingsRef.current = audioReactivity.settings;
    if (
      animatedSettings.timeline.isPlaying ||
      webcamHandField.settings.enabled ||
      audioReactivity.settings.enabled
    ) {
      return;
    }
    twistControlsRef.current?.update(
      animatedSettings,
      webcamHandField.settings,
      0,
      audioReactivity.settings,
      audioReactivity.getFrame(),
    );
    markSplatMeshesDirty(splatMeshesRef.current);
    if (animatedSettings.mode === "volumetricKaleidoscope") {
      applyVolumetricKaleidoscopeLayout(
        effectInstanceRootsRef.current,
        animatedSettings.volumetricKaleidoscope,
      );
    }
  }, [audioReactivity.getFrame, audioReactivity.settings, splatEffects, webcamHandField.settings]);

  useFrame(({ clock }) => {
    const currentSettings = splatEffectsRef.current;
    const currentHandSettings = webcamHandSettingsRef.current;
    const currentAudioSettings = audioSettingsRef.current;
    if (
      !currentSettings.timeline.isPlaying &&
      !currentHandSettings.enabled &&
      !currentAudioSettings.enabled
    ) {
      return;
    }

    const animatedSettings = splatEffects.getAnimatedSettings();
    splatEffectsRef.current = animatedSettings;
    webcamHandSettingsRef.current = webcamHandField.settings;
    audioSettingsRef.current = audioReactivity.settings;
    twistControlsRef.current?.update(
      animatedSettings,
      webcamHandField.settings,
      clock.elapsedTime,
      audioReactivity.settings,
      audioReactivity.getFrame(),
    );
    markSplatMeshesDirty(splatMeshesRef.current);
    if (animatedSettings.timeline.isPlaying && animatedSettings.mode === "volumetricKaleidoscope") {
      applyVolumetricKaleidoscopeLayout(
        effectInstanceRootsRef.current,
        animatedSettings.volumetricKaleidoscope,
      );
    }
  });

  useEffect(() => {
    let active = true;
    if (!scene || !activeSourceUrl) {
      return;
    }

    const activeFileName = readAssetFileName(activeSourceUrl);
    onLoading(`${scene.label} (${activeFileName})`);
    const loadStartedAtMs = performance.now();
    const container = new Group();
    container.name = "MorphLab.SplatEffectRoot";
    const twistControls = createTwistModifierControls();
    twistControls.update(
      splatEffectsRef.current,
      webcamHandSettingsRef.current,
      0,
      audioSettingsRef.current,
      audioReactivity.getFrame(),
    );
    twistControlsRef.current = twistControls;

    const meshes = Array.from({ length: volumetricInstanceCount }, (_, index) =>
      createSplatMesh({
        activeSourceUrl,
        effectiveLod,
        effectivePaged,
        index,
        scene,
        splatModifierEnabled,
        twistControls,
        volumetricEnabled,
      }),
    );
    effectInstanceRootsRef.current = meshes.map(({ instanceRoot }) => instanceRoot);
    splatMeshesRef.current = meshes.map(({ mesh }) => mesh);
    if (volumetricEnabled) {
      applyVolumetricKaleidoscopeLayout(
        effectInstanceRootsRef.current,
        splatEffectsRef.current.volumetricKaleidoscope,
      );
    }
    for (const { instanceRoot } of meshes) {
      container.add(instanceRoot);
    }
    let disposed = false;
    const dispose = () => {
      if (disposed) {
        return;
      }
      disposed = true;
      disposeSplatMeshes(meshes.map(({ mesh }) => mesh));
    };

    void Promise.all([
      Promise.all(meshes.map(({ mesh }) => mesh.initialized)),
      readSplatAssetMetrics(activeSourceUrl),
    ])
      .then(([, assetMetrics]) => {
        if (!active) {
          return;
        }

        onLoadDuration(performance.now() - loadStartedAtMs);
        anchorGroup.add(container);
        const splatCount = readSplatCount(meshes[0]?.mesh ?? null);
        onReady({
          fileSizeBytes: assetMetrics.fileSizeBytes,
          message: `Loaded ${activeFileName}.`,
          progressPercent: 100,
          splatCount:
            (splatCount ?? assetMetrics.splatCount) === null
              ? null
              : (splatCount ?? assetMetrics.splatCount ?? 0) * meshes.length,
        });
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        console.error("Spark scene failed to initialize.", error);
        onLoadDuration(performance.now() - loadStartedAtMs);
        dispose();
        onError(error instanceof Error ? error.message : `Failed to load ${scene.label}.`);
      });

    return () => {
      active = false;
      anchorGroup.remove(container);
      effectInstanceRootsRef.current = [];
      splatMeshesRef.current = [];
      twistControlsRef.current = null;
      dispose();
    };
  }, [
    activeSourceUrl,
    audioReactivity.getFrame,
    anchorGroup,
    effectiveLod,
    effectivePaged,
    onError,
    onLoadDuration,
    onLoading,
    onReady,
    scene,
    splatModifierEnabled,
    volumetricEnabled,
    volumetricInstanceCount,
  ]);

  return null;
}

function createSplatMesh({
  activeSourceUrl,
  effectiveLod,
  effectivePaged,
  index,
  scene,
  splatModifierEnabled,
  twistControls,
  volumetricEnabled,
}: {
  readonly activeSourceUrl: string;
  readonly effectiveLod: boolean;
  readonly effectivePaged: boolean;
  readonly index: number;
  readonly scene: SceneDefinition;
  readonly splatModifierEnabled: boolean;
  readonly twistControls: ReturnType<typeof createTwistModifierControls>;
  readonly volumetricEnabled: boolean;
}) {
  const mesh = new SplatMesh({
    lod: effectiveLod,
    ...(splatModifierEnabled ? { objectModifier: twistControls.modifier } : {}),
    paged: effectivePaged,
    url: activeSourceUrl,
  });
  mesh.name = `MorphLab.SplatMesh.${index + 1}`;
  mesh.position.set(...scene.transform.position);
  mesh.quaternion.set(...scene.transform.rotationQuaternion).normalize();
  mesh.scale.setScalar(scene.transform.uniformScale);

  if (!volumetricEnabled) {
    return { instanceRoot: mesh, mesh };
  }

  const instanceRoot = new Group();
  instanceRoot.name = `MorphLab.VolumetricKaleidoscope.Instance.${index + 1}`;
  const subjectRoot = new Group();
  subjectRoot.name = `MorphLab.VolumetricKaleidoscope.Subject.${index + 1}`;
  subjectRoot.add(mesh);
  instanceRoot.add(subjectRoot);
  return { instanceRoot, mesh };
}
