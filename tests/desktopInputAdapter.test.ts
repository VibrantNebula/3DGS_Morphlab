import { describe, expect, it } from "vitest";
import { shouldIgnoreKeyboardTarget } from "../src/input/DesktopInputAdapter";

describe("desktop keyboard target policy", () => {
  it.each(["range", "number", "checkbox"])(
    "keeps movement active after using a %s input",
    (inputType) => {
      expect(
        shouldIgnoreKeyboardTarget({ inputType, isContentEditable: false, tagName: "INPUT" }),
      ).toBe(false);
    },
  );

  it.each(["BUTTON", "SELECT"])("keeps movement active after using a %s", (tagName) => {
    expect(shouldIgnoreKeyboardTarget({ inputType: "", isContentEditable: false, tagName })).toBe(
      false,
    );
  });

  it.each(["text", "search", "email", "password", "tel", "url"])(
    "protects typing in a %s input",
    (inputType) => {
      expect(
        shouldIgnoreKeyboardTarget({ inputType, isContentEditable: false, tagName: "INPUT" }),
      ).toBe(true);
    },
  );

  it("protects textareas and content-editable elements", () => {
    expect(
      shouldIgnoreKeyboardTarget({ inputType: "", isContentEditable: false, tagName: "TEXTAREA" }),
    ).toBe(true);
    expect(
      shouldIgnoreKeyboardTarget({ inputType: "", isContentEditable: true, tagName: "DIV" }),
    ).toBe(true);
  });
});
