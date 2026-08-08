import { describe, expect, it, vi } from "vitest";
import { INITIAL_PERFORMANCE_SNAPSHOT } from "../src/performance/performanceDefaults";
import { PerformanceSnapshotStore } from "../src/performance/performanceSnapshotStore";

describe("PerformanceSnapshotStore", () => {
  it("publishes snapshots without requiring application-root state", () => {
    const store = new PerformanceSnapshotStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    const snapshot = { ...INITIAL_PERFORMANCE_SNAPSHOT, fps: 72 };

    store.update(snapshot);

    expect(store.getSnapshot()).toBe(snapshot);
    expect(listener).toHaveBeenCalledOnce();

    unsubscribe();
    store.update({ ...snapshot, fps: 90 });
    expect(listener).toHaveBeenCalledOnce();
  });
});
