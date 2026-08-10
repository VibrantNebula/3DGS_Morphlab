import { describe, expect, it } from "vitest";
import { mapTouchLookToCamera, normalizeJoystick } from "../src/input/joystickMath";

describe("mapTouchLookToCamera", () => {
  it("maps left and up touch input to the camera's yaw and pitch conventions", () => {
    expect(mapTouchLookToCamera({ x: -0.8, y: -0.6 })).toEqual({ x: 0.8, y: 0.6 });
  });

  it("maps right and down touch input to the camera's yaw and pitch conventions", () => {
    expect(mapTouchLookToCamera({ x: 0.8, y: 0.6 })).toEqual({ x: -0.8, y: -0.6 });
  });
});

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
