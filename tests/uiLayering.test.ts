import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const styles = readFileSync(new URL("../src/app/styles.css", import.meta.url), "utf8");

describe("UI layer ordering", () => {
  it("keeps scene-transition fades below interactive HUD surfaces", () => {
    expect(readZIndex(".demo-fade")).toBeLessThan(readZIndex(".mobile-controls"));
    expect(readZIndex(".demo-fade")).toBeLessThan(readZIndex(".mobile-hud"));
    expect(readZIndex(".demo-fade")).toBeLessThan(readZIndex(".demo-presets"));
    expect(readZIndex(".demo-fade")).toBeLessThan(readZIndex(".help-about"));
    expect(readZIndex(".demo-fade")).toBeLessThan(readZIndex(".desktop-hud"));
  });
});

function readZIndex(selector: string): number {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rules = styles.matchAll(new RegExp(`${escapedSelector}\\s*\\{([^}]*)\\}`, "g"));
  for (const rule of rules) {
    const zIndex = rule[1]?.match(/z-index:\s*(\d+)/)?.[1];
    if (zIndex) return Number(zIndex);
  }
  throw new Error(`No numeric z-index found for ${selector}`);
}
