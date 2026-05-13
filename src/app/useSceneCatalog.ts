import { useEffect, useState } from "react";
import { SceneCatalogService } from "../services/sceneCatalogService";
import type { SceneDefinition } from "../types/scene";

export interface SceneCatalogState {
  readonly errorMessage: string | null;
  readonly isLoading: boolean;
  readonly scenes: readonly SceneDefinition[];
}

export function useSceneCatalog(catalogUrl: string): SceneCatalogState {
  const [state, setState] = useState<SceneCatalogState>({
    errorMessage: null,
    isLoading: true,
    scenes: [],
  });

  useEffect(() => {
    let active = true;
    const service = new SceneCatalogService();
    setState({ errorMessage: null, isLoading: true, scenes: [] });

    void service
      .load(catalogUrl)
      .then((catalog) => {
        if (active) {
          setState({ errorMessage: null, isLoading: false, scenes: catalog.scenes });
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        setState({
          errorMessage: error instanceof Error ? error.message : "Scene catalog failed to load.",
          isLoading: false,
          scenes: [],
        });
      });

    return () => {
      active = false;
    };
  }, [catalogUrl]);

  return state;
}
