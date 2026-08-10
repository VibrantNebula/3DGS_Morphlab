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

  it("keeps touch-capable desktop widths out of the mobile layout", () => {
    expect(readTouchLayoutState({ coarsePointer: true, maxTouchPoints: 5, width: 1280 })).toBe(
      false,
    );
    expect(readTouchControlsAvailability({ coarsePointer: true, maxTouchPoints: 5 })).toBe(true);
    expect(readTouchControlsAvailability({ coarsePointer: true, maxTouchPoints: 0 })).toBe(false);
  });
});
