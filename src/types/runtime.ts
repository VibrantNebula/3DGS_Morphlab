import type { SceneDefinition } from "./scene";

export type RuntimePhase = "booting" | "ready" | "loading-scene" | "error";

export interface RuntimeState {
  readonly phase: RuntimePhase;
  readonly scenes: readonly SceneDefinition[];
  readonly activeSceneId: string | null;
  readonly xrSupported: boolean | null;
  readonly xrMenuVisible: boolean;
  readonly statusMessage: string;
}

export type RuntimeStateListener = (state: RuntimeState) => void;
