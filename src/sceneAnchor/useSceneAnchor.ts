import { useCallback, useMemo, useState } from "react";
import type { SceneAnchorOffset, SceneAnchorState } from "./sceneAnchorTypes";

export const DEFAULT_SCENE_ANCHOR_OFFSET: SceneAnchorOffset = {
  pitchDegrees: 0,
  rollDegrees: 0,
  xMeters: 0,
  yMeters: 0,
  yawDegrees: 0,
  zMeters: 0,
};

export function useSceneAnchor(): SceneAnchorState {
  const [offset, setOffset] = useState<SceneAnchorOffset>(DEFAULT_SCENE_ANCHOR_OFFSET);
  const [setHomeRequestId, setSetHomeRequestId] = useState(0);

  const setAnchorValue = useCallback((field: keyof SceneAnchorOffset, value: number) => {
    if (!Number.isFinite(value)) {
      return;
    }
    setOffset((current) => ({ ...current, [field]: value }));
  }, []);

  const updateAnchor = useCallback((nextOffset: SceneAnchorOffset) => {
    setOffset(nextOffset);
  }, []);

  return useMemo(
    () => ({
      offset,
      requestSetHomeAnchor: () => setSetHomeRequestId((value) => value + 1),
      resetAnchor: () => setOffset(DEFAULT_SCENE_ANCHOR_OFFSET),
      setAnchorValue,
      setHomeRequestId,
      updateAnchor,
    }),
    [offset, setAnchorValue, setHomeRequestId, updateAnchor],
  );
}
