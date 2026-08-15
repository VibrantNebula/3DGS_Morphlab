import { Canvas } from "@react-three/fiber";
import { XR, createXRStore } from "@react-three/xr";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAudioReactivity } from "../audio/useAudioReactivity";
import { CameraPathController } from "../camera/CameraPathController";
import { CameraPathSceneEditor } from "../camera/CameraPathSceneEditor";
import { useCameraPathRecorder } from "../camera/useCameraPathRecorder";
import { useCinematicEffectRuntime } from "../camera/useCinematicEffectRuntime";
import { readAppEnvironment } from "../config/env";
import { DemoPresetPanel } from "../demo/DemoPresetPanel";
import { DEMO_PRESETS, type DemoPreset } from "../demo/demoPresets";
import { useDemoPresetRunner } from "../demo/useDemoPresetRunner";
import { useWebcamHandField } from "../handTracking/useWebcamHandField";
import { DesktopInputAdapter } from "../input/DesktopInputAdapter";
import { InputRouter } from "../input/InputRouter";
import { useTouchControlsAvailable, useTouchLayout } from "../input/useInputPlatform";
import {
  INITIAL_FRACTAL_REVEAL,
  INITIAL_FRACTAL_REVEAL_TOTAL_DURATION_MS,
  configureInitialFractalReveal,
  readInitialFractalRevealProgress,
} from "../morphEffects/initialFractalReveal";
import { restartFractalReveal } from "../morphEffects/restartFractalReveal";
import { useMorphEffects } from "../morphEffects/useMorphEffects";
import { PerformanceMonitor } from "../performance/PerformanceMonitor";
import { XRFpsOverlay } from "../performance/XRFpsOverlay";
import { usePerformanceDiagnostics } from "../performance/usePerformanceDiagnostics";
import { useMorphLabQaBridge } from "../qa/useMorphLabQaBridge";
import { AudioAnalysisDriver } from "../rendering/AudioAnalysisDriver";
import { MorphEffectDebug } from "../rendering/MorphEffectDebug";
import { MorphEffectTimelineDriver } from "../rendering/MorphEffectTimelineDriver";
import { MorphScene } from "../rendering/MorphScene";
import { NonXrLocomotionRig } from "../rendering/NonXrLocomotionRig";
import { SceneAlignmentDebug } from "../rendering/SceneAlignmentDebug";
import { SceneReadinessCoordinator } from "../rendering/SceneReadinessCoordinator";
import { SparkScene } from "../rendering/SparkScene";
import { SplatEffectDebug } from "../rendering/SplatEffectDebug";
import { SplatEffectTimelineDriver } from "../rendering/SplatEffectTimelineDriver";
import { XRLocomotionRig } from "../rendering/XRLocomotionRig";
import { SceneAnchorProbe } from "../sceneAnchor/SceneAnchorProbe";
import { BUILT_IN_SCENE_ALIGNMENTS } from "../sceneAnchor/builtInSceneAlignments";
import { useSceneAnchor } from "../sceneAnchor/useSceneAnchor";
import { useSplatEffects } from "../splatEffects/useSplatEffects";
import type { SceneDefinition } from "../types/scene";
import { HelpAbout } from "../ui/HelpAbout";
import { CinematicTimelineEditor } from "../ui/desktop/CinematicTimelineEditor";
import { CompositionOverlay } from "../ui/desktop/CompositionOverlay";
import { DesktopHud } from "../ui/desktop/DesktopHud";
import { MobileHud } from "../ui/mobile/MobileHud";
import { MobileTouchControls } from "../ui/mobile/MobileTouchControls";
import { XRLoadingOverlay } from "../ui/xr/XRLoadingOverlay";
import { XRMenu } from "../ui/xr/XRMenu";
import { useXRMenu } from "../ui/xr/useXRMenu";
import { useExclusiveEffectMode } from "./useExclusiveEffectMode";
import { useSceneCatalog } from "./useSceneCatalog";

const xrStore = createXRStore({
  emulate: false,
});

const CAMERA_EXPORT_READY_TIMEOUT_MS = 8_000;
const CAMERA_EXPORT_READY_SETTLE_MS = 700;
type ActiveOverlay = "demo" | "desktopControls" | "help" | "mobileControls" | null;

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
  const inputRouter = useMemo(() => new InputRouter(), []);
  const isTouchLayout = useTouchLayout();
  const touchControlsAvailable = useTouchControlsAvailable();
  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>(null);
  const [studioFocusRequest, setStudioFocusRequest] = useState({
    panel: null as DemoPreset["focusPanel"] | null,
    signal: 0,
  });
  const desktopControlsOpen = activeOverlay === "desktopControls";
  const helpAboutOpen = activeOverlay === "help";
  const mobileSettingsOpen = activeOverlay === "mobileControls";
  const catalog = useSceneCatalog(environment.sceneCatalogUrl);
  const defaultSceneAlignmentsAppliedRef = useRef(false);
  const initialRevealConfiguredRef = useRef(false);
  const initialRevealFrameRef = useRef<number | null>(null);
  const initialRevealPendingSceneRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importedScenes, setImportedScenes] = useState<readonly SceneDefinition[] | null>(null);
  const scenes = importedScenes ?? catalog.scenes;
  const performanceDiagnostics = usePerformanceDiagnostics();
  const sceneReadinessRef = useRef(new SceneReadinessCoordinator());
  const waitForNextSceneReady = useCallback(
    (timeoutMs: number) => sceneReadinessRef.current.waitForNextReady(timeoutMs),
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
  const morphEffects = useMorphEffects();
  const splatEffects = useSplatEffects();
  const audioReactivity = useAudioReactivity();
  const webcamHandField = useWebcamHandField();
  const menu = useXRMenu({
    defaultSceneId: environment.defaultSceneId,
    scenes,
  });
  const cinematicEffects = useCinematicEffectRuntime({
    menu,
    morphEffects,
    scenes,
    splatEffects,
  });
  const cameraPathRecorder = useCameraPathRecorder({
    applyEffectFrame: cinematicEffects.applyEffectFrame,
    captureEffectSnapshot: cinematicEffects.captureEffectSnapshot,
    prepareHighQualityRender: prepareHighQualityCameraExport,
  });
  const showGlobalChrome = !cameraPathRecorder.isCinematicMode;
  useMorphLabQaBridge({
    appVersion: environment.appVersion,
    cameraPathRecorder,
  });
  useEffect(() => {
    if (cameraPathRecorder.isCinematicMode) {
      setActiveOverlay(null);
    }
  }, [cameraPathRecorder.isCinematicMode]);
  const startInitialReveal = useCallback(() => {
    const sceneId = initialRevealPendingSceneRef.current;
    if (!sceneId) {
      return;
    }
    initialRevealPendingSceneRef.current = null;
    const startedAt = performance.now();
    let lastUpdateAt = 0;
    const animate = (now: number) => {
      const settings = morphEffects.getSettings();
      const stillInitialReveal =
        settings.enabled &&
        settings.maskMode === INITIAL_FRACTAL_REVEAL.maskMode &&
        settings.sourceMode === "black" &&
        settings.targetSceneId === sceneId &&
        settings.playbackMode === "manual";
      if (!stillInitialReveal) {
        initialRevealFrameRef.current = null;
        return;
      }
      const elapsedMs = now - startedAt;
      if (now - lastUpdateAt >= 40 || elapsedMs >= INITIAL_FRACTAL_REVEAL_TOTAL_DURATION_MS) {
        lastUpdateAt = now;
        morphEffects.seekProgress(readInitialFractalRevealProgress(elapsedMs));
      }
      if (elapsedMs < INITIAL_FRACTAL_REVEAL_TOTAL_DURATION_MS) {
        initialRevealFrameRef.current = requestAnimationFrame(animate);
      } else {
        morphEffects.seekProgress(1);
        initialRevealFrameRef.current = null;
        setActiveOverlay((current) => current ?? "demo");
      }
    };
    initialRevealFrameRef.current = requestAnimationFrame(animate);
  }, [morphEffects.getSettings, morphEffects.seekProgress]);
  const markSceneReady = useCallback(
    (metrics: Parameters<typeof menu.markSceneReady>[0]) => {
      menu.markSceneReady(metrics);
      sceneReadinessRef.current.markReady();
      startInitialReveal();
    },
    [menu.markSceneReady, startInitialReveal],
  );
  const markSceneError = useCallback(
    (message: string) => {
      menu.markSceneError(message);
      sceneReadinessRef.current.markFailed(message);
    },
    [menu.markSceneError],
  );

  useEffect(
    () => () => {
      sceneReadinessRef.current.dispose();
      if (initialRevealFrameRef.current !== null) {
        cancelAnimationFrame(initialRevealFrameRef.current);
      }
    },
    [],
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
  useEffect(() => {
    if (!activeScene || initialRevealConfiguredRef.current) {
      return;
    }
    initialRevealConfiguredRef.current = true;
    initialRevealPendingSceneRef.current = activeScene.id;
    configureInitialFractalReveal(morphEffects, activeScene.id);
  }, [activeScene, morphEffects]);
  const morphTargetScene =
    scenes.find((scene) => scene.id === morphEffects.settings.targetSceneId) ?? null;
  const morphRevealsFromBlack = morphEffects.settings.sourceMode === "black";
  const morphIsReady = Boolean(
    morphEffects.settings.enabled &&
      morphTargetScene &&
      (morphRevealsFromBlack || (activeScene && morphTargetScene.id !== activeScene.id)),
  );
  const morphShouldRender = Boolean(
    morphIsReady &&
      (morphRevealsFromBlack ||
        morphEffects.settings.playbackMode === "play" ||
        morphEffects.settings.progress > 0.001),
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
        : audioReactivity.settings.enabled
          ? "audio-reactive"
          : splatEffects.settings.mode === "off"
            ? "plain"
            : "modified",
  ].join(":");
  const morphSceneTopology = [
    morphEffects.settings.sourceMode,
    activeScene?.id ?? "none",
    morphTargetScene?.id ?? "none",
  ].join(":");
  const applySceneSettings = sceneAnchor.applySceneSettings;
  const disableMorphEffects = useCallback(
    () => morphEffects.setValue("enabled", false),
    [morphEffects.setValue],
  );
  const disableSplatEffects = useCallback(() => {
    splatEffects.pause();
    splatEffects.setMode("off");
  }, [splatEffects.pause, splatEffects.setMode]);
  const disableAudioReactivity = useCallback(
    () => audioReactivity.setEnabled(false),
    [audioReactivity.setEnabled],
  );

  useExclusiveEffectMode({
    audio: audioReactivity.settings.enabled,
    disableAudio: disableAudioReactivity,
    disableMorph: disableMorphEffects,
    disableSplat: disableSplatEffects,
    disableWebcam: webcamHandField.stop,
    morph: morphEffects.settings.enabled,
    splat: splatEffects.settings.mode !== "off",
    webcam: webcamHandField.settings.enabled,
  });

  const demos = useDemoPresetRunner({
    applySceneSettings,
    audioReactivity,
    menu,
    morphEffects,
    performance: performanceDiagnostics,
    scenes,
    splatEffects,
  });
  const openDemoInControlStudio = useCallback((preset: DemoPreset) => {
    setStudioFocusRequest((current) => ({
      panel: preset.focusPanel,
      signal: current.signal + 1,
    }));
    setActiveOverlay("desktopControls");
  }, []);
  const selectDemoScene = useCallback(
    (preset: DemoPreset, sceneId: string) => {
      if (!preset.morph) {
        menu.loadSceneById(sceneId);
        return;
      }

      morphEffects.setValue("targetSceneId", sceneId);
      if (preset.mode === "morphReveal") {
        menu.loadSceneById(sceneId);
        restartFractalReveal(morphEffects, morphEffects.getSettings().maskMode);
        return;
      }

      morphEffects.setValue("enabled", true);
      if (preset.mode === "morphTransition") {
        morphEffects.seekProgress(0);
        morphEffects.play();
        return;
      }
      morphEffects.setValue("playbackMode", "manual");
      const progress = morphEffects.getSettings().progress;
      if (progress <= 0.001 || progress >= 0.999) {
        morphEffects.seekProgress(0.5);
      }
    },
    [menu.loadSceneById, morphEffects],
  );

  useEffect(() => {
    const unsubscribers = [
      inputRouter.subscribe("nextScene", menu.loadNextScene),
      inputRouter.subscribe("previousScene", menu.loadPreviousScene),
      inputRouter.subscribe("resetView", sceneAnchor.requestResetViewToAnchor),
      inputRouter.subscribe("toggleMenu", menu.toggleOpen),
    ];
    return () => {
      for (const unsubscribe of unsubscribers) unsubscribe();
    };
  }, [
    inputRouter,
    menu.loadNextScene,
    menu.loadPreviousScene,
    menu.toggleOpen,
    sceneAnchor.requestResetViewToAnchor,
  ]);

  const mobileDefaultsAppliedRef = useRef(false);
  useEffect(() => {
    if (!isTouchLayout || mobileDefaultsAppliedRef.current) return;
    mobileDefaultsAppliedRef.current = true;
    performanceDiagnostics.setForceHighResolution(false);
    performanceDiagnostics.setForceLowResolution(true);
    performanceDiagnostics.setLodEnabled(false);
    performanceDiagnostics.setRendererPixelRatio(0.75);
  }, [isTouchLayout, performanceDiagnostics]);

  useEffect(() => {
    if (defaultSceneAlignmentsAppliedRef.current || scenes.length === 0) {
      return;
    }
    defaultSceneAlignmentsAppliedRef.current = true;
    applySceneSettings(BUILT_IN_SCENE_ALIGNMENTS);
  }, [applySceneSettings, scenes.length]);

  return (
    <main
      className={`app-shell ${cameraPathRecorder.isCinematicMode ? "app-shell--cinematic" : ""}`}
    >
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
      <div className="scene-viewport">
        <Canvas
          camera={{ far: 1000, fov: 75, near: 0.01, position: [0, 0, 0] }}
          dpr={performanceDiagnostics.settings.rendererPixelRatio}
          gl={{ antialias: false, powerPreference: "high-performance" }}
        >
          <XR store={xrStore}>
            <color
              attach="background"
              args={[
                morphShouldRender && morphRevealsFromBlack
                  ? "#000000"
                  : (activeScene?.backgroundColor ?? "#111111"),
              ]}
            />
            <PerformanceMonitor diagnostics={performanceDiagnostics} />
            <AudioAnalysisDriver audio={audioReactivity} />
            <MorphEffectTimelineDriver morphEffects={morphEffects} />
            <SplatEffectTimelineDriver splatEffects={splatEffects} />
            <SceneAnchorProbe anchor={sceneAnchor} preserveViewSignal={menu.preserveViewSignal} />
            <SceneAlignmentDebug sceneAnchor={sceneAnchor} />
            <CameraPathController onRegister={cameraPathRecorder.registerController} />
            <CameraPathSceneEditor cameraPathRecorder={cameraPathRecorder} />
            <SplatEffectDebug
              anchorOffset={sceneAnchor.offset}
              audioReactivity={audioReactivity}
              scene={activeScene}
              splatEffects={splatEffects}
            />
            <MorphEffectDebug
              anchorOffset={sceneAnchor.offset}
              morphEffects={morphEffects}
              scene={activeScene}
            />
            {morphShouldRender ? (
              <MorphScene
                key={morphSceneTopology}
                anchorOffset={sceneAnchor.offset}
                currentScene={activeScene}
                morphEffects={morphEffects}
                onError={markSceneError}
                onLoadDuration={performanceDiagnostics.recordSceneLoad}
                onLoading={menu.markSceneLoading}
                onReady={markSceneReady}
                lodEnabled={performanceDiagnostics.settings.lodEnabled}
                targetScene={morphTargetScene}
              />
            ) : (
              <SparkScene
                key={splatSceneTopology}
                audioReactivity={audioReactivity}
                anchorOffset={sceneAnchor.offset}
                forceHighResolution={performanceDiagnostics.settings.forceHighResolution}
                forceLowResolution={performanceDiagnostics.settings.forceLowResolution}
                lodEnabled={performanceDiagnostics.settings.lodEnabled}
                onError={markSceneError}
                onLoadDuration={performanceDiagnostics.recordSceneLoad}
                onLoading={menu.markSceneLoading}
                onReady={markSceneReady}
                scene={activeScene}
                splatEffects={splatEffects}
                webcamHandField={webcamHandField}
              />
            )}
            <DesktopInputAdapter router={inputRouter} />
            <NonXrLocomotionRig
              enabled={!cameraPathRecorder.isBusy}
              onControlsUpdateMeasured={performanceDiagnostics.recordControlsUpdate}
              preserveRoll={cameraPathRecorder.isCinematicMode}
              router={inputRouter}
            />
            <XRLocomotionRig
              inputRouter={inputRouter}
              menu={menu}
              onControlsUpdateMeasured={performanceDiagnostics.recordControlsUpdate}
              sceneAnchor={sceneAnchor}
            />
            <XRFpsOverlay diagnostics={performanceDiagnostics} />
            <XRLoadingOverlay menu={menu} />
            <XRMenu
              audioReactivity={audioReactivity}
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
        <CompositionOverlay
          cinematicMode={cameraPathRecorder.isCinematicMode}
          output={cameraPathRecorder.outputSettings}
        />
      </div>
      {cameraPathRecorder.isCinematicMode ? (
        <CinematicTimelineEditor
          cameraPathRecorder={cameraPathRecorder}
          morphEffects={morphEffects}
          scenes={scenes}
          splatEffects={splatEffects}
        />
      ) : null}
      {showGlobalChrome && isTouchLayout ? (
        <>
          <MobileHud
            activePresetId={demos.activePresetId}
            audioReactivity={audioReactivity}
            cameraPathRecorder={cameraPathRecorder}
            catalogError={catalog.errorMessage}
            currentScene={activeScene}
            isCatalogLoading={catalog.isLoading}
            demoRequested={activeOverlay === "demo"}
            isOpen={mobileSettingsOpen || activeOverlay === "demo"}
            inputRouter={inputRouter}
            menu={menu}
            morphEffects={morphEffects}
            onApplyPreset={demos.applyPreset}
            onOpenChange={(open) => setActiveOverlay(open ? "mobileControls" : null)}
            onSelectDemoScene={selectDemoScene}
            performance={performanceDiagnostics}
            presetBusy={demos.running}
            presets={DEMO_PRESETS}
            scenes={scenes}
            splatEffects={splatEffects}
          />
          {touchControlsAvailable ? (
            <MobileTouchControls
              hidden={mobileSettingsOpen || activeOverlay === "demo"}
              router={inputRouter}
            />
          ) : null}
        </>
      ) : showGlobalChrome ? (
        <>
          <DesktopHud
            audioReactivity={audioReactivity}
            catalogError={catalog.errorMessage}
            cameraPathRecorder={cameraPathRecorder}
            currentScene={activeScene}
            demoFocusPanel={studioFocusRequest.panel}
            demoFocusSignal={studioFocusRequest.signal}
            environment={environment}
            isCatalogLoading={catalog.isLoading}
            inputRouter={inputRouter}
            isOpen={desktopControlsOpen}
            menu={menu}
            morphEffects={morphEffects}
            nextScene={nextScene}
            onImportScene={openSceneImporter}
            onOpenChange={(open) => setActiveOverlay(open ? "desktopControls" : null)}
            performance={performanceDiagnostics}
            previousScene={previousScene}
            sceneAnchor={sceneAnchor}
            scenes={scenes}
            splatEffects={splatEffects}
            webcamHandField={webcamHandField}
          />
          <DemoPresetPanel
            activePresetId={demos.activePresetId}
            audioReactivity={audioReactivity}
            busy={demos.running}
            currentSceneId={activeScene?.id ?? null}
            morphEffects={morphEffects}
            onOpenChange={(open) => setActiveOverlay(open ? "demo" : null)}
            onApplyPreset={demos.applyPreset}
            open={activeOverlay === "demo"}
            onOpenStudio={openDemoInControlStudio}
            onLaunchCinematicEditor={() => {
              setActiveOverlay(null);
              cameraPathRecorder.setCinematicMode(true);
            }}
            onSelectScene={selectDemoScene}
            presets={DEMO_PRESETS}
            scenes={scenes}
            splatEffects={splatEffects}
          />
        </>
      ) : null}
      {showGlobalChrome ? (
        <HelpAbout
          environment={environment}
          onOpenChange={(open) => setActiveOverlay(open ? "help" : null)}
          open={helpAboutOpen}
        />
      ) : null}
      <div
        aria-hidden="true"
        className={`demo-fade demo-fade--${demos.fadeVisible ? "visible" : "hidden"}`}
      />
    </main>
  );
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
