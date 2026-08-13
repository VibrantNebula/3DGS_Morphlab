import { useEffect, useRef, useState } from "react";
import { readAudioSignalLabel, readAudioSignalWarning } from "../audio/audioCaptureUi";
import {
  AUDIO_REACTIVE_EFFECT_OPTIONS,
  readAudioReactiveEffectLabel,
} from "../audio/audioReactiveCopy";
import type { AudioReactivityState } from "../audio/audioReactiveTypes";
import {
  LOCAL_EFFECT_RADIUS_MAX_METERS,
  LOCAL_EFFECT_RADIUS_MIN_METERS,
} from "../config/effectScale";
import type { MorphEffectSettings, MorphEffectsState } from "../morphEffects/morphEffectTypes";
import { restartFractalReveal } from "../morphEffects/restartFractalReveal";
import { useMorphEffectSettings } from "../morphEffects/useMorphEffects";
import type { SplatEffectsState } from "../splatEffects/splatEffectTypes";
import { useSplatEffectSettings } from "../splatEffects/useSplatEffects";
import type { SceneDefinition } from "../types/scene";
import { DemoPresetButton } from "./DemoPresetButton";
import {
  ALL_DEMO_MORPH_EFFECTS,
  CURATED_DEMO_DISPLACEMENT_EFFECTS,
  CURATED_DISPLACEMENT_REVEAL_PATTERNS,
  DEMO_DISPLACEMENT_EFFECTS,
  DEMO_MORPH_EFFECTS,
  DISPLACEMENT_REVEAL_PATTERNS,
  cycleDeckValue,
  readDemoEffectCategory,
  readDemoEffectLabel,
  readDisplacementRevealPatternLabel,
  readMorphDemoEffectLabel,
} from "./demoEffectDecks";
import type { DemoPreset } from "./demoPresets";

const DEMO_TOOLTIP_DELAY_MS = 2_000;

export function DemoPresetPanel({
  activePresetId,
  audioReactivity,
  busy,
  currentSceneId,
  morphEffects,
  onOpenChange,
  onApplyPreset,
  onLaunchCinematicEditor,
  onOpenStudio,
  onSelectScene,
  open,
  presets,
  scenes,
  splatEffects,
}: {
  readonly activePresetId: string | null;
  readonly audioReactivity: AudioReactivityState;
  readonly busy: boolean;
  readonly currentSceneId: string | null;
  readonly morphEffects: MorphEffectsState;
  readonly onOpenChange: (open: boolean) => void;
  readonly onApplyPreset: (preset: DemoPreset) => void;
  readonly onLaunchCinematicEditor: () => void;
  readonly onOpenStudio: (preset: DemoPreset) => void;
  readonly onSelectScene: (preset: DemoPreset, sceneId: string) => void;
  readonly open: boolean;
  readonly presets: readonly DemoPreset[];
  readonly scenes: readonly SceneDefinition[];
  readonly splatEffects: SplatEffectsState;
}) {
  return (
    <aside className={`demo-presets demo-presets--${open ? "open" : "closed"}`}>
      {!open ? (
        <button
          aria-expanded={false}
          aria-label="Open Demo Gallery"
          className="demo-presets__toggle"
          onClick={() => onOpenChange(true)}
          type="button"
        >
          <span aria-hidden="true" className="demo-presets__toggle-mark">
            ▶
          </span>
          <span>
            <strong>Demo Gallery</strong>
          </span>
        </button>
      ) : (
        <div aria-busy={busy} className="demo-presets__panel">
          <div className="demo-presets__header">
            <h2>Demo Gallery</h2>
            <button
              aria-label="Close demos"
              className="demo-presets__close"
              onClick={() => onOpenChange(false)}
              type="button"
            >
              ×
            </button>
          </div>
          <DemoModeBrowser
            activePresetId={activePresetId}
            audioReactivity={audioReactivity}
            busy={busy}
            currentSceneId={currentSceneId}
            morphEffects={morphEffects}
            onApplyPreset={onApplyPreset}
            onLaunchCinematicEditor={onLaunchCinematicEditor}
            onOpenDetails={onOpenStudio}
            onSelectScene={onSelectScene}
            presets={presets}
            scenes={scenes}
            splatEffects={splatEffects}
          />
        </div>
      )}
    </aside>
  );
}

export function DemoModeBrowser({
  activePresetId,
  audioReactivity,
  busy,
  currentSceneId,
  morphEffects,
  onApplyPreset,
  onLaunchCinematicEditor,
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
  readonly onLaunchCinematicEditor?: (() => void) | undefined;
  readonly onOpenDetails?: ((preset: DemoPreset) => void) | undefined;
  readonly onSelectScene: (preset: DemoPreset, sceneId: string) => void;
  readonly presets: readonly DemoPreset[];
  readonly scenes: readonly SceneDefinition[];
  readonly splatEffects: SplatEffectsState;
}) {
  const activePreset = presets.find((preset) => preset.id === activePresetId) ?? null;
  const morphSettings = useMorphEffectSettings(morphEffects);
  const selectableScenes =
    activePreset?.morph && activePreset.mode !== "morphReveal"
      ? scenes.filter((scene) => scene.id !== currentSceneId)
      : scenes;
  const selectedSceneId = activePreset?.morph ? morphSettings.targetSceneId : currentSceneId;
  const activeExperienceRef = useRef<HTMLDivElement | null>(null);
  const [activeTooltipId, setActiveTooltipId] = useState<string | null>(null);
  const tooltipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const changeActiveTooltip = (presetId: string | null) => {
    if (tooltipTimerRef.current !== null) {
      clearTimeout(tooltipTimerRef.current);
      tooltipTimerRef.current = null;
    }
    setActiveTooltipId(null);
    if (presetId !== null) {
      tooltipTimerRef.current = setTimeout(() => {
        tooltipTimerRef.current = null;
        setActiveTooltipId(presetId);
      }, DEMO_TOOLTIP_DELAY_MS);
    }
  };
  useEffect(() => {
    if (!activePresetId) {
      return;
    }
    const frame = requestAnimationFrame(() => {
      activeExperienceRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
  }, [activePresetId]);
  useEffect(
    () => () => {
      if (tooltipTimerRef.current !== null) {
        clearTimeout(tooltipTimerRef.current);
      }
    },
    [],
  );
  return (
    <div aria-busy={busy} className="demo-presets__browser">
      <div className="demo-presets__actions">
        {presets.map((preset) => (
          <DemoPresetButton
            active={preset.id === activePresetId}
            key={preset.id}
            onApply={onApplyPreset}
            onTooltipChange={changeActiveTooltip}
            preset={preset}
            tooltipOpen={activeTooltipId === preset.id}
          />
        ))}
      </div>
      {activePreset ? (
        <div className="demo-presets__active-experience" ref={activeExperienceRef}>
          <div className="demo-presets__active-heading">
            <span>Now exploring</span>
            <strong>{activePreset.label}</strong>
          </div>
          <p className="demo-presets__description">{activePreset.description}</p>
          <DemoSceneSelector
            onSelect={(sceneId) => onSelectScene(activePreset, sceneId)}
            scenes={selectableScenes}
            value={selectedSceneId}
          />
          <DemoQuickControls
            activePreset={activePreset}
            audioReactivity={audioReactivity}
            key={activePreset.id}
            morphEffects={morphEffects}
            onOpenDetails={onOpenDetails ? () => onOpenDetails(activePreset) : undefined}
            onReplay={() => onApplyPreset(activePreset)}
            splatEffects={splatEffects}
          />
        </div>
      ) : (
        <button
          className="demo-presets__start"
          disabled={busy || !onLaunchCinematicEditor}
          onClick={onLaunchCinematicEditor}
          type="button"
        >
          <span aria-hidden="true">▶</span>
          Launch Cinematic Editor
        </button>
      )}
    </div>
  );
}

function DemoSceneSelector({
  onSelect,
  scenes,
  value,
}: {
  readonly onSelect: (sceneId: string) => void;
  readonly scenes: readonly SceneDefinition[];
  readonly value: string | null;
}) {
  if (scenes.length === 0) return null;
  const selected = scenes.some((scene) => scene.id === value) ? value : (scenes[0]?.id ?? null);
  if (!selected) return null;
  const sceneIds = scenes.map((scene) => scene.id);
  return (
    <div className="demo-presets__scene-selector">
      <button
        aria-label="Previous demo reality"
        onClick={() => onSelect(cycleDeckValue(sceneIds, selected, -1))}
        type="button"
      >
        ←
      </button>
      <label>
        <span>Reality</span>
        <select
          aria-label="Demo reality"
          onChange={(event) => onSelect(event.currentTarget.value)}
          value={selected}
        >
          {scenes.map((scene) => (
            <option key={scene.id} value={scene.id}>
              {scene.label}
            </option>
          ))}
        </select>
      </label>
      <button
        aria-label="Next demo reality"
        onClick={() => onSelect(cycleDeckValue(sceneIds, selected, 1))}
        type="button"
      >
        →
      </button>
    </div>
  );
}

export function DemoQuickControls({
  activePreset,
  audioReactivity,
  morphEffects,
  onOpenDetails,
  onReplay,
  splatEffects,
}: {
  readonly activePreset: DemoPreset;
  readonly audioReactivity: AudioReactivityState;
  readonly morphEffects: MorphEffectsState;
  readonly onOpenDetails?: (() => void) | undefined;
  readonly onReplay: () => void;
  readonly splatEffects: SplatEffectsState;
}) {
  if (activePreset.focusPanel === "audio") {
    return (
      <AudioDemoControls
        audioReactivity={audioReactivity}
        onOpenDetails={onOpenDetails}
        onRetry={onReplay}
      />
    );
  }
  if (activePreset.focusPanel === "displacement") {
    return (
      <DisplacementDemoControls
        onOpenDetails={onOpenDetails}
        onReplay={onReplay}
        splatEffects={splatEffects}
      />
    );
  }
  if (activePreset.focusPanel === "displacementReveal") {
    return (
      <DisplacementRevealDemoControls
        onOpenDetails={onOpenDetails}
        onReplay={onReplay}
        splatEffects={splatEffects}
      />
    );
  }

  return (
    <MorphDemoControls
      activePreset={activePreset}
      morphEffects={morphEffects}
      onOpenDetails={onOpenDetails}
      onReplay={onReplay}
    />
  );
}

function AudioDemoControls({
  audioReactivity,
  onOpenDetails,
  onRetry,
}: {
  readonly audioReactivity: AudioReactivityState;
  readonly onOpenDetails?: (() => void) | undefined;
  readonly onRetry: () => void;
}) {
  const settings = audioReactivity.settings;
  const signalWarning = readAudioSignalWarning(
    audioReactivity.captureSource,
    audioReactivity.signalStatus,
  );
  const captureLabel =
    audioReactivity.status === "active"
      ? readAudioSignalLabel(audioReactivity.signalStatus)
      : audioReactivity.status === "requesting"
        ? "Waiting for audio access"
        : audioReactivity.errorMessage && audioReactivity.lastRequestedSource === "system"
          ? "System audio unavailable"
          : "Choose an audio source";
  const effectModes = AUDIO_REACTIVE_EFFECT_OPTIONS.map((option) => option.value);
  const cycleEffect = (direction: -1 | 1) => {
    audioReactivity.setSetting(
      "effectMode",
      cycleDeckValue(effectModes, settings.effectMode, direction),
    );
  };
  return (
    <section className="demo-presets__quick" aria-label="Audio Reactivity quick controls">
      <div className="demo-presets__navigator">
        <div className="demo-presets__effect-heading">
          <div>
            <span className="demo-presets__eyebrow">Live Audio</span>
            <strong>{formatAudioEffectLabel(settings.effectMode)}</strong>
          </div>
          <span className="demo-presets__position">{captureLabel}</span>
        </div>
        <div className="demo-presets__effect-navigation">
          <button onClick={() => void audioReactivity.startMicrophone()} type="button">
            <span>Input</span>
            <strong>Microphone</strong>
          </button>
          <button onClick={() => void audioReactivity.startSystemAudio()} type="button">
            <span>Input</span>
            <strong>System audio</strong>
          </button>
        </div>
        <div className="demo-presets__effect-navigation">
          <button aria-label="Previous audio effect" onClick={() => cycleEffect(-1)} type="button">
            <span>Effect</span>
            <strong>← Previous</strong>
          </button>
          <button aria-label="Next audio effect" onClick={() => cycleEffect(1)} type="button">
            <span>Effect</span>
            <strong>Next →</strong>
          </button>
        </div>
      </div>
      <DemoSlider
        label={`Sensitivity ${settings.inputGain.toFixed(2)}x`}
        max={4}
        min={0.1}
        onChange={(value) => audioReactivity.setSetting("inputGain", value)}
        step={0.05}
        value={settings.inputGain}
      />
      <DemoSlider
        label={`Beat punch ${settings.punch.toFixed(2)}x`}
        max={3}
        min={0}
        onChange={(value) => audioReactivity.setSetting("punch", value)}
        step={0.05}
        value={settings.punch}
      />
      <DemoSlider
        label={`Displace ${settings.displacementMeters.toFixed(2)}m`}
        max={8}
        min={0}
        onChange={(value) => audioReactivity.setSetting("displacementMeters", value)}
        step={0.01}
        value={settings.displacementMeters}
      />
      <DemoSlider
        label={`Radius ${settings.radiusMeters.toFixed(1)}m`}
        max={LOCAL_EFFECT_RADIUS_MAX_METERS}
        min={LOCAL_EFFECT_RADIUS_MIN_METERS}
        onChange={(value) => audioReactivity.setSetting("radiusMeters", value)}
        step={0.1}
        value={settings.radiusMeters}
      />
      {audioReactivity.errorMessage ? (
        <p className="demo-presets__audio-status">{audioReactivity.errorMessage}</p>
      ) : null}
      {signalWarning ? <p className="demo-presets__audio-status">{signalWarning}</p> : null}
      <div className="demo-presets__utility-actions">
        <button
          onClick={() =>
            audioReactivity.lastRequestedSource === "system"
              ? void audioReactivity.startSystemAudio()
              : onRetry()
          }
          type="button"
        >
          {audioReactivity.lastRequestedSource === "system"
            ? "Retry system audio"
            : "Retry microphone"}
        </button>
        <DemoDetailsButton onOpenDetails={onOpenDetails} />
      </div>
    </section>
  );
}

function formatAudioEffectLabel(mode: AudioReactivityState["settings"]["effectMode"]): string {
  return readAudioReactiveEffectLabel(mode);
}

function DisplacementRevealDemoControls({
  onOpenDetails,
  onReplay,
  splatEffects,
}: {
  readonly onOpenDetails?: (() => void) | undefined;
  readonly onReplay: () => void;
  readonly splatEffects: SplatEffectsState;
}) {
  const settings = useSplatEffectSettings(splatEffects);
  const reveal = settings.displacementReveal;
  const selectPattern = (pattern: typeof reveal.pattern) => {
    splatEffects.setDisplacementRevealValue("pattern", pattern);
    splatEffects.setMode("displacementReveal");
    splatEffects.setTimelineValue("playbackMode", "once");
    splatEffects.restart();
  };
  return (
    <section className="demo-presets__quick" aria-label="Displacement Reveal quick controls">
      <DemoEffectNavigator
        category="Displacement Reveals"
        current={reveal.pattern}
        curatedDeck={CURATED_DISPLACEMENT_REVEAL_PATTERNS}
        fullDeck={DISPLACEMENT_REVEAL_PATTERNS}
        labelFor={readDisplacementRevealPatternLabel}
        onSelect={selectPattern}
      />
      <DemoSlider
        label={`Reveal ${(settings.timeline.progress * 100).toFixed(0)}%`}
        max={1}
        min={0}
        onChange={splatEffects.seekProgress}
        step={0.01}
        value={settings.timeline.progress}
      />
      <DemoSlider
        label={`Displace ${reveal.displacementMeters.toFixed(2)}m`}
        max={4.5}
        min={0}
        onChange={(value) => splatEffects.setDisplacementRevealValue("displacementMeters", value)}
        step={0.05}
        value={reveal.displacementMeters}
      />
      <div className="demo-presets__cycler">
        <button
          onClick={settings.timeline.isPlaying ? splatEffects.pause : splatEffects.play}
          type="button"
        >
          {settings.timeline.isPlaying ? "Pause" : "Play"}
        </button>
        <button onClick={onReplay} type="button">
          Replay Demo
        </button>
      </div>
      <DemoDetailsButton onOpenDetails={onOpenDetails} />
    </section>
  );
}

function MorphDemoControls({
  activePreset,
  morphEffects,
  onOpenDetails,
  onReplay,
}: {
  readonly activePreset: DemoPreset;
  readonly morphEffects: MorphEffectsState;
  readonly onOpenDetails?: (() => void) | undefined;
  readonly onReplay: () => void;
}) {
  const settings = useMorphEffectSettings(morphEffects);
  const selectMorphEffect = (maskMode: typeof settings.maskMode) => {
    applyMorphDemoSelection({
      maskMode,
      mode: activePreset.mode,
      morphEffects,
      settings,
    });
  };

  return (
    <section className="demo-presets__quick" aria-label="Morph demo quick controls">
      <DemoEffectNavigator
        category={readDemoEffectCategory(settings.maskMode)}
        current={settings.maskMode}
        curatedDeck={DEMO_MORPH_EFFECTS}
        fullDeck={ALL_DEMO_MORPH_EFFECTS}
        labelFor={readMorphDemoEffectLabel}
        onSelect={selectMorphEffect}
      />
      <DemoSlider
        label={`Blend ${(settings.progress * 100).toFixed(0)}%`}
        max={1}
        min={0}
        onChange={morphEffects.seekProgress}
        step={0.01}
        value={settings.progress}
      />
      <DemoSlider
        label={`Motion ${settings.idleAnimationAmount.toFixed(2)}x`}
        max={3}
        min={0}
        onChange={(value) => morphEffects.setValue("idleAnimationAmount", value)}
        step={0.01}
        value={settings.idleAnimationAmount}
      />
      <div className="demo-presets__utility-actions">
        <button onClick={onReplay} type="button">
          ↻ Replay Demo
        </button>
        <DemoDetailsButton onOpenDetails={onOpenDetails} />
      </div>
    </section>
  );
}

export function applyMorphDemoCycle({
  direction,
  mode,
  morphEffects,
  settings,
}: {
  readonly direction: -1 | 1;
  readonly mode: DemoPreset["mode"];
  readonly morphEffects: MorphEffectsState;
  readonly settings: Pick<MorphEffectSettings, "idleAnimationAmount" | "maskMode" | "progress">;
}) {
  const nextMode = cycleDeckValue(DEMO_MORPH_EFFECTS, settings.maskMode, direction);
  applyMorphDemoSelection({ maskMode: nextMode, mode, morphEffects, settings });
}

export function applyMorphDemoSelection({
  maskMode,
  mode,
  morphEffects,
  settings,
}: {
  readonly maskMode: MorphEffectSettings["maskMode"];
  readonly mode: DemoPreset["mode"];
  readonly morphEffects: MorphEffectsState;
  readonly settings: Pick<MorphEffectSettings, "idleAnimationAmount" | "maskMode" | "progress">;
}) {
  if (mode === "morphReveal") {
    restartFractalReveal(morphEffects, maskMode);
    return;
  }

  morphEffects.setValue("maskMode", maskMode);
  morphEffects.setValue("enabled", true);
  morphEffects.setValue("playbackMode", "manual");
  if (settings.progress <= 0.001 || settings.progress >= 0.999) {
    morphEffects.seekProgress(0.5);
  }
  if (settings.idleAnimationAmount <= 0) {
    morphEffects.setValue("idleAnimationAmount", 1);
  }
}

function DisplacementDemoControls({
  onOpenDetails,
  onReplay,
  splatEffects,
}: {
  readonly onOpenDetails?: (() => void) | undefined;
  readonly onReplay: () => void;
  readonly splatEffects: SplatEffectsState;
}) {
  const settings = useSplatEffectSettings(splatEffects);
  const fractal = settings.fractalBreathing;
  const selectedMode =
    settings.mode === "off" ? (DEMO_DISPLACEMENT_EFFECTS[0] ?? "girihDecagon") : settings.mode;
  const selectDisplacementEffect = (mode: typeof selectedMode) => splatEffects.setMode(mode);

  return (
    <section className="demo-presets__quick" aria-label="Displacement demo quick controls">
      <DemoEffectNavigator
        category={readDemoEffectCategory(selectedMode)}
        current={selectedMode}
        curatedDeck={CURATED_DEMO_DISPLACEMENT_EFFECTS}
        fullDeck={DEMO_DISPLACEMENT_EFFECTS}
        labelFor={readDemoEffectLabel}
        onSelect={selectDisplacementEffect}
      />
      <DemoSlider
        label={`Displace ${fractal.displacementMeters.toFixed(2)}m`}
        max={4.5}
        min={0}
        onChange={(value) => splatEffects.setFractalBreathingValue("displacementMeters", value)}
        step={0.01}
        value={fractal.displacementMeters}
      />
      <DemoSlider
        label={`Radius ${fractal.radiusMeters.toFixed(0)}m`}
        max={1000}
        min={1}
        onChange={(value) => splatEffects.setFractalBreathingValue("radiusMeters", value)}
        step={1}
        value={fractal.radiusMeters}
      />
      <div className="demo-presets__utility-actions">
        <button onClick={onReplay} type="button">
          ↻ Replay Demo
        </button>
        <DemoDetailsButton onOpenDetails={onOpenDetails} />
      </div>
    </section>
  );
}

function DemoEffectNavigator<Value extends string>({
  category,
  current,
  curatedDeck,
  fullDeck,
  labelFor,
  onSelect,
}: {
  readonly category: string;
  readonly current: Value;
  readonly curatedDeck: readonly Value[];
  readonly fullDeck: readonly Value[];
  readonly labelFor: (value: Value) => string;
  readonly onSelect: (value: Value) => void;
}) {
  const [libraryView, setLibraryView] = useState<"all" | "curated">("curated");
  const activeDeck = libraryView === "curated" ? curatedDeck : fullDeck;
  const currentIndex = Math.max(0, activeDeck.indexOf(current));
  const previous = cycleDeckValue(activeDeck, current, -1);
  const next = cycleDeckValue(activeDeck, current, 1);
  const selectLibraryView = (view: "all" | "curated") => {
    setLibraryView(view);
    const nextDeck = view === "curated" ? curatedDeck : fullDeck;
    if (!nextDeck.includes(current) && nextDeck[0]) {
      onSelect(nextDeck[0]);
    }
  };
  return (
    <div className="demo-presets__navigator">
      <div className="demo-presets__library-switch" aria-label="Effect library view">
        <button
          aria-pressed={libraryView === "curated"}
          onClick={() => selectLibraryView("curated")}
          type="button"
        >
          Featured
        </button>
        <button
          aria-pressed={libraryView === "all"}
          onClick={() => selectLibraryView("all")}
          type="button"
        >
          All {fullDeck.length}
        </button>
      </div>
      <div className="demo-presets__effect-heading">
        <div>
          <span className="demo-presets__eyebrow">{category}</span>
          <strong>{labelFor(current)}</strong>
        </div>
        <span className="demo-presets__position">
          {libraryView === "curated"
            ? "Featured"
            : `All ${currentIndex + 1} / ${activeDeck.length}`}
        </span>
      </div>
      {libraryView === "all" ? (
        <label className="demo-presets__library-select">
          <span>All effects</span>
          <select
            aria-label={`All ${category} effects`}
            onChange={(event) => onSelect(event.currentTarget.value as Value)}
            value={current}
          >
            {fullDeck.map((effect) => (
              <option key={effect} value={effect}>
                {labelFor(effect)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div className="demo-presets__effect-navigation">
        <button
          aria-label={`Previous effect: ${labelFor(previous)}`}
          onClick={() => onSelect(previous)}
          type="button"
        >
          <span>← Previous</span>
          <strong>{labelFor(previous)}</strong>
        </button>
        <button
          aria-label={`Next effect: ${labelFor(next)}`}
          onClick={() => onSelect(next)}
          type="button"
        >
          <span>Next →</span>
          <strong>{labelFor(next)}</strong>
        </button>
      </div>
    </div>
  );
}

function DemoDetailsButton({
  onOpenDetails,
}: {
  readonly onOpenDetails?: (() => void) | undefined;
}) {
  return onOpenDetails ? (
    <button className="demo-presets__details-button" onClick={onOpenDetails} type="button">
      Fine tune in Control Studio →
    </button>
  ) : null;
}

function DemoSlider({
  label,
  max,
  min,
  onChange,
  step,
  value,
}: {
  readonly label: string;
  readonly max: number;
  readonly min: number;
  readonly onChange: (value: number) => void;
  readonly step: number;
  readonly value: number;
}) {
  return (
    <label className="demo-presets__slider">
      <span>{label}</span>
      <input
        max={max}
        min={min}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        step={step}
        type="range"
        value={value}
      />
    </label>
  );
}
