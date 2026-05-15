import { Canvas } from "@react-three/fiber";
import { XR, createXRStore } from "@react-three/xr";
import { useEffect, useMemo } from "react";
import { readAppEnvironment } from "../config/env";
import { PerformanceMonitor } from "../performance/PerformanceMonitor";
import { XRFpsOverlay } from "../performance/XRFpsOverlay";
import { usePerformanceDiagnostics } from "../performance/usePerformanceDiagnostics";
import { DesktopKeyboardRig } from "../rendering/DesktopKeyboardRig";
import { SceneAlignmentDebug } from "../rendering/SceneAlignmentDebug";
import { SparkScene } from "../rendering/SparkScene";
import { XRLocomotionRig } from "../rendering/XRLocomotionRig";
import { SceneAnchorProbe } from "../sceneAnchor/SceneAnchorProbe";
import { useSceneAnchor } from "../sceneAnchor/useSceneAnchor";
import type { SceneDefinition } from "../types/scene";
import { DesktopHud } from "../ui/desktop/DesktopHud";
import { XRLoadingOverlay } from "../ui/xr/XRLoadingOverlay";
import { XRMenu } from "../ui/xr/XRMenu";
import { useXRMenu } from "../ui/xr/useXRMenu";
import { useSceneCatalog } from "./useSceneCatalog";

const xrStore = createXRStore({
  emulate: false,
});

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
  const performanceDiagnostics = usePerformanceDiagnostics();
  const menu = useXRMenu({
    defaultSceneId: environment.defaultSceneId,
    scenes: catalog.scenes,
  });

  useEffect(() => {
    document.title = `${environment.appName} v${environment.appVersion}`;
  }, [environment.appName, environment.appVersion]);

  const activeScene =
    catalog.scenes.find((scene) => scene.id === menu.currentSceneId) ?? catalog.scenes[0] ?? null;
  const sceneAnchor = useSceneAnchor(activeScene?.id ?? null);
  const previousScene = getAdjacentScene(catalog.scenes, menu.currentSceneId, -1);
  const nextScene = getAdjacentScene(catalog.scenes, menu.currentSceneId, 1);

  return (
    <main className="app-shell">
      <Canvas
        camera={{ far: 1000, fov: 75, near: 0.01, position: [0, 0, 0] }}
        dpr={performanceDiagnostics.settings.rendererPixelRatio}
        gl={{ antialias: false, powerPreference: "high-performance" }}
      >
        <XR store={xrStore}>
          <color attach="background" args={[activeScene?.backgroundColor ?? "#111111"]} />
          <PerformanceMonitor diagnostics={performanceDiagnostics} />
          <SceneAnchorProbe anchor={sceneAnchor} />
          <SceneAlignmentDebug sceneAnchor={sceneAnchor} />
          <SparkScene
            anchorOffset={sceneAnchor.offset}
            forceHighResolution={performanceDiagnostics.settings.forceHighResolution}
            lodEnabled={performanceDiagnostics.settings.lodEnabled}
            onError={menu.markSceneError}
            onLoadDuration={performanceDiagnostics.recordSceneLoad}
            onLoading={menu.markSceneLoading}
            onReady={menu.markSceneReady}
            scene={activeScene}
          />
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
            nextScene={nextScene}
            onExitVr={exitVrSession}
            performance={performanceDiagnostics}
            previousScene={previousScene}
            sceneAnchor={sceneAnchor}
            scenes={catalog.scenes}
          />
        </XR>
      </Canvas>
      <DesktopHud
        catalogError={catalog.errorMessage}
        currentScene={activeScene}
        environment={environment}
        isCatalogLoading={catalog.isLoading}
        menu={menu}
        nextScene={nextScene}
        onEnterVr={() => {
          void xrStore.enterVR();
        }}
        performance={performanceDiagnostics}
        previousScene={previousScene}
        sceneAnchor={sceneAnchor}
        scenes={catalog.scenes}
      />
    </main>
  );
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
