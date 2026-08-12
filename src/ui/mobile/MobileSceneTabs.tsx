import type { AudioReactivityState } from "../../audio/audioReactiveTypes";
import type { CameraKeyframe } from "../../camera/cameraPathTypes";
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
  const selected =
    cameraPathRecorder.keyframes.find(
      (keyframe) => keyframe.id === cameraPathRecorder.selectedKeyframeId,
    ) ??
    cameraPathRecorder.keyframes[0] ??
    null;

  return (
    <section className="mobile-hud__section">
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button onClick={cameraPathRecorder.addCurrentKeyframe} type="button">
          Add Keyframe
        </button>
        <button onClick={cameraPathRecorder.clearKeyframes} type="button">
          Clear
        </button>
      </div>
      <MobileSlider
        label={`Playhead ${cameraPathRecorder.playheadTimeSeconds.toFixed(2)}s`}
        max={cameraPathRecorder.durationSeconds}
        min={0}
        onChange={cameraPathRecorder.setPlayheadTimeSeconds}
        step={1 / cameraPathRecorder.fps}
        value={cameraPathRecorder.playheadTimeSeconds}
      />
      <MobileSlider
        label={`Duration ${cameraPathRecorder.durationSeconds.toFixed(1)}s`}
        max={60}
        min={1}
        onChange={cameraPathRecorder.setDurationSeconds}
        step={0.5}
        value={cameraPathRecorder.durationSeconds}
      />
      <label>
        <span>Keyframe</span>
        <select
          onChange={(event) =>
            cameraPathRecorder.setSelectedKeyframeId(event.currentTarget.value || null)
          }
          value={selected?.id ?? ""}
        >
          <option value="">None</option>
          {cameraPathRecorder.keyframes.map((keyframe, index) => (
            <option key={keyframe.id} value={keyframe.id}>
              {index + 1}: {keyframe.timeSeconds.toFixed(1)}s
            </option>
          ))}
        </select>
      </label>
      {selected ? (
        <MobileCameraKeyframeFields cameraPathRecorder={cameraPathRecorder} keyframe={selected} />
      ) : (
        <p className="mobile-hud__note">Add a view to begin authoring a camera path.</p>
      )}
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button
          disabled={!cameraPathRecorder.canPreview}
          onClick={cameraPathRecorder.preview}
          type="button"
        >
          Preview
        </button>
        <button
          disabled={cameraPathRecorder.keyframes.length === 0}
          onClick={cameraPathRecorder.downloadCameraPathJson}
          type="button"
        >
          Save Path
        </button>
      </div>
    </section>
  );
}

function MobileCameraKeyframeFields({
  cameraPathRecorder,
  keyframe,
}: {
  readonly cameraPathRecorder: CameraPathRecorderState;
  readonly keyframe: CameraKeyframe;
}) {
  const setPosition = (axis: "x" | "y" | "z", value: number) =>
    cameraPathRecorder.setKeyframeValues(keyframe.id, {
      position: { ...keyframe.position, [axis]: value },
    });
  return (
    <>
      <MobileSlider
        label={`Time ${keyframe.timeSeconds.toFixed(2)}s`}
        max={cameraPathRecorder.durationSeconds}
        min={0}
        onChange={(value) => cameraPathRecorder.setKeyframeTime(keyframe.id, value)}
        step={1 / cameraPathRecorder.fps}
        value={keyframe.timeSeconds}
      />
      <MobileSlider
        label={`X ${keyframe.position.x.toFixed(2)}`}
        max={20}
        min={-20}
        onChange={(value) => setPosition("x", value)}
        step={0.05}
        value={keyframe.position.x}
      />
      <MobileSlider
        label={`Y ${keyframe.position.y.toFixed(2)}`}
        max={20}
        min={-20}
        onChange={(value) => setPosition("y", value)}
        step={0.05}
        value={keyframe.position.y}
      />
      <MobileSlider
        label={`Z ${keyframe.position.z.toFixed(2)}`}
        max={20}
        min={-20}
        onChange={(value) => setPosition("z", value)}
        step={0.05}
        value={keyframe.position.z}
      />
      <MobileSlider
        label={`Yaw ${keyframe.yawDegrees.toFixed(0)} deg`}
        max={180}
        min={-180}
        onChange={(value) =>
          cameraPathRecorder.setKeyframeValues(keyframe.id, { yawDegrees: value })
        }
        step={1}
        value={keyframe.yawDegrees}
      />
      <MobileSlider
        label={`Pitch ${keyframe.pitchDegrees.toFixed(0)} deg`}
        max={89}
        min={-89}
        onChange={(value) =>
          cameraPathRecorder.setKeyframeValues(keyframe.id, { pitchDegrees: value })
        }
        step={1}
        value={keyframe.pitchDegrees}
      />
      <MobileSlider
        label={`Roll ${keyframe.rollDegrees.toFixed(0)} deg`}
        max={180}
        min={-180}
        onChange={(value) =>
          cameraPathRecorder.setKeyframeValues(keyframe.id, { rollDegrees: value })
        }
        step={1}
        value={keyframe.rollDegrees}
      />
      <MobileSlider
        label={`FOV ${keyframe.fovDegrees.toFixed(0)} deg`}
        max={140}
        min={10}
        onChange={(value) =>
          cameraPathRecorder.setKeyframeValues(keyframe.id, { fovDegrees: value })
        }
        step={1}
        value={keyframe.fovDegrees}
      />
    </>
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
