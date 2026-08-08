import { ExternalSnapshotStore, useExternalSnapshot } from "../services/ExternalSnapshotStore";
import { INITIAL_PERFORMANCE_SNAPSHOT } from "./performanceDefaults";
import type { PerformanceSnapshot } from "./performanceTypes";

export class PerformanceSnapshotStore extends ExternalSnapshotStore<PerformanceSnapshot> {
  constructor() {
    super(INITIAL_PERFORMANCE_SNAPSHOT);
  }
}

export function usePerformanceSnapshot(store: PerformanceSnapshotStore): PerformanceSnapshot {
  return useExternalSnapshot(store);
}
