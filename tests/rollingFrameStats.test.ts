import { describe, expect, it } from "vitest";
import { RollingFrameStats } from "../src/performance/rollingFrameStats";

describe("RollingFrameStats", () => {
  it("reports live and duration-weighted average FPS", () => {
    const stats = new RollingFrameStats(30_000);

    stats.record(16, 0.016);
    stats.record(49, 0.033);

    expect(stats.liveFps).toBeCloseTo(30.303, 3);
    expect(stats.averageFps).toBeCloseTo(40.816, 3);
  });

  it("evicts samples outside the rolling window", () => {
    const stats = new RollingFrameStats(1000);

    stats.record(0, 0.01);
    stats.record(500, 0.02);
    stats.record(1501, 0.04);

    expect(stats.averageFps).toBe(25);
  });

  it("stays bounded by the configured capacity", () => {
    const stats = new RollingFrameStats(30_000, 2);

    stats.record(10, 0.01);
    stats.record(20, 0.02);
    stats.record(30, 0.04);

    expect(stats.averageFps).toBeCloseTo(33.333, 3);
  });

  it("ignores invalid frame samples", () => {
    const stats = new RollingFrameStats(30_000);

    stats.record(10, 0);
    stats.record(Number.NaN, 0.016);

    expect(stats.liveFps).toBe(0);
    expect(stats.averageFps).toBe(0);
  });
});
