import { describe, expect, it } from "vitest";
import {
  DEMO_MORPH_EFFECTS,
  DISPLACEMENT_REVEAL_PATTERNS,
  readDemoEffectLabel,
} from "../src/demo/demoEffectDecks";

describe("demo effect decks", () => {
  it("uses the curated four-effect morph deck for Fractal Reveal and Idle Morph demos", () => {
    expect(DEMO_MORPH_EFFECTS).toEqual([
      "girihTiles",
      "chrysanthemumTunnel",
      "domainWarp",
      "domainMelt",
    ]);
    expect(DEMO_MORPH_EFFECTS.map(readDemoEffectLabel)).toEqual([
      "Girih Tiles Reveal",
      "Radial Bloom Tunnel Reveal",
      "Domain Warp Reveal",
      "Domain Melt Reveal",
    ]);
  });

  it("offers every compatible displacement field to Displacement Reveals", () => {
    expect(DISPLACEMENT_REVEAL_PATTERNS.length).toBeGreaterThan(50);
    expect(new Set(DISPLACEMENT_REVEAL_PATTERNS).size).toBe(DISPLACEMENT_REVEAL_PATTERNS.length);
    expect(DISPLACEMENT_REVEAL_PATTERNS).toContain("girihTiles");
    expect(DISPLACEMENT_REVEAL_PATTERNS).toContain("orbitTrapMandala");
    expect(DISPLACEMENT_REVEAL_PATTERNS).not.toContain("twist");
    expect(DISPLACEMENT_REVEAL_PATTERNS).not.toContain("volumetricKaleidoscope");
  });
});
