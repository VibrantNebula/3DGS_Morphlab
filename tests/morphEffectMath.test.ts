import { describe, expect, it } from "vitest";
import {
  readFractalRevealCompletion,
  readFractalRevealCoverage,
  readFractalRevealFill,
} from "../src/morphEffects/morphEffectMath";

describe("morphEffectMath", () => {
  it("authors fractal reveal coverage across the whole timeline", () => {
    const samples = [0, 0.1, 0.25, 0.5, 0.75, 1].map(readFractalRevealCoverage);

    expect(samples[0]).toBe(0);
    expect(samples[1]).toBeGreaterThan(0.08);
    expect(samples[2]).toBeCloseTo(0.28);
    expect(samples[3]).toBeGreaterThan(0.45);
    expect(samples[3]).toBeLessThan(0.6);
    expect(samples[4]).toBeGreaterThan(0.7);
    expect(samples[4]).toBeLessThan(0.8);
    expect(samples[5]).toBe(1);
    expect(samples).toEqual([...samples].sort((a, b) => a - b));
  });

  it("keeps broad fill and forced completion late", () => {
    expect(readFractalRevealFill(0.25)).toBe(0);
    expect(readFractalRevealFill(0.5)).toBeGreaterThan(0.15);
    expect(readFractalRevealFill(0.75)).toBeGreaterThan(0.75);
    expect(readFractalRevealCompletion(0.95)).toBe(0);
    expect(readFractalRevealCompletion(0.98)).toBeCloseTo(0.5);
    expect(readFractalRevealCompletion(1)).toBe(1);
  });
});
