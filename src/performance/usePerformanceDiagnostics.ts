import { useCallback, useMemo, useRef, useState } from "react";
import { DEFAULT_PERFORMANCE_SETTINGS, INITIAL_PERFORMANCE_SNAPSHOT } from "./performanceDefaults";
import type {
  PerformanceDiagnosticsState,
  PerformanceSettings,
  PerformanceSnapshot,
} from "./performanceTypes";

export function usePerformanceDiagnostics(): PerformanceDiagnosticsState {
  const controlsUpdateMs = useRef(0);
  const lastSceneLoadMs = useRef<number | null>(null);
  const [settings, setSettings] = useState<PerformanceSettings>(DEFAULT_PERFORMANCE_SETTINGS);
  const [snapshot, setSnapshot] = useState<PerformanceSnapshot>(INITIAL_PERFORMANCE_SNAPSHOT);

  const recordControlsUpdate = useCallback((durationMs: number) => {
    controlsUpdateMs.current = durationMs;
  }, []);

  const recordSceneLoad = useCallback((durationMs: number) => {
    lastSceneLoadMs.current = durationMs;
  }, []);

  const updateSnapshot = useCallback((nextSnapshot: PerformanceSnapshot) => {
    setSnapshot({
      ...nextSnapshot,
      controlsUpdateMs: controlsUpdateMs.current,
      lastSceneLoadMs: lastSceneLoadMs.current,
      renderBoundaryMs: Math.max(0, nextSnapshot.frameTimeMs - controlsUpdateMs.current),
    });
  }, []);

  return useMemo(
    () => ({
      recordControlsUpdate,
      recordSceneLoad,
      settings,
      setLodBase: (value: number) =>
        setSettings((current) => ({ ...current, lodBase: clamp(value, 0.1, 4) })),
      setLodDetailScale: (value: number) =>
        setSettings((current) => ({ ...current, lodDetailScale: clamp(value, 0.1, 4) })),
      setLodEnabled: (enabled: boolean) =>
        setSettings((current) => ({ ...current, lodEnabled: enabled })),
      setForceHighResolution: (enabled: boolean) =>
        setSettings((current) => ({
          ...current,
          forceHighResolution: enabled,
          forceLowResolution: enabled ? false : current.forceLowResolution,
        })),
      setForceLowResolution: (enabled: boolean) =>
        setSettings((current) => ({
          ...current,
          forceHighResolution: enabled ? false : current.forceHighResolution,
          forceLowResolution: enabled,
        })),
      setLodTriggerAbove: (value: number) =>
        setSettings((current) => ({
          ...current,
          lodTriggerAbove: clamp(value, 10_000, 5_000_000),
        })),
      setRendererPixelRatio: (value: number) =>
        setSettings((current) => ({ ...current, rendererPixelRatio: clamp(value, 0.5, 2) })),
      setShowFpsOverlay: (enabled: boolean) =>
        setSettings((current) => ({ ...current, showFpsOverlay: enabled })),
      setXrFoveationEnabled: (enabled: boolean) =>
        setSettings((current) => ({ ...current, xrFoveationEnabled: enabled })),
      snapshot,
      updateSnapshot,
    }),
    [recordControlsUpdate, recordSceneLoad, settings, snapshot, updateSnapshot],
  );
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}
