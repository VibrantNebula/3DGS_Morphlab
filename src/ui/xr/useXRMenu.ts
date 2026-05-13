import { useEffect, useMemo, useState } from "react";
import type { SceneDefinition } from "../../types/scene";

export interface UseXRMenuOptions {
  readonly defaultSceneId: string | null;
  readonly scenes: readonly SceneDefinition[];
}

export interface XRMenuState {
  readonly isOpen: boolean;
  readonly selectedSceneId: string | null;
  readonly close: () => void;
  readonly open: () => void;
  readonly selectScene: (sceneId: string) => void;
  readonly toggleOpen: () => void;
}

export function useXRMenu({ defaultSceneId, scenes }: UseXRMenuOptions): XRMenuState {
  const firstSceneId = scenes[0]?.id ?? null;
  const preferredSceneId = scenes.find((scene) => scene.id === defaultSceneId)?.id ?? firstSceneId;
  const [isOpen, setOpen] = useState(true);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(preferredSceneId);

  useEffect(() => {
    const selectedSceneExists = scenes.some((scene) => scene.id === selectedSceneId);
    if (!selectedSceneExists) {
      setSelectedSceneId(preferredSceneId);
    }
  }, [preferredSceneId, scenes, selectedSceneId]);

  return useMemo(
    () => ({
      close: () => setOpen(false),
      isOpen,
      open: () => setOpen(true),
      selectScene: (sceneId: string) => {
        if (scenes.some((scene) => scene.id === sceneId)) {
          setSelectedSceneId(sceneId);
        }
      },
      selectedSceneId,
      toggleOpen: () => setOpen((visible) => !visible),
    }),
    [isOpen, scenes, selectedSceneId],
  );
}
