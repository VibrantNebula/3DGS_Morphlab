import { describe, expect, it } from "vitest";
import { shouldStartCinematicPreviewFromKeyboard } from "../src/camera/cameraEditorShortcuts";

describe("camera editor shortcuts", () => {
  it("starts preview from spacebar when the cinematic editor can preview", () => {
    expect(
      shouldStartCinematicPreviewFromKeyboard({
        canPreview: true,
        code: "Space",
        target: null,
      }),
    ).toBe(true);
  });

  it("ignores spacebar when an editable control has focus", () => {
    for (const tagName of ["input", "select", "textarea", "button"]) {
      expect(
        shouldStartCinematicPreviewFromKeyboard({
          canPreview: true,
          code: "Space",
          target: { tagName },
        }),
      ).toBe(false);
    }
    expect(
      shouldStartCinematicPreviewFromKeyboard({
        canPreview: true,
        code: "Space",
        target: { isContentEditable: true, tagName: "div" },
      }),
    ).toBe(false);
  });

  it("does not map unrelated keys or unavailable previews", () => {
    expect(
      shouldStartCinematicPreviewFromKeyboard({
        canPreview: true,
        code: "Enter",
        target: null,
      }),
    ).toBe(false);
    expect(
      shouldStartCinematicPreviewFromKeyboard({
        canPreview: false,
        code: "Space",
        target: null,
      }),
    ).toBe(false);
  });
});
