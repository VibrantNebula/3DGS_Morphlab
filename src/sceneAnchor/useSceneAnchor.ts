import { useCallback, useMemo, useState } from "react";
import type { SceneAnchorOffset, SceneAnchorState, SceneViewAnchor } from "./sceneAnchorTypes";

export const DEFAULT_SCENE_ANCHOR_OFFSET: SceneAnchorOffset = {
  pitchDegrees: 0,
  rollDegrees: 0,
  xMeters: 0,
  yMeters: 0,
  yawDegrees: 0,
  zMeters: 0,
};

export function useSceneAnchor(activeSceneId: string | null): SceneAnchorState {
  const [offsetsBySceneId, setOffsetsBySceneId] = useState<Record<string, SceneAnchorOffset>>({});
  const [viewAnchorsBySceneId, setViewAnchorsBySceneId] = useState<
    Record<string, SceneViewAnchor | null>
  >({});
  const [resetViewRequestId, setResetViewRequestId] = useState(0);
  const [setHomeRequestId, setSetHomeRequestId] = useState(0);
  const offset = activeSceneId
    ? (offsetsBySceneId[activeSceneId] ?? DEFAULT_SCENE_ANCHOR_OFFSET)
    : DEFAULT_SCENE_ANCHOR_OFFSET;
  const viewAnchor = activeSceneId ? (viewAnchorsBySceneId[activeSceneId] ?? null) : null;

  const setOffsetForActiveScene = useCallback(
    (readNextOffset: (current: SceneAnchorOffset) => SceneAnchorOffset) => {
      if (!activeSceneId) {
        return;
      }
      setOffsetsBySceneId((current) => ({
        ...current,
        [activeSceneId]: readNextOffset(current[activeSceneId] ?? DEFAULT_SCENE_ANCHOR_OFFSET),
      }));
    },
    [activeSceneId],
  );

  const setAnchorValue = useCallback(
    (field: keyof SceneAnchorOffset, value: number) => {
      if (!Number.isFinite(value)) {
        return;
      }
      setOffsetForActiveScene((current) => ({ ...current, [field]: value }));
    },
    [setOffsetForActiveScene],
  );

  const updateAnchor = useCallback(
    (nextOffset: SceneAnchorOffset) => {
      setOffsetForActiveScene(() => nextOffset);
    },
    [setOffsetForActiveScene],
  );

  const setViewAnchor = useCallback(
    (anchor: SceneViewAnchor | null) => {
      if (!activeSceneId) {
        return;
      }
      setViewAnchorsBySceneId((current) => ({ ...current, [activeSceneId]: anchor }));
    },
    [activeSceneId],
  );

  return useMemo(
    () => ({
      activeSceneId,
      offset,
      requestSetHomeAnchor: () => setSetHomeRequestId((value) => value + 1),
      requestResetViewToAnchor: () => setResetViewRequestId((value) => value + 1),
      resetAnchor: () => setOffsetForActiveScene(() => DEFAULT_SCENE_ANCHOR_OFFSET),
      resetViewRequestId,
      setAnchorValue,
      setHomeRequestId,
      setViewAnchor,
      updateAnchor,
      viewAnchor,
    }),
    [
      activeSceneId,
      offset,
      resetViewRequestId,
      setAnchorValue,
      setHomeRequestId,
      setViewAnchor,
      setOffsetForActiveScene,
      updateAnchor,
      viewAnchor,
    ],
  );
}
