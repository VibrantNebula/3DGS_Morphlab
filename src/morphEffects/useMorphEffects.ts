import { useCallback, useMemo, useRef, useState } from "react";
import { clampMorphEffectSettings, cloneDefaultMorphEffectSettings } from "./morphEffectMath";
import type { MorphEffectSettings, MorphEffectsState } from "./morphEffectTypes";

const UI_REFRESH_MS = 100;

export function useMorphEffects(): MorphEffectsState {
  const [settings, setSettings] = useState(cloneDefaultMorphEffectSettings);
  const settingsRef = useRef(settings);
  const lastUiRefreshMsRef = useRef(0);

  const commitSettings = useCallback((nextSettings: MorphEffectSettings) => {
    settingsRef.current = nextSettings;
    setSettings(nextSettings);
  }, []);

  const updateSettings = useCallback(
    (readNextSettings: (current: MorphEffectSettings) => MorphEffectSettings) => {
      commitSettings(clampMorphEffectSettings(readNextSettings(settingsRef.current)));
    },
    [commitSettings],
  );

  const setValue = useCallback(
    <Field extends keyof MorphEffectSettings>(field: Field, value: MorphEffectSettings[Field]) => {
      updateSettings((current) => ({ ...current, [field]: value }));
    },
    [updateSettings],
  );

  const play = useCallback(() => {
    updateSettings((current) => ({
      ...current,
      enabled: true,
      playbackMode: "play",
      progress: current.progress >= 0.999 ? 0 : current.progress,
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
      updateSettings((current) => ({ ...current, progress, playbackMode: "manual" }));
    },
    [updateSettings],
  );

  const tick = useCallback((deltaSeconds: number) => {
    const current = settingsRef.current;
    if (!current.enabled || current.playbackMode !== "play") {
      return;
    }

    const nextProgress = Math.min(
      1,
      current.progress + Math.max(0, deltaSeconds) / Math.max(0.25, current.durationSeconds),
    );
    const nextSettings = {
      ...current,
      playbackMode: nextProgress >= 1 ? "manual" : current.playbackMode,
      progress: nextProgress,
    } satisfies MorphEffectSettings;
    settingsRef.current = nextSettings;

    const nowMs = performance.now();
    if (nowMs - lastUiRefreshMsRef.current >= UI_REFRESH_MS || nextProgress >= 1) {
      lastUiRefreshMsRef.current = nowMs;
      setSettings(nextSettings);
    }
  }, []);

  return useMemo(
    () => ({
      pause,
      play,
      reset,
      seekProgress,
      setValue,
      settings,
      tick,
    }),
    [pause, play, reset, seekProgress, setValue, settings, tick],
  );
}
