import {
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { AudioReactivityState } from "../../audio/audioReactiveTypes";
import type { CameraPathRecorderState } from "../../camera/useCameraPathRecorder";
import type { AppEnvironment } from "../../config/env";
import type { DemoFocusPanel } from "../../demo/demoPresets";
import type { WebcamHandFieldState } from "../../handTracking/handTrackingTypes";
import type { InputRouter } from "../../input/InputRouter";
import type { MorphEffectsState } from "../../morphEffects/morphEffectTypes";
import { QUEST_TARGET_FPS } from "../../performance/performanceDefaults";
import { usePerformanceSnapshot } from "../../performance/performanceSnapshotStore";
import type { PerformanceDiagnosticsState } from "../../performance/performanceTypes";
import type { SceneAnchorState } from "../../sceneAnchor/sceneAnchorTypes";
import { readSceneAssetMode, selectSceneAssetUrl } from "../../services/sceneAssetSelection";
import type { SplatEffectsState } from "../../splatEffects/splatEffectTypes";
import type { SceneDefinition } from "../../types/scene";
import { AppStatusSurface } from "../AppStatusSurface";
import { InputDebugMonitor } from "../InputDebugMonitor";
import { readFeatureCategoryTitle } from "../productTerminology";
import type { XRMenuState } from "../xr/useXRMenu";
import { AudioReactivityPanel } from "./AudioReactivityPanel";
import { CameraPathPanel } from "./CameraPathPanel";
import { CinematicTimelineEditor } from "./CinematicTimelineEditor";
import { CompositionOverlay } from "./CompositionOverlay";
import { DisplacementRevealsPanel } from "./DisplacementRevealsPanel";
import { MorphEffectsPanel } from "./MorphEffectsPanel";
import { SceneAnchorPanel } from "./SceneAnchorPanel";
import { SelectorStepperButtons } from "./SelectorStepperButtons";
import { SplatEffectsPanel } from "./SplatEffectsPanel";
import { WebcamHandFieldPanel } from "./WebcamHandFieldPanel";

export interface DesktopHudProps {
  readonly audioReactivity: AudioReactivityState;
  readonly cameraPathRecorder: CameraPathRecorderState;
  readonly catalogError: string | null;
  readonly currentScene: SceneDefinition | null;
  readonly demoFocusPanel: DemoFocusPanel | null;
  readonly demoFocusSignal: number;
  readonly environment: AppEnvironment;
  readonly isCatalogLoading: boolean;
  readonly inputRouter: InputRouter;
  readonly isOpen: boolean;
  readonly menu: XRMenuState;
  readonly morphEffects: MorphEffectsState;
  readonly nextScene: SceneDefinition | null;
  readonly onImportScene: () => void;
  readonly onOpenChange: (open: boolean) => void;
  readonly performance: PerformanceDiagnosticsState;
  readonly previousScene: SceneDefinition | null;
  readonly sceneAnchor: SceneAnchorState;
  readonly scenes: readonly SceneDefinition[];
  readonly splatEffects: SplatEffectsState;
  readonly webcamHandField: WebcamHandFieldState;
}

export function DesktopHud({
  audioReactivity,
  cameraPathRecorder,
  catalogError,
  currentScene,
  demoFocusPanel,
  demoFocusSignal,
  environment,
  isCatalogLoading,
  inputRouter,
  isOpen,
  menu,
  morphEffects,
  nextScene,
  onImportScene,
  onOpenChange,
  performance,
  previousScene,
  sceneAnchor,
  scenes,
  splatEffects,
  webcamHandField,
}: DesktopHudProps) {
  const [audioOpen, setAudioOpen] = useState(false);
  const [displacementOpen, setDisplacementOpen] = useState(false);
  const [displacementRevealOpen, setDisplacementRevealOpen] = useState(false);
  const [experimentalMorphOpen, setExperimentalMorphOpen] = useState(false);
  const [radialMorphOpen, setRadialMorphOpen] = useState(false);
  const [focusedPanel, setFocusedPanel] = useState<DemoFocusPanel | null>(null);
  const hudRef = useRef<HTMLElement | null>(null);
  const topbarRef = useRef<HTMLElement | null>(null);
  const displacementActive =
    splatEffects.settings.mode !== "off" && splatEffects.settings.mode !== "displacementReveal";
  const displacementRevealActive = splatEffects.settings.mode === "displacementReveal";
  const webcamActive = webcamHandField.settings.enabled;
  const audioActive = audioReactivity.settings.enabled;
  const experimentalMorphActive =
    morphEffects.settings.enabled && morphEffects.settings.maskMode !== "radial";
  const radialMorphActive =
    morphEffects.settings.enabled && morphEffects.settings.maskMode === "radial";
  useEffect(() => {
    if (demoFocusSignal <= 0 || !demoFocusPanel || !isOpen) {
      return;
    }
    setFocusedPanel(demoFocusPanel);
    setAudioOpen(demoFocusPanel === "audio");
    setDisplacementOpen(demoFocusPanel === "displacement");
    setDisplacementRevealOpen(demoFocusPanel === "displacementReveal");
    setExperimentalMorphOpen(demoFocusPanel === "experimentalMorph");
    setRadialMorphOpen(demoFocusPanel === "morph");
    requestAnimationFrame(() => hudRef.current?.scrollTo({ behavior: "smooth", top: 0 }));
  }, [demoFocusPanel, demoFocusSignal, isOpen]);

  const scrollOpenedSection = (section: HTMLDetailsElement) => {
    if (!section.open || focusedPanel) {
      return;
    }
    requestAnimationFrame(() => {
      const hud = hudRef.current;
      if (!hud) return;
      const topbarHeight = topbarRef.current?.offsetHeight ?? 0;
      hud.scrollTo({
        behavior: "smooth",
        top: Math.max(0, section.offsetTop - topbarHeight - 12),
      });
    });
  };
  const showPanel = (panel: DemoFocusPanel) => !focusedPanel || focusedPanel === panel;

  return (
    <>
      <DesktopFpsOverlay diagnostics={performance} />
      <CompositionOverlay
        cinematicMode={cameraPathRecorder.isCinematicMode}
        output={cameraPathRecorder.outputSettings}
      />
      {cameraPathRecorder.isCinematicMode ? (
        <CinematicTimelineEditor cameraPathRecorder={cameraPathRecorder} />
      ) : null}
      <aside
        className={`desktop-hud desktop-hud--${isOpen ? "expanded" : "collapsed"} ${
          cameraPathRecorder.isCinematicMode ? "desktop-hud--cinematic-hidden" : ""
        } ${focusedPanel ? "desktop-hud--focused" : ""}`}
        aria-label="Morph Lab controls"
        ref={hudRef}
      >
        {isOpen ? (
          <header className="desktop-hud__topbar" ref={topbarRef}>
            <div className="desktop-hud__title">
              <span className="desktop-hud__eyebrow">Control Studio</span>
              <h1>
                {focusedPanel ? readFocusPanelTitle(focusedPanel) : environment.appName}
                {!focusedPanel ? <small>{`v${environment.appVersion}`}</small> : null}
              </h1>
              {focusedPanel ? (
                <span className="desktop-hud__focus-context">
                  {currentScene?.label ?? "No reality loaded"}
                </span>
              ) : (
                <AppStatusSurface
                  audioReactivity={audioReactivity}
                  cameraPathRecorder={cameraPathRecorder}
                  catalogError={catalogError}
                  currentScene={currentScene}
                  isCatalogLoading={isCatalogLoading}
                  menu={menu}
                  morphEffects={morphEffects}
                  splatEffects={splatEffects}
                />
              )}
            </div>
            <div className="desktop-hud__topbar-actions">
              {focusedPanel ? (
                <button
                  className="desktop-hud__all-controls-button"
                  onClick={() => {
                    setFocusedPanel(null);
                    requestAnimationFrame(() =>
                      hudRef.current?.scrollTo({ behavior: "smooth", top: 0 }),
                    );
                  }}
                  type="button"
                >
                  All controls
                </button>
              ) : null}
              <button
                aria-expanded={isOpen}
                aria-label="Close Control Studio"
                className="desktop-hud__collapse-button"
                onClick={() => onOpenChange(false)}
                title="Close Control Studio"
                type="button"
              >
                ×
              </button>
            </div>
          </header>
        ) : (
          <button
            aria-expanded={false}
            aria-label="Open Control Studio"
            className="desktop-hud__launcher"
            onClick={() => {
              setFocusedPanel(null);
              onOpenChange(true);
            }}
            type="button"
          >
            <span aria-hidden="true" className="desktop-hud__launcher-mark">
              🛠️
            </span>
            <span className="desktop-hud__launcher-copy">
              <strong>Create</strong>
            </span>
            <span aria-hidden="true" className="desktop-hud__launcher-arrow">
              →
            </span>
          </button>
        )}

        {isOpen ? (
          <>
            {!focusedPanel ? (
              <dl className="desktop-hud__facts">
                <Fact label="Current Reality Loaded" value={currentScene?.label ?? "None"} />
                <Fact label="Previous Reality" value={previousScene?.label ?? "None"} />
                <Fact label="Next Reality" value={nextScene?.label ?? "None"} />
                <Fact label="File Size" value={formatBytes(menu.diagnostics.fileSizeBytes)} />
                <Fact label="Splat Count" value={formatCount(menu.diagnostics.splatCount)} />
              </dl>
            ) : null}

            {!focusedPanel ? (
              <details
                className="desktop-hud__details"
                onToggle={(event) => scrollOpenedSection(event.currentTarget)}
              >
                <summary className="desktop-hud__details-summary">
                  <span className="desktop-hud__summary-label">Reality Selector</span>
                </summary>
                <div className="desktop-hud__details-body">
                  <label className="desktop-hud__select-label" htmlFor="scene-select">
                    Reality Selector
                  </label>
                  <select
                    className="desktop-hud__select"
                    id="scene-select"
                    onChange={(event) => menu.selectScene(event.currentTarget.value)}
                    value={menu.selectedSceneId ?? ""}
                  >
                    {scenes.map((scene) => (
                      <option key={scene.id} value={scene.id}>
                        {scene.label}
                      </option>
                    ))}
                  </select>
                  <SelectorStepperButtons
                    ariaLabel="Cycle realities"
                    onChange={menu.selectScene}
                    options={scenes.map((scene) => ({ value: scene.id }))}
                    value={menu.selectedSceneId ?? ""}
                  />

                  <div className="desktop-hud__actions">
                    <button type="button" onClick={menu.loadPreviousScene}>
                      ←
                    </button>
                    <button type="button" onClick={menu.loadSelectedScene}>
                      Initialize Selected
                    </button>
                    <button type="button" onClick={menu.loadNextScene}>
                      →
                    </button>
                  </div>

                  <button className="desktop-hud__xr-button" type="button" onClick={onImportScene}>
                    Import Scene
                  </button>
                </div>
              </details>
            ) : null}

            {showPanel("experimentalMorph") ? (
              <details
                className="desktop-hud__details"
                onToggle={(event) => {
                  setExperimentalMorphOpen(event.currentTarget.open);
                  scrollOpenedSection(event.currentTarget);
                }}
                open={focusedPanel === "experimentalMorph" || experimentalMorphOpen}
              >
                <summary className="desktop-hud__details-summary">
                  <EffectSummaryLabel active={experimentalMorphActive}>
                    {readFeatureCategoryTitle("fractalReveals")}
                  </EffectSummaryLabel>
                </summary>
                <MorphEffectsPanel
                  currentScene={currentScene}
                  mode="fractalReveal"
                  morphEffects={morphEffects}
                  onImportScene={onImportScene}
                  scenes={scenes}
                />
              </details>
            ) : null}

            {showPanel("displacementReveal") ? (
              <details
                className="desktop-hud__details"
                onToggle={(event) => {
                  setDisplacementRevealOpen(event.currentTarget.open);
                  scrollOpenedSection(event.currentTarget);
                }}
                open={focusedPanel === "displacementReveal" || displacementRevealOpen}
              >
                <summary className="desktop-hud__details-summary">
                  <EffectSummaryLabel active={displacementRevealActive}>
                    {readFeatureCategoryTitle("displacementReveals")}
                  </EffectSummaryLabel>
                </summary>
                <DisplacementRevealsPanel splatEffects={splatEffects} />
              </details>
            ) : null}

            {showPanel("morph") ? (
              <details
                className="desktop-hud__details"
                onToggle={(event) => {
                  setRadialMorphOpen(event.currentTarget.open);
                  scrollOpenedSection(event.currentTarget);
                }}
                open={focusedPanel === "morph" || radialMorphOpen}
              >
                <summary className="desktop-hud__details-summary">
                  <EffectSummaryLabel active={radialMorphActive}>
                    {readFeatureCategoryTitle("morphEffects")}
                  </EffectSummaryLabel>
                </summary>
                <MorphEffectsPanel
                  currentScene={currentScene}
                  mode={focusedPanel === "morph" ? "fractalMorph" : "standard"}
                  morphEffects={morphEffects}
                  onImportScene={onImportScene}
                  scenes={scenes}
                />
              </details>
            ) : null}

            {showPanel("displacement") ? (
              <details
                className="desktop-hud__details"
                onToggle={(event) => {
                  setDisplacementOpen(event.currentTarget.open);
                  scrollOpenedSection(event.currentTarget);
                }}
                open={focusedPanel === "displacement" || displacementOpen}
              >
                <summary className="desktop-hud__details-summary">
                  <EffectSummaryLabel active={displacementActive}>
                    Displacement Effects
                  </EffectSummaryLabel>
                </summary>
                <SplatEffectsPanel splatEffects={splatEffects} />
              </details>
            ) : null}

            {showPanel("audio") ? (
              <details
                className="desktop-hud__details"
                onToggle={(event) => {
                  setAudioOpen(event.currentTarget.open);
                  scrollOpenedSection(event.currentTarget);
                }}
                open={focusedPanel === "audio" || audioOpen}
              >
                <summary className="desktop-hud__details-summary">
                  <EffectSummaryLabel active={audioActive}>Audio Reactivity</EffectSummaryLabel>
                </summary>
                <AudioReactivityPanel audio={audioReactivity} />
              </details>
            ) : null}

            {!focusedPanel ? (
              <>
                <SceneAnchorPanel
                  currentScene={currentScene}
                  onOpen={scrollOpenedSection}
                  sceneAnchor={sceneAnchor}
                  scenes={scenes}
                />

                <details
                  className="desktop-hud__details"
                  onToggle={(event) => scrollOpenedSection(event.currentTarget)}
                >
                  <summary className="desktop-hud__details-summary">
                    <span className="desktop-hud__summary-label">Cinematic Camera</span>
                  </summary>
                  <CameraPathPanel cameraPathRecorder={cameraPathRecorder} />
                </details>

                <details
                  className="desktop-hud__details"
                  onToggle={(event) => scrollOpenedSection(event.currentTarget)}
                >
                  <summary className="desktop-hud__details-summary">
                    <EffectSummaryLabel active={webcamActive}>
                      Experimental Webcam
                    </EffectSummaryLabel>
                  </summary>
                  <WebcamHandFieldPanel webcamHandField={webcamHandField} />
                </details>

                <details
                  className="desktop-hud__details"
                  onToggle={(event) => scrollOpenedSection(event.currentTarget)}
                >
                  <summary className="desktop-hud__details-summary">
                    <span className="desktop-hud__summary-label">Rendering &amp; Perf</span>
                    <button
                      aria-pressed={performance.settings.showFpsOverlay}
                      className="desktop-hud__summary-button"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        performance.setShowFpsOverlay(!performance.settings.showFpsOverlay);
                      }}
                      type="button"
                    >
                      FPS {performance.settings.showFpsOverlay ? "On" : "Off"}
                    </button>
                  </summary>
                  <PerformanceDiagnosticsPanel
                    currentScene={currentScene}
                    diagnostics={performance}
                    inputRouter={inputRouter}
                  />
                </details>
              </>
            ) : null}
          </>
        ) : null}
      </aside>
    </>
  );
}

function EffectSummaryLabel({
  active,
  children,
}: {
  readonly active: boolean;
  readonly children: ReactNode;
}) {
  return (
    <span
      className={`desktop-hud__summary-label desktop-hud__summary-label--${
        active ? "active" : "idle"
      }`}
    >
      {children}
    </span>
  );
}

function readFocusPanelTitle(panel: DemoFocusPanel): string {
  if (panel === "audio") return "Audio Reactivity";
  if (panel === "experimentalMorph") return readFeatureCategoryTitle("fractalReveals");
  if (panel === "displacementReveal") {
    return readFeatureCategoryTitle("displacementReveals");
  }
  if (panel === "morph") return readFeatureCategoryTitle("morphEffects");
  return "Displacement Effects";
}

interface FactProps {
  readonly label: string;
  readonly value: string;
}

function Fact({ label, value }: FactProps) {
  return (
    <div className="desktop-hud__fact">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function formatBytes(value: number | null): string {
  if (value === null) {
    return "unknown";
  }
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function formatCount(value: number | null): string {
  return value === null ? "unknown" : value.toLocaleString();
}

function DesktopFpsOverlay({ diagnostics }: { readonly diagnostics: PerformanceDiagnosticsState }) {
  const snapshot = usePerformanceSnapshot(diagnostics.snapshotStore);
  if (!diagnostics.settings.showFpsOverlay || snapshot.xrActive) {
    return null;
  }

  const fps = Math.round(snapshot.fps);
  const fpsIsHealthy = fps >= QUEST_TARGET_FPS;

  return (
    <div
      className={`desktop-fps-overlay desktop-fps-overlay--${fpsIsHealthy ? "good" : "bad"}`}
      aria-live="polite"
    >
      {fps}
    </div>
  );
}

function PerformanceDiagnosticsPanel({
  currentScene,
  diagnostics,
  inputRouter,
}: {
  readonly currentScene: SceneDefinition | null;
  readonly diagnostics: PerformanceDiagnosticsState;
  readonly inputRouter: InputRouter;
}) {
  const snapshot = usePerformanceSnapshot(diagnostics.snapshotStore);
  const [inputDebugOpen, setInputDebugOpen] = useState(false);
  const settings = diagnostics.settings;
  const fpsIsHealthy = snapshot.fps >= QUEST_TARGET_FPS;
  const lodIsActive = Boolean(
    settings.lodEnabled && currentScene?.lod && !settings.forceLowResolution,
  );
  const foveationIsActive = snapshot.xrFoveationActive;
  const activeAssetName = currentScene
    ? readFileName(selectSceneAssetUrl(currentScene, settings))
    : "None";

  return (
    <div className="perf-panel">
      <dl className="perf-panel__grid">
        <Metric label="Loaded Asset" value={activeAssetName} />
        <Metric
          accent={fpsIsHealthy ? "good" : "bad"}
          label="Live FPS"
          value={Math.round(snapshot.fps).toString()}
        />
        <Metric label="30s Avg FPS" value={snapshot.fps30sAverage.toFixed(1)} />
        <Metric label="Frame Time" value={`${snapshot.frameTimeMs.toFixed(1)} ms`} />
        <Metric label="Controls Update" value={`${snapshot.controlsUpdateMs.toFixed(2)} ms`} />
        <Metric label="Render" value={`${snapshot.renderBoundaryMs.toFixed(1)} ms approx`} />
        <Metric label="Draw Calls" value={formatCount(snapshot.drawCalls)} />
        <Metric label="GPU Primitives" value={formatCount(snapshot.gpuPrimitives)} />
        <Metric label="Points" value={formatCount(snapshot.points)} />
        <Metric label="Textures" value={formatCount(snapshot.textures)} />
        <Metric label="Geometries" value={formatCount(snapshot.geometries)} />
        <Metric label="Pixel Ratio" value={snapshot.pixelRatio.toFixed(2)} />
        <Metric
          label="Asset Mode"
          value={currentScene ? readSceneAssetMode(currentScene, settings) : "None"}
        />
        <Metric label="Force HR" value={settings.forceHighResolution ? "On" : "Off"} />
        <Metric label="Force LR" value={settings.forceLowResolution ? "On" : "Off"} />
        <Metric label="LoD Requested" value={settings.lodEnabled ? "On" : "Off"} />
        <Metric
          accent={lodIsActive ? "good" : "bad"}
          label="LoD Active"
          value={lodIsActive ? "Yes" : "No"}
        />
        <Metric
          label="Canvas Resolution"
          value={`${snapshot.canvasWidth} x ${snapshot.canvasHeight}`}
        />
        <Metric label="Scene Nodes" value={formatCount(snapshot.sceneNodes)} />
        <Metric label="Asset Nodes" value={formatCount(snapshot.assetNodes)} />
        <Metric label="Mounted Splat Assets" value={formatCount(snapshot.mountedSplatAssets)} />
        <Metric label="XR Active" value={snapshot.xrActive ? "Yes" : "No"} />
        <Metric label="XR Buffer Scale" value={formatOptionalNumber(snapshot.xrBufferScale)} />
        <Metric
          accent={foveationIsActive === null ? undefined : foveationIsActive ? "good" : "bad"}
          label="XR Foveation Active"
          value={foveationIsActive === null ? "unknown" : foveationIsActive ? "Yes" : "No"}
        />
        <Metric label="XR Foveation" value={formatOptionalNumber(snapshot.xrFoveation)} />
        <Metric label="JS Heap" value={formatBytes(snapshot.jsHeapBytes)} />
        <Metric label="Last Scene Load" value={formatOptionalMs(snapshot.lastSceneLoadMs)} />
      </dl>

      <div className="perf-panel__settings" aria-label="Performance settings">
        <ControlRow label={`Renderer Pixel Ratio ${settings.rendererPixelRatio.toFixed(2)}`}>
          <input
            max="2"
            min="0.5"
            onChange={(event) =>
              diagnostics.setRendererPixelRatio(event.currentTarget.valueAsNumber)
            }
            step="0.05"
            type="range"
            value={settings.rendererPixelRatio}
          />
        </ControlRow>
        <label className="perf-panel__toggle">
          <input
            checked={settings.forceHighResolution}
            onChange={(event) => diagnostics.setForceHighResolution(event.currentTarget.checked)}
            type="checkbox"
          />
          {settings.forceHighResolution ? "Force HR Enabled" : "Force HR Disabled"}
        </label>
        <label className="perf-panel__toggle">
          <input
            checked={settings.forceLowResolution}
            onChange={(event) => diagnostics.setForceLowResolution(event.currentTarget.checked)}
            type="checkbox"
          />
          {settings.forceLowResolution ? "Force LR Enabled" : "Force LR Disabled"}
        </label>
        <label className="perf-panel__toggle">
          <input
            checked={settings.xrFoveationEnabled}
            onChange={(event) => diagnostics.setXrFoveationEnabled(event.currentTarget.checked)}
            type="checkbox"
          />
          {settings.xrFoveationEnabled ? "XR Foveation Enabled" : "XR Foveation Disabled"}
        </label>
        <details className="perf-panel__subdetails">
          <summary>{`LoD Settings (${settings.lodEnabled ? "requested" : "off"})`}</summary>
          <div className="perf-panel__subsettings">
            <label className="perf-panel__toggle">
              <input
                checked={settings.lodEnabled}
                onChange={(event) => diagnostics.setLodEnabled(event.currentTarget.checked)}
                type="checkbox"
              />
              {settings.lodEnabled ? "LoD Requested" : "LoD Not Requested"}
            </label>
            <p className="perf-panel__note">
              LoD is requested by default for RAD scenes. The threshold controls are kept for future
              tuning; Spark currently receives LoD as a scene-level on/off flag.
            </p>
            <ControlRow label={`LoD Trigger Above ${formatCount(settings.lodTriggerAbove)}`}>
              <input
                max="5000000"
                min="10000"
                onChange={(event) =>
                  diagnostics.setLodTriggerAbove(event.currentTarget.valueAsNumber)
                }
                step="10000"
                type="range"
                value={settings.lodTriggerAbove}
              />
            </ControlRow>
            <ControlRow label={`LoD Base ${settings.lodBase.toFixed(2)}`}>
              <input
                max="4"
                min="0.1"
                onChange={(event) => diagnostics.setLodBase(event.currentTarget.valueAsNumber)}
                step="0.05"
                type="range"
                value={settings.lodBase}
              />
            </ControlRow>
            <ControlRow label={`LoD Detail Scale ${settings.lodDetailScale.toFixed(2)}`}>
              <input
                max="4"
                min="0.1"
                onChange={(event) =>
                  diagnostics.setLodDetailScale(event.currentTarget.valueAsNumber)
                }
                step="0.05"
                type="range"
                value={settings.lodDetailScale}
              />
            </ControlRow>
          </div>
        </details>
        <details
          className="perf-panel__subdetails"
          onToggle={(event) => setInputDebugOpen(event.currentTarget.open)}
        >
          <summary>Debug Input Monitor</summary>
          {inputDebugOpen ? <InputDebugMonitor inputRouter={inputRouter} /> : null}
        </details>
      </div>
    </div>
  );
}

function Metric({
  accent,
  label,
  value,
}: {
  readonly accent?: "bad" | "good" | undefined;
  readonly label: string;
  readonly value: string;
}) {
  return (
    <div className="perf-panel__metric">
      <dt>{label}</dt>
      <dd
        className={accent ? `perf-panel__value perf-panel__value--${accent}` : "perf-panel__value"}
      >
        {value}
      </dd>
    </div>
  );
}

function ControlRow({
  children,
  label,
}: {
  readonly children: ReactElement<InputHTMLAttributes<HTMLInputElement>>;
  readonly label: string;
}) {
  const generatedId = useId();
  const controlId = children.props.id ?? generatedId;
  return (
    <div className="perf-panel__control">
      <label htmlFor={controlId}>{label}</label>
      {cloneElement(children, { id: controlId })}
    </div>
  );
}

function formatOptionalMs(value: number | null): string {
  return value === null ? "unknown" : `${value.toFixed(0)} ms`;
}

function formatOptionalNumber(value: number | null): string {
  return value === null ? "unknown" : value.toFixed(2);
}

function readFileName(sourceUrl: string): string {
  return sourceUrl.split("/").pop() ?? sourceUrl;
}
