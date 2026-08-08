import { useSyncExternalStore } from "react";
import { INITIAL_PERFORMANCE_SNAPSHOT } from "./performanceDefaults";
import type { PerformanceSnapshot } from "./performanceTypes";

export class PerformanceSnapshotStore {
  private readonly listeners = new Set<() => void>();
  private snapshot: PerformanceSnapshot = INITIAL_PERFORMANCE_SNAPSHOT;

  readonly getSnapshot = (): PerformanceSnapshot => this.snapshot;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly update = (snapshot: PerformanceSnapshot): void => {
    this.snapshot = snapshot;
    for (const listener of this.listeners) {
      listener();
    }
  };
}

export function usePerformanceSnapshot(store: PerformanceSnapshotStore): PerformanceSnapshot {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}
