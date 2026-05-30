import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SceneDefinition } from "../../types/scene";

export type SceneLoadStatus = "idle" | "loading" | "ready" | "error";

export interface SceneDiagnostics {
  readonly fileSizeBytes: number | null;
  readonly loadStatus: SceneLoadStatus;
  readonly message: string;
  readonly progressPercent: number | null;
  readonly splatCount: number | null;
}

export interface UseXRMenuOptions {
  readonly defaultSceneId: string | null;
  readonly scenes: readonly SceneDefinition[];
}

export interface XRMenuState {
  readonly currentSceneId: string | null;
  readonly diagnostics: SceneDiagnostics;
  readonly isOpen: boolean;
  readonly previousSceneId: string | null;
  readonly preserveViewSignal: number;
  readonly recenterSignal: number;
  readonly resetSignal: number;
  readonly selectedSceneId: string | null;
  readonly close: () => void;
  readonly loadNextScene: () => void;
  readonly loadPreviousScene: () => void;
  readonly loadSceneById: (sceneId: string) => void;
  readonly loadSceneByIdPreservingView: (sceneId: string) => void;
  readonly loadSelectedScene: () => void;
  readonly markSceneError: (message: string) => void;
  readonly markSceneLoading: (label: string) => void;
  readonly markSceneReady: (metrics: Omit<SceneDiagnostics, "loadStatus">) => void;
  readonly open: () => void;
  readonly selectNextScene: () => void;
  readonly selectPreviousScene: () => void;
  readonly selectScene: (sceneId: string) => void;
  readonly toggleOpen: () => void;
}

const INITIAL_DIAGNOSTICS: SceneDiagnostics = {
  fileSizeBytes: null,
  loadStatus: "idle",
  message: "Select a target reality, then load it.",
  progressPercent: null,
  splatCount: null,
};

export function useXRMenu({ defaultSceneId, scenes }: UseXRMenuOptions): XRMenuState {
  const firstSceneId = scenes[0]?.id ?? null;
  const preferredSceneId = scenes.find((scene) => scene.id === defaultSceneId)?.id ?? firstSceneId;
  const [isOpen, setOpen] = useState(true);
  const [currentSceneId, setCurrentSceneId] = useState<string | null>(preferredSceneId);
  const [previousSceneId, setPreviousSceneId] = useState<string | null>(null);
  const [preserveViewSignal, setPreserveViewSignal] = useState(0);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(preferredSceneId);
  const [recenterSignal, setRecenterSignal] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [diagnostics, setDiagnostics] = useState<SceneDiagnostics>(INITIAL_DIAGNOSTICS);

  useEffect(() => {
    if (!preferredSceneId) {
      return;
    }

    const currentExists = scenes.some((scene) => scene.id === currentSceneId);
    const targetExists = scenes.some((scene) => scene.id === selectedSceneId);
    if (!currentExists) {
      setCurrentSceneId(preferredSceneId);
    }
    if (!targetExists) {
      setSelectedSceneId(preferredSceneId);
    }
  }, [currentSceneId, preferredSceneId, scenes, selectedSceneId]);

  const selectScene = useCallback(
    (sceneId: string) => {
      if (scenes.some((scene) => scene.id === sceneId)) {
        setSelectedSceneId(sceneId);
      }
    },
    [scenes],
  );

  const selectAdjacentScene = useCallback(
    (direction: 1 | -1) => {
      setSelectedSceneId((sceneId) => getAdjacentSceneId(scenes, sceneId, direction));
    },
    [scenes],
  );
  const markSceneError = useCallback((message: string) => {
    setDiagnostics({
      fileSizeBytes: null,
      loadStatus: "error",
      message,
      progressPercent: null,
      splatCount: null,
    });
  }, []);
  const markSceneLoading = useCallback((label: string) => {
    setDiagnostics({
      fileSizeBytes: null,
      loadStatus: "loading",
      message: `Loading ${label}...`,
      progressPercent: 8,
      splatCount: null,
    });
  }, []);
  const shouldResetOnNextReady = useRef(true);
  const markSceneReady = useCallback((metrics: Omit<SceneDiagnostics, "loadStatus">) => {
    setDiagnostics({ ...metrics, loadStatus: "ready", progressPercent: 100 });
    if (shouldResetOnNextReady.current) {
      setResetSignal((value) => value + 1);
    }
    shouldResetOnNextReady.current = true;
  }, []);
  const loadScene = useCallback(
    (sceneId: string | null, options: { readonly preserveView?: boolean } = {}) => {
      if (!sceneId || sceneId === currentSceneId || !scenes.some((scene) => scene.id === sceneId)) {
        return;
      }

      if (options.preserveView) {
        shouldResetOnNextReady.current = false;
        setPreserveViewSignal((value) => value + 1);
      }
      setPreviousSceneId(currentSceneId);
      setCurrentSceneId(sceneId);
      setSelectedSceneId(sceneId);
    },
    [currentSceneId, scenes],
  );

  return useMemo(
    () => ({
      close: () => setOpen(false),
      currentSceneId,
      diagnostics,
      isOpen,
      loadSceneById: loadScene,
      loadSceneByIdPreservingView: (sceneId) => loadScene(sceneId, { preserveView: true }),
      loadNextScene: () => loadScene(getAdjacentSceneId(scenes, currentSceneId, 1)),
      loadPreviousScene: () => loadScene(getAdjacentSceneId(scenes, currentSceneId, -1)),
      loadSelectedScene: () => loadScene(selectedSceneId),
      markSceneError,
      markSceneLoading,
      markSceneReady,
      open: () => {
        setOpen(true);
        setRecenterSignal((value) => value + 1);
      },
      previousSceneId,
      preserveViewSignal,
      recenterSignal,
      resetSignal,
      selectNextScene: () => selectAdjacentScene(1),
      selectPreviousScene: () => selectAdjacentScene(-1),
      selectScene,
      selectedSceneId,
      toggleOpen: () =>
        setOpen((visible) => {
          if (!visible) {
            setRecenterSignal((value) => value + 1);
          }
          return !visible;
        }),
    }),
    [
      currentSceneId,
      diagnostics,
      isOpen,
      loadScene,
      markSceneError,
      markSceneLoading,
      markSceneReady,
      previousSceneId,
      preserveViewSignal,
      recenterSignal,
      resetSignal,
      selectAdjacentScene,
      selectScene,
      selectedSceneId,
      scenes,
    ],
  );
}

function getAdjacentSceneId(
  scenes: readonly SceneDefinition[],
  sceneId: string | null,
  direction: 1 | -1,
): string | null {
  if (scenes.length === 0) {
    return null;
  }

  const currentIndex = scenes.findIndex((scene) => scene.id === sceneId);
  const safeIndex = currentIndex >= 0 ? currentIndex : 0;
  const nextIndex = (safeIndex + direction + scenes.length) % scenes.length;
  return scenes[nextIndex]?.id ?? scenes[0]?.id ?? null;
}
