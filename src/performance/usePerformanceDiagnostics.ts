import { useCallback, useMemo, useRef, useState } from "react";
import { DEFAULT_PERFORMANCE_SETTINGS } from "./performanceDefaults";
import { PerformanceSnapshotStore } from "./performanceSnapshotStore";
import type {
  PerformanceDiagnosticsState,
  PerformanceSettings,
  PerformanceSnapshot,
} from "./performanceTypes";

export function usePerformanceDiagnostics(): PerformanceDiagnosticsState {
  const controlsUpdateMs = useRef(0);
  const lastSceneLoadMs = useRef<number | null>(null);
  const snapshotStore = useRef(new PerformanceSnapshotStore()).current;
  const [settings, setSettings] = useState<PerformanceSettings>(DEFAULT_PERFORMANCE_SETTINGS);

  const recordControlsUpdate = useCallback((durationMs: number) => {
    controlsUpdateMs.current = durationMs;
  }, []);

  const recordSceneLoad = useCallback((durationMs: number) => {
    lastSceneLoadMs.current = durationMs;
  }, []);

  const updateSnapshot = useCallback(
    (nextSnapshot: PerformanceSnapshot) => {
      snapshotStore.update({
        ...nextSnapshot,
        controlsUpdateMs: controlsUpdateMs.current,
        lastSceneLoadMs: lastSceneLoadMs.current,
        renderBoundaryMs: Math.max(0, nextSnapshot.frameTimeMs - controlsUpdateMs.current),
      });
    },
    [snapshotStore],
  );

  const setLodBase = useCallback((value: number) => {
    setSettings((current) => ({ ...current, lodBase: clamp(value, 0.1, 4) }));
  }, []);
  const setLodDetailScale = useCallback((value: number) => {
    setSettings((current) => ({ ...current, lodDetailScale: clamp(value, 0.1, 4) }));
  }, []);
  const setLodEnabled = useCallback((enabled: boolean) => {
    setSettings((current) => ({ ...current, lodEnabled: enabled }));
  }, []);
  const setForceHighResolution = useCallback((enabled: boolean) => {
    setSettings((current) => ({
      ...current,
      forceHighResolution: enabled,
      forceLowResolution: enabled ? false : current.forceLowResolution,
    }));
  }, []);
  const setForceLowResolution = useCallback((enabled: boolean) => {
    setSettings((current) => ({
      ...current,
      forceHighResolution: enabled ? false : current.forceHighResolution,
      forceLowResolution: enabled,
    }));
  }, []);
  const setLodTriggerAbove = useCallback((value: number) => {
    setSettings((current) => ({
      ...current,
      lodTriggerAbove: clamp(value, 10_000, 5_000_000),
    }));
  }, []);
  const setRendererPixelRatio = useCallback((value: number) => {
    setSettings((current) => ({ ...current, rendererPixelRatio: clamp(value, 0.5, 2) }));
  }, []);
  const setShowFpsOverlay = useCallback((enabled: boolean) => {
    setSettings((current) => ({ ...current, showFpsOverlay: enabled }));
  }, []);
  const setXrFoveationEnabled = useCallback((enabled: boolean) => {
    setSettings((current) => ({ ...current, xrFoveationEnabled: enabled }));
  }, []);

  return useMemo(
    () => ({
      recordControlsUpdate,
      recordSceneLoad,
      settings,
      setForceHighResolution,
      setForceLowResolution,
      setLodBase,
      setLodDetailScale,
      setLodEnabled,
      setLodTriggerAbove,
      setRendererPixelRatio,
      setShowFpsOverlay,
      setXrFoveationEnabled,
      snapshotStore,
      updateSnapshot,
    }),
    [
      recordControlsUpdate,
      recordSceneLoad,
      settings,
      setForceHighResolution,
      setForceLowResolution,
      setLodBase,
      setLodDetailScale,
      setLodEnabled,
      setLodTriggerAbove,
      setRendererPixelRatio,
      setShowFpsOverlay,
      setXrFoveationEnabled,
      snapshotStore,
      updateSnapshot,
    ],
  );
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}
