import { useCallback, useMemo, useRef, useState } from "react";
import { ExternalSnapshotStore, useExternalSnapshot } from "../services/ExternalSnapshotStore";
import {
  clampSplatEffectSettings,
  cloneDefaultSplatEffectSettings,
  createAnimatedSplatEffectSettings,
  readTimelineProgress,
} from "./splatEffectMath";
import type {
  DisplacementRevealSettings,
  FractalBreathingSettings,
  GearyTilesRevealSettings,
  RibbonLatticeSettings,
  ScreenKaleidoscopeSettings,
  SplatEffectMode,
  SplatEffectSettings,
  SplatEffectTimelineSettings,
  SplatEffectsState,
  TwistEffectSettings,
  VolumetricKaleidoscopeSettings,
} from "./splatEffectTypes";

const UI_TIMELINE_REFRESH_MS = 100;

export function useSplatEffects(): SplatEffectsState {
  const [settings, setSettings] = useState(cloneDefaultSplatEffectSettings);
  const settingsRef = useRef(settings);
  const settingsStore = useRef(new ExternalSnapshotStore(settings)).current;
  const lastUiRefreshMsRef = useRef(0);

  const commitSettings = useCallback(
    (nextSettings: typeof settings) => {
      settingsRef.current = nextSettings;
      settingsStore.update(nextSettings);
      setSettings(nextSettings);
    },
    [settingsStore],
  );

  const updateSettings = useCallback(
    (readNextSettings: (current: typeof settings) => typeof settings) => {
      const nextSettings = clampSplatEffectSettings(readNextSettings(settingsRef.current));
      commitSettings(nextSettings);
    },
    [commitSettings],
  );

  const applySettings = useCallback(
    (nextSettings: SplatEffectSettings, syncUi = false) => {
      const clamped = clampSplatEffectSettings(nextSettings);
      settingsRef.current = clamped;
      settingsStore.update(clamped);
      if (syncUi) setSettings(clamped);
    },
    [settingsStore],
  );

  const setMode = useCallback(
    (mode: SplatEffectMode) => {
      updateSettings((current) => ({
        ...current,
        mode,
        timeline: current.timeline.isPlaying
          ? current.timeline
          : {
              ...current.timeline,
              elapsedSeconds: current.timeline.durationSeconds,
              progress: 1,
            },
      }));
    },
    [updateSettings],
  );

  const setTwistValue = useCallback(
    <Field extends keyof TwistEffectSettings>(field: Field, value: TwistEffectSettings[Field]) => {
      updateSettings((current) => ({
        ...current,
        twist: { ...current.twist, [field]: value },
      }));
    },
    [updateSettings],
  );

  const setDisplacementRevealValue = useCallback(
    <Field extends keyof DisplacementRevealSettings>(
      field: Field,
      value: DisplacementRevealSettings[Field],
    ) => {
      updateSettings((current) => ({
        ...current,
        displacementReveal: { ...current.displacementReveal, [field]: value },
      }));
    },
    [updateSettings],
  );

  const setScreenKaleidoscopeValue = useCallback(
    <Field extends keyof ScreenKaleidoscopeSettings>(
      field: Field,
      value: ScreenKaleidoscopeSettings[Field],
    ) => {
      updateSettings((current) => ({
        ...current,
        screenKaleidoscope: { ...current.screenKaleidoscope, [field]: value },
      }));
    },
    [updateSettings],
  );

  const setTimelineValue = useCallback(
    <Field extends keyof SplatEffectTimelineSettings>(
      field: Field,
      value: SplatEffectTimelineSettings[Field],
    ) => {
      updateSettings((current) => ({
        ...current,
        timeline: { ...current.timeline, [field]: value },
      }));
    },
    [updateSettings],
  );

  const setFractalBreathingValue = useCallback(
    <Field extends keyof FractalBreathingSettings>(
      field: Field,
      value: FractalBreathingSettings[Field],
    ) => {
      updateSettings((current) => ({
        ...current,
        fractalBreathing: { ...current.fractalBreathing, [field]: value },
      }));
    },
    [updateSettings],
  );

  const setRibbonLatticeValue = useCallback(
    <Field extends keyof RibbonLatticeSettings>(
      field: Field,
      value: RibbonLatticeSettings[Field],
    ) => {
      updateSettings((current) => ({
        ...current,
        ribbonLattice: { ...current.ribbonLattice, [field]: value },
      }));
    },
    [updateSettings],
  );

  const setGearyTilesRevealValue = useCallback(
    <Field extends keyof GearyTilesRevealSettings>(
      field: Field,
      value: GearyTilesRevealSettings[Field],
    ) => {
      updateSettings((current) => ({
        ...current,
        gearyTilesReveal: { ...current.gearyTilesReveal, [field]: value },
      }));
    },
    [updateSettings],
  );

  const setVolumetricKaleidoscopeValue = useCallback(
    <Field extends keyof VolumetricKaleidoscopeSettings>(
      field: Field,
      value: VolumetricKaleidoscopeSettings[Field],
    ) => {
      updateSettings((current) => ({
        ...current,
        volumetricKaleidoscope: { ...current.volumetricKaleidoscope, [field]: value },
      }));
    },
    [updateSettings],
  );

  const resetEffects = useCallback(() => {
    commitSettings(cloneDefaultSplatEffectSettings());
  }, [commitSettings]);

  const play = useCallback(() => {
    updateSettings((current) => ({
      ...current,
      mode: current.mode === "off" ? "twist" : current.mode,
      timeline: {
        ...current.timeline,
        ...(current.timeline.progress >= 0.999 ? { elapsedSeconds: 0, progress: 0 } : {}),
        isPlaying: true,
      },
    }));
  }, [updateSettings]);

  const pause = useCallback(() => {
    updateSettings((current) => ({
      ...current,
      timeline: { ...current.timeline, isPlaying: false },
    }));
  }, [updateSettings]);

  const restart = useCallback(() => {
    updateSettings((current) => ({
      ...current,
      timeline: { ...current.timeline, elapsedSeconds: 0, isPlaying: true, progress: 0 },
    }));
  }, [updateSettings]);

  const seekProgress = useCallback(
    (progress: number) => {
      updateSettings((current) => {
        const safeProgress = Math.min(1, Math.max(0, progress));
        return {
          ...current,
          timeline: {
            ...current.timeline,
            elapsedSeconds: safeProgress * current.timeline.durationSeconds,
            progress: safeProgress,
          },
        };
      });
    },
    [updateSettings],
  );

  const tick = useCallback(
    (deltaSeconds: number) => {
      const current = settingsRef.current;
      if (!current.timeline.isPlaying || current.mode === "off") {
        return;
      }

      const elapsedSeconds = current.timeline.elapsedSeconds + Math.max(0, deltaSeconds);
      const progress = readTimelineProgress({ ...current.timeline, elapsedSeconds });
      const isPlaying =
        current.timeline.playbackMode === "once"
          ? elapsedSeconds < current.timeline.durationSeconds
          : current.timeline.isPlaying;
      const nextSettings = {
        ...current,
        timeline: {
          ...current.timeline,
          elapsedSeconds,
          isPlaying,
          progress,
        },
      };
      settingsRef.current = nextSettings;

      const nowMs = performance.now();
      if (nowMs - lastUiRefreshMsRef.current >= UI_TIMELINE_REFRESH_MS || !isPlaying) {
        lastUiRefreshMsRef.current = nowMs;
        settingsStore.update(nextSettings);
        if (!isPlaying) {
          setSettings(nextSettings);
        }
      }
    },
    [settingsStore],
  );

  const getAnimatedSettings = useCallback(
    () => createAnimatedSplatEffectSettings(settingsRef.current),
    [],
  );
  const getSettings = useCallback(() => settingsRef.current, []);

  return useMemo(
    () => ({
      applySettings,
      getAnimatedSettings,
      getSettings,
      pause,
      play,
      resetEffects,
      restart,
      seekProgress,
      setMode,
      setDisplacementRevealValue,
      setFractalBreathingValue,
      setGearyTilesRevealValue,
      setRibbonLatticeValue,
      setScreenKaleidoscopeValue,
      setTimelineValue,
      setTwistValue,
      setVolumetricKaleidoscopeValue,
      settings,
      subscribeSettings: settingsStore.subscribe,
      tick,
    }),
    [
      applySettings,
      getAnimatedSettings,
      getSettings,
      pause,
      play,
      resetEffects,
      restart,
      seekProgress,
      setMode,
      setDisplacementRevealValue,
      setFractalBreathingValue,
      setGearyTilesRevealValue,
      setRibbonLatticeValue,
      setScreenKaleidoscopeValue,
      setTimelineValue,
      setTwistValue,
      setVolumetricKaleidoscopeValue,
      settings,
      settingsStore,
      tick,
    ],
  );
}

export function useSplatEffectSettings(state: SplatEffectsState): SplatEffectSettings {
  return useExternalSnapshot({
    getSnapshot: state.getSettings,
    subscribe: state.subscribeSettings,
  });
}
