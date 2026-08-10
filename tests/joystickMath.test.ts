import { describe, expect, it } from "vitest";
import { normalizeJoystick } from "../src/input/joystickMath";

describe("normalizeJoystick", () => {
  it("returns an idle vector inside the deadzone", () => {
    expect(normalizeJoystick(51, 51, 50, 50, 40)).toEqual({ x: 0, y: 0 });
  });

  it("normalizes and clamps pointer distance", () => {
    expect(normalizeJoystick(150, 50, 50, 50, 40)).toEqual({ x: 1, y: 0 });
  });

  it("preserves diagonal direction", () => {
    const vector = normalizeJoystick(75, 75, 50, 50, 50, 0);
    expect(vector.x).toBeCloseTo(0.5);
    expect(vector.y).toBeCloseTo(0.5);
  });
});
