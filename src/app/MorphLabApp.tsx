import { Canvas } from "@react-three/fiber";
import { XR, createXRStore } from "@react-three/xr";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CameraPathController } from "../camera/CameraPathController";
import { useCameraPathRecorder } from "../camera/useCameraPathRecorder";
import { readAppEnvironment } from "../config/env";
import { DemoPresetPanel } from "../demo/DemoPresetPanel";
import { DEMO_PRESETS, type DemoFocusPanel, type DemoPreset } from "../demo/demoPresets";
import { useWebcamHandField } from "../handTracking/useWebcamHandField";
import { useMorphEffects } from "../morphEffects/useMorphEffects";
import { PerformanceMonitor } from "../performance/PerformanceMonitor";
import { XRFpsOverlay } from "../performance/XRFpsOverlay";
import { usePerformanceDiagnostics } from "../performance/usePerformanceDiagnostics";
import { DesktopKeyboardRig } from "../rendering/DesktopKeyboardRig";
import { MorphEffectDebug } from "../rendering/MorphEffectDebug";
import { MorphEffectTimelineDriver } from "../rendering/MorphEffectTimelineDriver";
import { MorphScene } from "../rendering/MorphScene";
import { SceneAlignmentDebug } from "../rendering/SceneAlignmentDebug";
import { SparkScene } from "../rendering/SparkScene";
import { SplatEffectDebug } from "../rendering/SplatEffectDebug";
import { SplatEffectTimelineDriver } from "../rendering/SplatEffectTimelineDriver";
import { XRLocomotionRig } from "../rendering/XRLocomotionRig";
import { SceneAnchorProbe } from "../sceneAnchor/SceneAnchorProbe";
import { BUILT_IN_SCENE_ALIGNMENTS } from "../sceneAnchor/builtInSceneAlignments";
import { useSceneAnchor } from "../sceneAnchor/useSceneAnchor";
import { useSplatEffects } from "../splatEffects/useSplatEffects";
import type { SceneDefinition } from "../types/scene";
import { DesktopHud } from "../ui/desktop/DesktopHud";
import { XRLoadingOverlay } from "../ui/xr/XRLoadingOverlay";
import { XRMenu } from "../ui/xr/XRMenu";
import { useXRMenu } from "../ui/xr/useXRMenu";
import { useSceneCatalog } from "./useSceneCatalog";

const xrStore = createXRStore({
  emulate: false,
});

const DEMO_MORPH_PREWARM_PROGRESS = 0.002;
const DEMO_MORPH_PREWARM_MS = 700;
const CAMERA_EXPORT_READY_TIMEOUT_MS = 8_000;
const CAMERA_EXPORT_READY_SETTLE_MS = 700;
function exitVrSession() {
  void xrStore
    .getState()
    .session?.end()
    .catch((error: unknown) => {
      console.warn("Morph Lab could not exit the active XR session.", error);
    });
}

export function MorphLabApp() {
  const environment = useMemo(() => readAppEnvironment(import.meta.env), []);
  const catalog = useSceneCatalog(environment.sceneCatalogUrl);
  const defaultSceneAlignmentsAppliedRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [demoFadeVisible, setDemoFadeVisible] = useState(false);
  const [demoFocusPanel, setDemoFocusPanel] = useState<DemoFocusPanel | null>(null);
  const [demoFocusSignal, setDemoFocusSignal] = useState(0);
  const [demoRunning, setDemoRunning] = useState(false);
  const [activeDemoPresetId, setActiveDemoPresetId] = useState<string | null>(null);
  const [importedScenes, setImportedScenes] = useState<readonly SceneDefinition[] | null>(null);
  const scenes = importedScenes ?? catalog.scenes;
  const performanceDiagnostics = usePerformanceDiagnostics();
  const sceneReadyWaitersRef = useRef(new Set<() => void>());
  const waitForNextSceneReady = useCallback(
    (timeoutMs: number) =>
      new Promise<void>((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) {
            return;
          }
          settled = true;
          sceneReadyWaitersRef.current.delete(finish);
          resolve();
        };

        sceneReadyWaitersRef.current.add(finish);
        window.setTimeout(finish, timeoutMs);
      }),
    [],
  );
  const prepareHighQualityCameraExport = useCallback(async () => {
    const previousSettings = performanceDiagnostics.settings;
    const shouldWaitForSceneReload =
      previousSettings.forceLowResolution ||
      !previousSettings.forceHighResolution ||
      previousSettings.lodEnabled;
    const sceneReadyPromise = shouldWaitForSceneReload
      ? waitForNextSceneReady(CAMERA_EXPORT_READY_TIMEOUT_MS)
      : Promise.resolve();

    performanceDiagnostics.setForceLowResolution(false);
    performanceDiagnostics.setForceHighResolution(true);
    performanceDiagnostics.setLodEnabled(false);
    await sceneReadyPromise;
    await wait(CAMERA_EXPORT_READY_SETTLE_MS);
    return () => {
      performanceDiagnostics.setForceHighResolution(previousSettings.forceHighResolution);
      performanceDiagnostics.setForceLowResolution(previousSettings.forceLowResolution);
      performanceDiagnostics.setLodEnabled(previousSettings.lodEnabled);
    };
  }, [performanceDiagnostics, waitForNextSceneReady]);
  const cameraPathRecorder = useCameraPathRecorder({
    prepareHighQualityRender: prepareHighQualityCameraExport,
  });
  const morphEffects = useMorphEffects();
  const splatEffects = useSplatEffects();
  const webcamHandField = useWebcamHandField();
  const previousEffectActivityRef = useRef({
    morph: false,
    splat: false,
    webcam: false,
  });
  const menu = useXRMenu({
    defaultSceneId: environment.defaultSceneId,
    scenes,
  });
  const markSceneReady = useCallback(
    (metrics: Parameters<typeof menu.markSceneReady>[0]) => {
      menu.markSceneReady(metrics);
      const waiters = Array.from(sceneReadyWaitersRef.current);
      sceneReadyWaitersRef.current.clear();
      for (const resolve of waiters) {
        resolve();
      }
    },
    [menu.markSceneReady],
  );

  useEffect(() => {
    document.title = `${environment.appName} v${environment.appVersion}`;
  }, [environment.appName, environment.appVersion]);

  const openSceneImporter = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleImportedSceneFile = useCallback((file: File | null) => {
    if (!file) {
      return;
    }

    const sourceUrl = URL.createObjectURL(file);
    const importedScene = createImportedPlyScene(file, sourceUrl);
    setImportedScenes((current) => {
      for (const scene of current ?? []) {
        if (scene.sourceUrl.startsWith("blob:")) {
          URL.revokeObjectURL(scene.sourceUrl);
        }
      }
      return [importedScene];
    });
  }, []);

  useEffect(
    () => () => {
      for (const scene of importedScenes ?? []) {
        if (scene.sourceUrl.startsWith("blob:")) {
          URL.revokeObjectURL(scene.sourceUrl);
        }
      }
    },
    [importedScenes],
  );

  const activeScene = scenes.find((scene) => scene.id === menu.currentSceneId) ?? scenes[0] ?? null;
  const morphTargetScene =
    scenes.find((scene) => scene.id === morphEffects.settings.targetSceneId) ?? null;
  const morphIsReady = Boolean(
    morphEffects.settings.enabled &&
      activeScene &&
      morphTargetScene &&
      morphTargetScene.id !== activeScene.id,
  );
  const morphShouldRender = Boolean(
    morphIsReady &&
      (morphEffects.settings.playbackMode === "play" || morphEffects.settings.progress > 0.001),
  );
  const sceneAnchor = useSceneAnchor(activeScene?.id ?? null);
  const previousScene = getAdjacentScene(scenes, menu.currentSceneId, -1);
  const nextScene = getAdjacentScene(scenes, menu.currentSceneId, 1);
  const sceneAssetMode = performanceDiagnostics.settings.forceLowResolution
    ? "lr"
    : performanceDiagnostics.settings.forceHighResolution
      ? "hr"
      : "default";
  const splatSceneTopology = [
    activeScene?.id ?? "none",
    sceneAssetMode,
    splatEffects.settings.mode === "volumetricKaleidoscope"
      ? `vol-${splatEffects.settings.volumetricKaleidoscope.instanceCount}`
      : webcamHandField.settings.enabled
        ? "webcam-hand"
        : splatEffects.settings.mode === "off"
          ? "plain"
          : "modified",
  ].join(":");
  const morphSceneTopology = [
    activeScene?.id ?? "none",
    morphTargetScene?.id ?? "none",
    sceneAssetMode,
  ].join(":");
  const applySceneSettings = sceneAnchor.applySceneSettings;

  useEffect(() => {
    const currentActivity = {
      morph: morphEffects.settings.enabled,
      splat: splatEffects.settings.mode !== "off",
      webcam: webcamHandField.settings.enabled,
    };
    const previousActivity = previousEffectActivityRef.current;
    previousEffectActivityRef.current = currentActivity;

    if (currentActivity.splat && !previousActivity.splat) {
      morphEffects.setValue("enabled", false);
      webcamHandField.stop();
      return;
    }

    if (currentActivity.webcam && !previousActivity.webcam) {
      morphEffects.setValue("enabled", false);
      splatEffects.pause();
      splatEffects.setMode("off");
      return;
    }

    if (currentActivity.morph && !previousActivity.morph) {
      splatEffects.pause();
      splatEffects.setMode("off");
      webcamHandField.stop();
    }
  }, [
    morphEffects,
    morphEffects.settings.enabled,
    splatEffects,
    splatEffects.settings.mode,
    webcamHandField,
    webcamHandField.settings.enabled,
  ]);

  useEffect(() => {
    if (defaultSceneAlignmentsAppliedRef.current || scenes.length === 0) {
      return;
    }
    defaultSceneAlignmentsAppliedRef.current = true;
    applySceneSettings(BUILT_IN_SCENE_ALIGNMENTS);
  }, [applySceneSettings, scenes.length]);

  const applyDemoPreset = useCallback(
    (preset: DemoPreset) => {
      if (!scenes.some((scene) => scene.id === preset.currentSceneId)) {
        menu.markSceneError(`Demo scene not found: ${preset.currentSceneId}`);
        return;
      }
      if (preset.targetSceneId && !scenes.some((scene) => scene.id === preset.targetSceneId)) {
        menu.markSceneError(`Demo target scene not found: ${preset.targetSceneId}`);
        return;
      }

      void runDemoPreset({
        applySceneSettings,
        menu,
        morphEffects,
        performanceDiagnostics,
        preset,
        setDemoFocusPanel,
        setDemoFadeVisible,
        setDemoFocusSignal,
        setDemoRunning,
        setActiveDemoPresetId,
        splatEffects,
      });
    },
    [applySceneSettings, menu, morphEffects, performanceDiagnostics, scenes, splatEffects],
  );

  return (
    <main
      className={`app-shell ${cameraPathRecorder.isCinematicMode ? "app-shell--cinematic" : ""}`}
    >
      <output className="mobile-gate">
        <div className="mobile-gate__panel">
          <h1>Morph Lab</h1>
          <p>Mobile coming soon. Please view on a Desktop browser or Quest 3.</p>
        </div>
      </output>
      <input
        accept=".ply"
        aria-label="Import PLY splat scene"
        hidden
        onChange={(event) => {
          handleImportedSceneFile(event.currentTarget.files?.[0] ?? null);
          event.currentTarget.value = "";
        }}
        ref={fileInputRef}
        type="file"
      />
      <Canvas
        camera={{ far: 1000, fov: 75, near: 0.01, position: [0, 0, 0] }}
        dpr={performanceDiagnostics.settings.rendererPixelRatio}
        gl={{ antialias: false, powerPreference: "high-performance" }}
      >
        <XR store={xrStore}>
          <color attach="background" args={[activeScene?.backgroundColor ?? "#111111"]} />
          <PerformanceMonitor diagnostics={performanceDiagnostics} />
          <MorphEffectTimelineDriver morphEffects={morphEffects} />
          <SplatEffectTimelineDriver splatEffects={splatEffects} />
          <SceneAnchorProbe anchor={sceneAnchor} preserveViewSignal={menu.preserveViewSignal} />
          <SceneAlignmentDebug sceneAnchor={sceneAnchor} />
          <CameraPathController onRegister={cameraPathRecorder.registerController} />
          <SplatEffectDebug
            anchorOffset={sceneAnchor.offset}
            scene={activeScene}
            splatEffects={splatEffects}
          />
          <MorphEffectDebug
            anchorOffset={sceneAnchor.offset}
            scene={activeScene}
            settings={morphEffects.settings}
          />
          {morphShouldRender ? (
            <MorphScene
              key={morphSceneTopology}
              anchorOffset={sceneAnchor.offset}
              currentScene={activeScene}
              morphEffects={morphEffects}
              onError={menu.markSceneError}
              onLoadDuration={performanceDiagnostics.recordSceneLoad}
              onLoading={menu.markSceneLoading}
              onReady={markSceneReady}
              performanceSettings={performanceDiagnostics.settings}
              targetScene={morphTargetScene}
            />
          ) : (
            <SparkScene
              key={splatSceneTopology}
              anchorOffset={sceneAnchor.offset}
              forceHighResolution={performanceDiagnostics.settings.forceHighResolution}
              forceLowResolution={performanceDiagnostics.settings.forceLowResolution}
              lodEnabled={performanceDiagnostics.settings.lodEnabled}
              onError={menu.markSceneError}
              onLoadDuration={performanceDiagnostics.recordSceneLoad}
              onLoading={menu.markSceneLoading}
              onReady={markSceneReady}
              scene={activeScene}
              splatEffects={splatEffects}
              webcamHandField={webcamHandField}
            />
          )}
          <DesktopKeyboardRig
            onControlsUpdateMeasured={performanceDiagnostics.recordControlsUpdate}
          />
          <XRLocomotionRig
            menu={menu}
            onControlsUpdateMeasured={performanceDiagnostics.recordControlsUpdate}
            sceneAnchor={sceneAnchor}
          />
          <XRFpsOverlay diagnostics={performanceDiagnostics} />
          <XRLoadingOverlay menu={menu} />
          <XRMenu
            catalogError={catalog.errorMessage}
            currentScene={activeScene}
            environment={environment}
            isCatalogLoading={catalog.isLoading}
            menu={menu}
            morphEffects={morphEffects}
            nextScene={nextScene}
            onImportScene={openSceneImporter}
            onExitVr={exitVrSession}
            performance={performanceDiagnostics}
            previousScene={previousScene}
            sceneAnchor={sceneAnchor}
            scenes={scenes}
            splatEffects={splatEffects}
          />
        </XR>
      </Canvas>
      <DesktopHud
        catalogError={catalog.errorMessage}
        cameraPathRecorder={cameraPathRecorder}
        currentScene={activeScene}
        demoFocusPanel={demoFocusPanel}
        demoFocusSignal={demoFocusSignal}
        environment={environment}
        isCatalogLoading={catalog.isLoading}
        menu={menu}
        morphEffects={morphEffects}
        nextScene={nextScene}
        onImportScene={openSceneImporter}
        onEnterVr={() => {
          void xrStore.enterVR();
        }}
        performance={performanceDiagnostics}
        previousScene={previousScene}
        sceneAnchor={sceneAnchor}
        scenes={scenes}
        splatEffects={splatEffects}
        webcamHandField={webcamHandField}
      />
      <DemoPresetPanel
        activePresetId={activeDemoPresetId}
        busy={demoRunning}
        morphEffects={morphEffects}
        onApplyPreset={applyDemoPreset}
        presets={DEMO_PRESETS}
        splatEffects={splatEffects}
      />
      <div
        aria-hidden="true"
        className={`demo-fade demo-fade--${demoFadeVisible ? "visible" : "hidden"}`}
      />
    </main>
  );
}

async function runDemoPreset({
  applySceneSettings,
  menu,
  morphEffects,
  performanceDiagnostics,
  preset,
  setDemoFocusPanel,
  setDemoFadeVisible,
  setDemoFocusSignal,
  setDemoRunning,
  setActiveDemoPresetId,
  splatEffects,
}: {
  readonly applySceneSettings: (settings: NonNullable<DemoPreset["sceneAlignment"]>) => void;
  readonly menu: ReturnType<typeof useXRMenu>;
  readonly morphEffects: ReturnType<typeof useMorphEffects>;
  readonly performanceDiagnostics: ReturnType<typeof usePerformanceDiagnostics>;
  readonly preset: DemoPreset;
  readonly setDemoFocusPanel: (panel: DemoFocusPanel) => void;
  readonly setDemoFadeVisible: (visible: boolean) => void;
  readonly setDemoFocusSignal: (readNext: (value: number) => number) => void;
  readonly setDemoRunning: (running: boolean) => void;
  readonly setActiveDemoPresetId: (presetId: string | null) => void;
  readonly splatEffects: ReturnType<typeof useSplatEffects>;
}) {
  setDemoRunning(true);
  setActiveDemoPresetId(preset.id);
  try {
    setDemoFocusPanel(preset.focusPanel);
    resetDemoRuntimeState({ morphEffects, performanceDiagnostics, splatEffects });
    if (preset.sceneAlignment) {
      applySceneSettings(preset.sceneAlignment);
    }
    applyDemoPerformanceSettings(performanceDiagnostics, preset);

    if (preset.mode === "morphTransition") {
      setDemoFadeVisible(true);
      await wait(450);
      morphEffects.setValue("enabled", false);
      morphEffects.setValue("targetSceneId", null);
      morphEffects.setValue("progress", 0);
      morphEffects.setValue("elapsedSeconds", 0);
      menu.loadSceneById(preset.currentSceneId);
      await wait(900);
      applyDemoMorphSettings(morphEffects, preset);
      morphEffects.setValue("progress", DEMO_MORPH_PREWARM_PROGRESS);
      morphEffects.setValue(
        "elapsedSeconds",
        DEMO_MORPH_PREWARM_PROGRESS * (preset.morph?.durationSeconds ?? 1),
      );
      applyDemoSplatEffectSettings(splatEffects, preset);
      await wait(DEMO_MORPH_PREWARM_MS);
      setDemoFadeVisible(false);
      await wait(preset.startDelayMs ?? 3000);
      morphEffects.play();
      setDemoFocusSignal((value) => value + 1);
      return;
    }

    menu.loadSceneById(preset.currentSceneId);
    applyDemoMorphSettings(morphEffects, preset);
    applyDemoSplatEffectSettings(splatEffects, preset);
    setDemoFocusSignal((value) => value + 1);
  } finally {
    setDemoFadeVisible(false);
    setDemoRunning(false);
  }
}

function resetDemoRuntimeState({
  morphEffects,
  performanceDiagnostics,
  splatEffects,
}: {
  readonly morphEffects: ReturnType<typeof useMorphEffects>;
  readonly performanceDiagnostics: ReturnType<typeof usePerformanceDiagnostics>;
  readonly splatEffects: ReturnType<typeof useSplatEffects>;
}) {
  morphEffects.setValue("enabled", false);
  morphEffects.setValue("targetSceneId", null);
  morphEffects.setValue("progress", 0);
  morphEffects.setValue("elapsedSeconds", 0);
  splatEffects.resetEffects();
  performanceDiagnostics.setForceHighResolution(false);
  performanceDiagnostics.setForceLowResolution(false);
}

function applyDemoMorphSettings(
  morphEffects: ReturnType<typeof useMorphEffects>,
  preset: DemoPreset,
) {
  if (!preset.morph) {
    morphEffects.setValue("enabled", false);
    morphEffects.setValue("targetSceneId", null);
    morphEffects.setValue("progress", 0);
    morphEffects.setValue("elapsedSeconds", 0);
    return;
  }

  morphEffects.setValue("targetSceneId", preset.targetSceneId);
  morphEffects.setValue("maskMode", preset.morph.maskMode);
  morphEffects.setValue("playbackCurve", preset.morph.playbackCurve);
  morphEffects.setValue("playbackMode", preset.morph.playbackMode);
  morphEffects.setValue("progress", preset.morph.progress);
  morphEffects.setValue("elapsedSeconds", preset.morph.progress * preset.morph.durationSeconds);
  morphEffects.setValue("durationSeconds", preset.morph.durationSeconds);
  morphEffects.setValue("assetMode", preset.morph.assetMode);
  morphEffects.setValue("invert", preset.morph.invert);
  morphEffects.setValue("debugField", preset.morph.debugField);
  morphEffects.setValue("reverseFractalDirection", preset.morph.reverseFractalDirection);
  morphEffects.setValue("centerX", preset.morph.centerX);
  morphEffects.setValue("centerY", preset.morph.centerY);
  morphEffects.setValue("centerZ", preset.morph.centerZ);
  morphEffects.setValue("radiusMeters", preset.morph.radiusMeters);
  morphEffects.setValue("softnessMeters", preset.morph.softnessMeters);
  morphEffects.setValue("idleAnimationAmount", preset.morph.idleAnimationAmount);
  morphEffects.setValue("enabled", preset.morph.enabled);
}

function applyDemoSplatEffectSettings(
  splatEffects: ReturnType<typeof useSplatEffects>,
  preset: DemoPreset,
) {
  if (!preset.splatEffect) {
    splatEffects.pause();
    splatEffects.setMode("off");
    return;
  }

  splatEffects.setMode(preset.splatEffect.mode);
  for (const [field, value] of Object.entries(preset.splatEffect.fractalBreathing)) {
    splatEffects.setFractalBreathingValue(
      field as keyof NonNullable<DemoPreset["splatEffect"]>["fractalBreathing"],
      value,
    );
  }
  for (const [field, value] of Object.entries(preset.splatEffect.timeline)) {
    splatEffects.setTimelineValue(
      field as keyof NonNullable<DemoPreset["splatEffect"]>["timeline"],
      value,
    );
  }
}

function applyDemoPerformanceSettings(
  performanceDiagnostics: ReturnType<typeof usePerformanceDiagnostics>,
  preset: DemoPreset,
) {
  if (preset.performance?.forceHighResolution !== undefined) {
    performanceDiagnostics.setForceHighResolution(preset.performance.forceHighResolution);
  }
  if (preset.performance?.forceLowResolution !== undefined) {
    performanceDiagnostics.setForceLowResolution(preset.performance.forceLowResolution);
  }
  if (preset.performance?.lodEnabled !== undefined) {
    performanceDiagnostics.setLodEnabled(preset.performance.lodEnabled);
  }
  if (preset.performance?.rendererPixelRatio !== undefined) {
    performanceDiagnostics.setRendererPixelRatio(preset.performance.rendererPixelRatio);
  }
}

function wait(durationMs: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, durationMs));
}

function createImportedPlyScene(file: File, sourceUrl: string): SceneDefinition {
  const label = readFileLabel(file.name);
  const id = `imported-${slugify(label)}-${Date.now()}`;
  return {
    assets: {
      colliderUrl: "",
      highResolutionUrl: sourceUrl,
      lowResolutionUrl: sourceUrl,
      panoUrl: "",
      promptUrl: "",
      sourcePageUrl: "",
    },
    backgroundColor: "#080b0f",
    camera: {
      position: [0, 0, 0],
      rotationQuaternion: [0, 0, 0, 1],
    },
    format: "ply",
    id,
    label,
    lod: false,
    paged: false,
    sourceUrl,
    transform: {
      position: [0, 0, -3],
      rotationQuaternion: [0, 0, 0, 1],
      uniformScale: 1,
    },
  };
}

function readFileLabel(fileName: string): string {
  const withoutExtension = fileName.replace(/\.ply$/i, "");
  return withoutExtension
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function getAdjacentScene(
  scenes: readonly SceneDefinition[],
  sceneId: string | null,
  direction: 1 | -1,
): SceneDefinition | null {
  if (scenes.length === 0) {
    return null;
  }

  const currentIndex = scenes.findIndex((scene) => scene.id === sceneId);
  const safeIndex = currentIndex >= 0 ? currentIndex : 0;
  return scenes[(safeIndex + direction + scenes.length) % scenes.length] ?? null;
}
