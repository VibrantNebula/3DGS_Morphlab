import { afterEach, describe, expect, it, vi } from "vitest";
import { SceneReadinessCoordinator } from "../src/rendering/SceneReadinessCoordinator";

afterEach(() => {
  vi.useRealTimers();
});

describe("SceneReadinessCoordinator", () => {
  it("resolves all pending consumers when the scene becomes ready", async () => {
    const coordinator = new SceneReadinessCoordinator();
    const first = coordinator.waitForNextReady(1_000);
    const second = coordinator.waitForNextReady(1_000);

    coordinator.markReady();

    await expect(first).resolves.toBeUndefined();
    await expect(second).resolves.toBeUndefined();
  });

  it("rejects pending consumers when scene loading fails", async () => {
    const coordinator = new SceneReadinessCoordinator();
    const ready = coordinator.waitForNextReady(1_000);

    coordinator.markFailed("Asset unavailable.");

    await expect(ready).rejects.toThrow("Asset unavailable.");
  });

  it("rejects instead of silently succeeding after a timeout", async () => {
    vi.useFakeTimers();
    const coordinator = new SceneReadinessCoordinator();
    const ready = coordinator.waitForNextReady(500);
    const rejection = expect(ready).rejects.toThrow("Scene did not become ready within 500 ms.");

    await vi.advanceTimersByTimeAsync(500);

    await rejection;
  });
});
