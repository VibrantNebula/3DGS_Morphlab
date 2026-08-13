import { useCallback, useMemo, useRef, useState } from "react";
import { readTimelineProgress } from "../animation/timeline";
import { ExternalSnapshotStore, useExternalSnapshot } from "../services/ExternalSnapshotStore";
import { clampMorphEffectSettings, cloneDefaultMorphEffectSettings } from "./morphEffectMath";
import type { MorphEffectSettings, MorphEffectsState } from "./morphEffectTypes";

const UI_REFRESH_MS = 100;
const MAX_PLAYBACK_DELTA_SECONDS = 0.1;

export function useMorphEffects(): MorphEffectsState {
  const [settings, setSettings] = useState(cloneDefaultMorphEffectSettings);
  const settingsRef = useRef(settings);
  const settingsStore = useRef(new ExternalSnapshotStore(settings)).current;
  const lastUiRefreshMsRef = useRef(0);

  const commitSettings = useCallback(
    (nextSettings: MorphEffectSettings) => {
      settingsRef.current = nextSettings;
      settingsStore.update(nextSettings);
      setSettings(nextSettings);
    },
    [settingsStore],
  );

  const updateSettings = useCallback(
    (readNextSettings: (current: MorphEffectSettings) => MorphEffectSettings) => {
      commitSettings(clampMorphEffectSettings(readNextSettings(settingsRef.current)));
    },
    [commitSettings],
  );

  const applySettings = useCallback(
    (nextSettings: MorphEffectSettings, syncUi = false) => {
      const clamped = clampMorphEffectSettings(nextSettings);
      settingsRef.current = clamped;
      settingsStore.update(clamped);
      if (syncUi) setSettings(clamped);
    },
    [settingsStore],
  );

  const setValue = useCallback(
    <Field extends keyof MorphEffectSettings>(field: Field, value: MorphEffectSettings[Field]) => {
      updateSettings((current) => {
        if (field !== "targetSceneId" || current.targetSceneId === value) {
          return { ...current, [field]: value };
        }

        return {
          ...current,
          elapsedSeconds: 0,
          playbackMode: "manual",
          progress: 0,
          [field]: value,
        };
      });
    },
    [updateSettings],
  );

  const play = useCallback(() => {
    updateSettings((current) => ({
      ...current,
      enabled: Boolean(current.targetSceneId),
      playbackMode: current.targetSceneId ? "play" : "manual",
      elapsedSeconds:
        current.playbackCurve === "once" && current.progress >= 0.999 ? 0 : current.elapsedSeconds,
      progress:
        current.playbackCurve === "once" && current.progress >= 0.999 ? 0 : current.progress,
    }));
  }, [updateSettings]);

  const pause = useCallback(() => {
    updateSettings((current) => ({ ...current, playbackMode: "manual" }));
  }, [updateSettings]);

  const reset = useCallback(() => {
    commitSettings(cloneDefaultMorphEffectSettings());
  }, [commitSettings]);

  const seekProgress = useCallback(
    (progress: number) => {
      updateSettings((current) => ({
        ...current,
        elapsedSeconds: Math.max(0, progress) * Math.max(0.25, current.durationSeconds),
        playbackMode: "manual",
        progress,
      }));
    },
    [updateSettings],
  );

  const tick = useCallback(
    (deltaSeconds: number) => {
      const current = settingsRef.current;
      if (!current.enabled || current.playbackMode !== "play") {
        return;
      }

      const nextElapsedSeconds =
        current.elapsedSeconds + Math.min(Math.max(0, deltaSeconds), MAX_PLAYBACK_DELTA_SECONDS);
      const nextProgress = readTimelineProgress({
        durationSeconds: current.durationSeconds,
        elapsedSeconds: nextElapsedSeconds,
        playbackMode: current.playbackCurve,
      });
      const onceComplete =
        current.playbackCurve === "once" &&
        nextElapsedSeconds >= Math.max(0.25, current.durationSeconds);
      const nextSettings = {
        ...current,
        elapsedSeconds: onceComplete ? current.durationSeconds : nextElapsedSeconds,
        playbackMode: onceComplete ? "manual" : current.playbackMode,
        progress: onceComplete ? 1 : nextProgress,
      } satisfies MorphEffectSettings;
      settingsRef.current = nextSettings;

      const nowMs = performance.now();
      if (nowMs - lastUiRefreshMsRef.current >= UI_REFRESH_MS || onceComplete) {
        lastUiRefreshMsRef.current = nowMs;
        settingsStore.update(nextSettings);
        if (onceComplete) {
          setSettings(nextSettings);
        }
      }
    },
    [settingsStore],
  );

  const getSettings = useCallback(() => settingsRef.current, []);

  return useMemo(
    () => ({
      applySettings,
      getSettings,
      pause,
      play,
      reset,
      seekProgress,
      setValue,
      settings,
      subscribeSettings: settingsStore.subscribe,
      tick,
    }),
    [
      applySettings,
      getSettings,
      pause,
      play,
      reset,
      seekProgress,
      setValue,
      settings,
      settingsStore,
      tick,
    ],
  );
}

export function useMorphEffectSettings(state: MorphEffectsState): MorphEffectSettings {
  return useExternalSnapshot({
    getSnapshot: state.getSettings,
    subscribe: state.subscribeSettings,
  });
}
