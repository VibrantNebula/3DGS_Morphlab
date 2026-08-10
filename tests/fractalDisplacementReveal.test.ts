import { describe, expect, it } from "vitest";
import {
  EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL,
  readExperimentalFractalDisplacementEnvelope,
} from "../src/experimental/fractalDisplacementReveal";

describe("experimental fractal displacement reveal", () => {
  it("is isolated behind one removable experiment flag", () => {
    expect(EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL.enabled).toBe(true);
    expect(EXPERIMENTAL_FRACTAL_DISPLACEMENT_REVEAL.label).toContain("Experimental");
  });

  it("starts and ends settled while displacing the active fractal edge", () => {
    expect(readExperimentalFractalDisplacementEnvelope(0, 1)).toBe(0);
    expect(readExperimentalFractalDisplacementEnvelope(0.5, 1)).toBeGreaterThan(0.9);
    expect(readExperimentalFractalDisplacementEnvelope(1, 1)).toBe(0);
    expect(readExperimentalFractalDisplacementEnvelope(0.5, 0)).toBe(0);
  });
});
