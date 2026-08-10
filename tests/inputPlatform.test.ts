import { describe, expect, it } from "vitest";
import {
  readTouchControlsAvailability,
  readTouchLayoutState,
} from "../src/input/useInputPlatform";

describe("input platform layout", () => {
  it("allows compact layout on narrow desktop without enabling touch controls", () => {
    expect(
      readTouchLayoutState({ coarsePointer: false, maxTouchPoints: 0, width: 760 }),
    ).toBe(true);
    expect(readTouchControlsAvailability({ coarsePointer: false, maxTouchPoints: 0 })).toBe(false);
  });

  it("enables touch controls only for actual touch-capable coarse pointers", () => {
    expect(readTouchLayoutState({ coarsePointer: true, maxTouchPoints: 5, width: 1280 })).toBe(
      true,
    );
    expect(readTouchControlsAvailability({ coarsePointer: true, maxTouchPoints: 5 })).toBe(true);
    expect(readTouchControlsAvailability({ coarsePointer: true, maxTouchPoints: 0 })).toBe(false);
  });
});
