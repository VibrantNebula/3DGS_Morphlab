import { useCallback, useEffect, useRef, useState } from "react";
import type { AudioReactivityState } from "../audio/audioReactiveTypes";
import type { MorphEffectsState } from "../morphEffects/morphEffectTypes";
import type { PerformanceDiagnosticsState } from "../performance/performanceTypes";
import type { SceneAlignmentSettings } from "../sceneAnchor/sceneAnchorTypes";
import type { SplatEffectsState } from "../splatEffects/splatEffectTypes";
import type { SceneDefinition } from "../types/scene";
import type { XRMenuState } from "../ui/xr/useXRMenu";
import type { DemoFocusPanel, DemoPreset } from "./demoPresets";

const MORPH_PREWARM_PROGRESS = 0.002;
const MORPH_PREWARM_MS = 700;

export interface DemoPresetRunnerState {
  readonly activePresetId: string | null;
  readonly applyPreset: (preset: DemoPreset) => void;
  readonly fadeVisible: boolean;
  readonly focusPanel: DemoFocusPanel | null;
  readonly focusSignal: number;
  readonly running: boolean;
}

export function useDemoPresetRunner({
  applySceneSettings,
  audioReactivity,
  menu,
  morphEffects,
  performance,
  scenes,
  splatEffects,
}: {
  readonly applySceneSettings: (settings: Record<string, SceneAlignmentSettings>) => void;
  readonly audioReactivity: AudioReactivityState;
  readonly menu: XRMenuState;
  readonly morphEffects: MorphEffectsState;
  readonly performance: PerformanceDiagnosticsState;
  readonly scenes: readonly SceneDefinition[];
  readonly splatEffects: SplatEffectsState;
}): DemoPresetRunnerState {
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [fadeVisible, setFadeVisible] = useState(false);
  const [focusPanel, setFocusPanel] = useState<DemoFocusPanel | null>(null);
  const [focusSignal, setFocusSignal] = useState(0);
  const [running, setRunning] = useState(false);
  const runIdRef = useRef(0);

  useEffect(
    () => () => {
      runIdRef.current += 1;
    },
    [],
  );

  const applyPreset = useCallback(
    (preset: DemoPreset) => {
      if (!scenes.some((scene) => scene.id === preset.currentSceneId)) {
        menu.markSceneError(`Demo scene not found: ${preset.currentSceneId}`);
        return;
      }
      if (preset.targetSceneId && !scenes.some((scene) => scene.id === preset.targetSceneId)) {
        menu.markSceneError(`Demo target scene not found: ${preset.targetSceneId}`);
        return;
      }

      const runId = ++runIdRef.current;
      void runPreset({
        applySceneSettings,
        audioReactivity,
        isCurrent: () => runId === runIdRef.current,
        menu,
        morphEffects,
        performance,
        preset,
        setActivePresetId,
        setFadeVisible,
        setFocusPanel,
        setFocusSignal,
        setRunning,
        splatEffects,
      });
    },
    [applySceneSettings, audioReactivity, menu, morphEffects, performance, scenes, splatEffects],
  );

  return { activePresetId, applyPreset, fadeVisible, focusPanel, focusSignal, running };
}

async function runPreset({
  applySceneSettings,
  audioReactivity,
  isCurrent,
  menu,
  morphEffects,
  performance,
  preset,
  setActivePresetId,
  setFadeVisible,
  setFocusPanel,
  setFocusSignal,
  setRunning,
  splatEffects,
}: {
  readonly applySceneSettings: (settings: Record<string, SceneAlignmentSettings>) => void;
  readonly audioReactivity: AudioReactivityState;
  readonly isCurrent: () => boolean;
  readonly menu: XRMenuState;
  readonly morphEffects: MorphEffectsState;
  readonly performance: PerformanceDiagnosticsState;
  readonly preset: DemoPreset;
  readonly setActivePresetId: (presetId: string | null) => void;
  readonly setFadeVisible: (visible: boolean) => void;
  readonly setFocusPanel: (panel: DemoFocusPanel) => void;
  readonly setFocusSignal: (readNext: (value: number) => number) => void;
  readonly setRunning: (running: boolean) => void;
  readonly splatEffects: SplatEffectsState;
}) {
  setRunning(true);
  setActivePresetId(preset.id);
  setFadeVisible(false);
  try {
    setFocusPanel(preset.focusPanel);
    resetRuntimeState({ audioReactivity, morphEffects, performance, splatEffects });
    if (preset.sceneAlignment) {
      applySceneSettings(preset.sceneAlignment);
    }
    applyPerformanceSettings(performance, preset);

    if (preset.mode === "audioReactive") {
      menu.loadSceneById(preset.currentSceneId);
      applyAudioSettings(audioReactivity, preset);
      await audioReactivity.startMicrophone();
      if (!isCurrent()) return;
      setFocusSignal((value) => value + 1);
      return;
    }

    if (preset.mode === "morphReveal") {
      resetMorphState(morphEffects);
      menu.loadSceneById(preset.currentSceneId);
      applyMorphSettings(morphEffects, preset, { progress: 0, playbackMode: "manual" });
      applySplatEffectSettings(splatEffects, preset);
      morphEffects.seekProgress(0);
      morphEffects.setValue("sourceMode", "black");
      morphEffects.setValue("enabled", true);
      setFadeVisible(false);
      morphEffects.play();
      setFocusSignal((value) => value + 1);
      return;
    }

    if (preset.mode === "displacementReveal") {
      menu.loadSceneById(preset.currentSceneId);
      applySplatEffectSettings(splatEffects, preset);
      splatEffects.seekProgress(0);
      splatEffects.restart();
      setFocusSignal((value) => value + 1);
      return;
    }

    if (preset.mode === "morphTransition") {
      setFadeVisible(true);
      await delay(450);
      if (!isCurrent()) return;
      resetMorphState(morphEffects);
      menu.loadSceneById(preset.currentSceneId);
      await delay(900);
      if (!isCurrent()) return;
      applyMorphSettings(morphEffects, preset);
      morphEffects.setValue("progress", MORPH_PREWARM_PROGRESS);
      morphEffects.setValue(
        "elapsedSeconds",
        MORPH_PREWARM_PROGRESS * (preset.morph?.durationSeconds ?? 1),
      );
      applySplatEffectSettings(splatEffects, preset);
      await delay(MORPH_PREWARM_MS);
      if (!isCurrent()) return;
      setFadeVisible(false);
      await delay(preset.startDelayMs ?? 3000);
      if (!isCurrent()) return;
      morphEffects.play();
      setFocusSignal((value) => value + 1);
      return;
    }

    menu.loadSceneById(preset.currentSceneId);
    applyMorphSettings(morphEffects, preset);
    applySplatEffectSettings(splatEffects, preset);
    setFocusSignal((value) => value + 1);
  } finally {
    if (isCurrent()) {
      setFadeVisible(false);
      setRunning(false);
    }
  }
}

function resetRuntimeState({
  audioReactivity,
  morphEffects,
  performance,
  splatEffects,
}: {
  readonly audioReactivity: AudioReactivityState;
  readonly morphEffects: MorphEffectsState;
  readonly performance: PerformanceDiagnosticsState;
  readonly splatEffects: SplatEffectsState;
}) {
  audioReactivity.stop();
  morphEffects.setValue("enabled", false);
  morphEffects.setValue("targetSceneId", null);
  morphEffects.setValue("playbackMode", "manual");
  morphEffects.setValue("progress", 0);
  morphEffects.setValue("elapsedSeconds", 0);
  morphEffects.setValue("sourceMode", "scene");
  splatEffects.resetEffects();
  performance.setForceHighResolution(false);
  performance.setForceLowResolution(false);
}

function applyAudioSettings(audioReactivity: AudioReactivityState, preset: DemoPreset) {
  if (!preset.audio) return;
  audioReactivity.setSetting("band", preset.audio.band);
  audioReactivity.setSetting("colorIntensity", preset.audio.colorIntensity);
  audioReactivity.setSetting("displacementMeters", preset.audio.displacementMeters);
  audioReactivity.setSetting("effectMode", preset.audio.effectMode);
  audioReactivity.setSetting("inputGain", preset.audio.inputGain);
  audioReactivity.setSetting("punch", preset.audio.punch);
  audioReactivity.setSetting("radiusMeters", preset.audio.radiusMeters);
  audioReactivity.setSetting("rippleFrequency", preset.audio.rippleFrequency);
  audioReactivity.setSetting("rippleSpeed", preset.audio.rippleSpeed);
}

function applyMorphSettings(
  morphEffects: MorphEffectsState,
  preset: DemoPreset,
  overrides: Partial<Pick<NonNullable<DemoPreset["morph"]>, "playbackMode" | "progress">> = {},
) {
  if (!preset.morph) {
    resetMorphState(morphEffects);
    return;
  }

  const progress = overrides.progress ?? preset.morph.progress;
  const playbackMode = overrides.playbackMode ?? preset.morph.playbackMode;

  morphEffects.setValue("targetSceneId", preset.targetSceneId);
  morphEffects.setValue("maskMode", preset.morph.maskMode);
  morphEffects.setValue("playbackCurve", preset.morph.playbackCurve);
  morphEffects.setValue("playbackMode", playbackMode);
  morphEffects.setValue("progress", progress);
  morphEffects.setValue("elapsedSeconds", progress * preset.morph.durationSeconds);
  morphEffects.setValue("durationSeconds", preset.morph.durationSeconds);
  morphEffects.setValue("assetMode", preset.morph.assetMode);
  morphEffects.setValue("invert", preset.morph.invert);
  morphEffects.setValue("debugField", preset.morph.debugField);
  morphEffects.setValue(
    "experimentalFractalDisplacementEnabled",
    preset.morph.experimentalFractalDisplacementEnabled,
  );
  morphEffects.setValue(
    "experimentalFractalDisplacementMeters",
    preset.morph.experimentalFractalDisplacementMeters,
  );
  morphEffects.setValue("reverseFractalDirection", preset.morph.reverseFractalDirection);
  morphEffects.setValue("centerX", preset.morph.centerX);
  morphEffects.setValue("centerY", preset.morph.centerY);
  morphEffects.setValue("centerZ", preset.morph.centerZ);
  morphEffects.setValue("radiusMeters", preset.morph.radiusMeters);
  morphEffects.setValue("softnessMeters", preset.morph.softnessMeters);
  morphEffects.setValue("sourceMode", preset.morph.sourceMode);
  morphEffects.setValue("idleAnimationAmount", preset.morph.idleAnimationAmount);
  morphEffects.setValue("enabled", preset.morph.enabled);
}

function resetMorphState(morphEffects: MorphEffectsState) {
  morphEffects.reset();
}

function applySplatEffectSettings(splatEffects: SplatEffectsState, preset: DemoPreset) {
  if (!preset.splatEffect) {
    splatEffects.pause();
    splatEffects.setMode("off");
    return;
  }

  splatEffects.setMode(preset.splatEffect.mode);
  for (const [field, value] of Object.entries(preset.splatEffect.displacementReveal ?? {})) {
    splatEffects.setDisplacementRevealValue(
      field as keyof NonNullable<typeof preset.splatEffect.displacementReveal>,
      value,
    );
  }
  for (const [field, value] of Object.entries(preset.splatEffect.fractalBreathing)) {
    splatEffects.setFractalBreathingValue(
      field as keyof typeof preset.splatEffect.fractalBreathing,
      value,
    );
  }
  for (const [field, value] of Object.entries(preset.splatEffect.timeline)) {
    splatEffects.setTimelineValue(field as keyof typeof preset.splatEffect.timeline, value);
  }
}

function applyPerformanceSettings(performance: PerformanceDiagnosticsState, preset: DemoPreset) {
  const settings = preset.performance;
  if (!settings) return;
  if (settings.forceHighResolution !== undefined) {
    performance.setForceHighResolution(settings.forceHighResolution);
  }
  if (settings.forceLowResolution !== undefined) {
    performance.setForceLowResolution(settings.forceLowResolution);
  }
  if (settings.lodEnabled !== undefined) {
    performance.setLodEnabled(settings.lodEnabled);
  }
  if (settings.rendererPixelRatio !== undefined) {
    performance.setRendererPixelRatio(settings.rendererPixelRatio);
  }
}

function delay(durationMs: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, durationMs));
}
