import type { AudioReactivityState } from "../../audio/audioReactiveTypes";
import type { CameraPathRecorderState } from "../../camera/useCameraPathRecorder";
import { DemoModeBrowser } from "../../demo/DemoPresetPanel";
import type { DemoPreset } from "../../demo/demoPresets";
import type { InputRouter } from "../../input/InputRouter";
import type { MorphEffectsState } from "../../morphEffects/morphEffectTypes";
import type { PerformanceDiagnosticsState } from "../../performance/performanceTypes";
import type { SplatEffectsState } from "../../splatEffects/splatEffectTypes";
import type { SceneDefinition } from "../../types/scene";
import { InputDebugMonitor } from "../InputDebugMonitor";
import type { XRMenuState } from "../xr/useXRMenu";
import { MobileSlider } from "./MobileHudControls";

export function SceneTab({
  menu,
  scenes,
}: {
  readonly menu: XRMenuState;
  readonly scenes: readonly SceneDefinition[];
}) {
  return (
    <section className="mobile-hud__section">
      <label>
        <span>Reality</span>
        <select
          onChange={(event) => menu.selectScene(event.currentTarget.value)}
          value={menu.selectedSceneId ?? ""}
        >
          {scenes.map((scene) => (
            <option key={scene.id} value={scene.id}>
              {scene.label}
            </option>
          ))}
        </select>
      </label>
      <div className="mobile-hud__button-row">
        <button onClick={menu.loadPreviousScene} type="button" aria-label="Previous reality">
          ←
        </button>
        <button onClick={menu.loadSelectedScene} type="button">
          Load
        </button>
        <button onClick={menu.loadNextScene} type="button" aria-label="Next reality">
          →
        </button>
      </div>
    </section>
  );
}

export function DemosTab({
  activePresetId,
  audioReactivity,
  busy,
  currentSceneId,
  cameraPathRecorder,
  morphEffects,
  onApplyPreset,
  onOpenDetails,
  onSelectScene,
  presets,
  scenes,
  splatEffects,
}: {
  readonly activePresetId: string | null;
  readonly audioReactivity: AudioReactivityState;
  readonly busy: boolean;
  readonly currentSceneId: string | null;
  readonly cameraPathRecorder: CameraPathRecorderState;
  readonly morphEffects: MorphEffectsState;
  readonly onApplyPreset: (preset: DemoPreset) => void;
  readonly onOpenDetails: (preset: DemoPreset) => void;
  readonly onSelectScene: (preset: DemoPreset, sceneId: string) => void;
  readonly presets: readonly DemoPreset[];
  readonly scenes: readonly SceneDefinition[];
  readonly splatEffects: SplatEffectsState;
}) {
  return (
    <section className="mobile-hud__section mobile-hud__demo-list">
      <DemoModeBrowser
        activePresetId={activePresetId}
        audioReactivity={audioReactivity}
        busy={busy}
        currentSceneId={currentSceneId}
        morphEffects={morphEffects}
        onApplyPreset={onApplyPreset}
        onLaunchCinematicEditor={() => cameraPathRecorder.setCinematicMode(true)}
        onOpenDetails={onOpenDetails}
        onSelectScene={onSelectScene}
        presets={presets}
        scenes={scenes}
        splatEffects={splatEffects}
      />
    </section>
  );
}

export function CameraTab({
  cameraPathRecorder,
}: {
  readonly cameraPathRecorder: CameraPathRecorderState;
}) {
  const output = cameraPathRecorder.outputSettings;

  return (
    <section className="mobile-hud__section">
      <button
        className="mobile-hud__primary-action"
        onClick={() => cameraPathRecorder.setCinematicMode(true)}
        type="button"
      >
        Launch Cinematic Editor
      </button>
      <p className="mobile-hud__note">
        {cameraPathRecorder.keyframes.length} keyframes · {output.aspectRatio} ·{" "}
        {output.width.toLocaleString()} x {output.height.toLocaleString()}
      </p>
      <p className="mobile-hud__note">{cameraPathRecorder.statusMessage}</p>
    </section>
  );
}

export function QualityTab({
  inputRouter,
  performance,
}: {
  readonly inputRouter: InputRouter;
  readonly performance: PerformanceDiagnosticsState;
}) {
  const { settings } = performance;
  const qualitySelected = !settings.forceLowResolution && !settings.forceHighResolution;
  const applyQuality = (mode: "balanced" | "quality") => {
    performance.setForceLowResolution(mode === "balanced");
    performance.setForceHighResolution(false);
    performance.setLodEnabled(mode === "quality");
    performance.setRendererPixelRatio(mode === "balanced" ? 0.75 : 1);
  };
  return (
    <section className="mobile-hud__section">
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button
          className={settings.forceLowResolution ? "is-selected" : undefined}
          onClick={() => applyQuality("balanced")}
          type="button"
        >
          Balanced
        </button>
        <button
          className={qualitySelected ? "is-selected" : undefined}
          onClick={() => applyQuality("quality")}
          type="button"
        >
          Quality
        </button>
      </div>
      <MobileSlider
        label={`Resolution scale ${settings.rendererPixelRatio.toFixed(2)}x`}
        max={1}
        min={0.5}
        onChange={performance.setRendererPixelRatio}
        step={0.05}
        value={settings.rendererPixelRatio}
      />
      <label
        className={`mobile-hud__toggle mobile-hud__toggle--${settings.showFpsOverlay ? "on" : "off"}`}
      >
        <input
          checked={settings.showFpsOverlay}
          onChange={(event) => performance.setShowFpsOverlay(event.currentTarget.checked)}
          type="checkbox"
        />
        FPS {settings.showFpsOverlay ? "Enabled" : "Disabled"}
      </label>
      <p className="mobile-hud__note">
        Balanced uses the lightweight splat at a lower render scale. Quality uses adaptive RAD LoD
        where available.
      </p>
      <details className="mobile-hud__debug-details">
        <summary>Debug Input Monitor</summary>
        <InputDebugMonitor inputRouter={inputRouter} />
      </details>
    </section>
  );
}
