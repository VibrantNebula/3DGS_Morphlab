import { describe, expect, it } from "vitest";
import {
  ALL_DEMO_MORPH_EFFECTS,
  CURATED_DEMO_DISPLACEMENT_EFFECTS,
  CURATED_DISPLACEMENT_REVEAL_PATTERNS,
  DEMO_DISPLACEMENT_EFFECTS,
  DEMO_MORPH_EFFECTS,
  DISPLACEMENT_REVEAL_PATTERNS,
  readDemoEffectLabel,
  readMorphDemoEffectLabel,
} from "../src/demo/demoEffectDecks";

describe("demo effect decks", () => {
  it("uses the curated four-effect morph deck for Fractal Reveal and Idle Morph demos", () => {
    expect(DEMO_MORPH_EFFECTS).toEqual([
      "girihTiles",
      "chrysanthemumTunnel",
      "domainWarp",
      "domainMelt",
    ]);
    expect(DEMO_MORPH_EFFECTS.map(readMorphDemoEffectLabel)).toEqual([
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

  it("keeps curated demo decks visible while exposing every implemented fractal mask", () => {
    expect(ALL_DEMO_MORPH_EFFECTS.length).toBe(69);
    expect(new Set(ALL_DEMO_MORPH_EFFECTS).size).toBe(ALL_DEMO_MORPH_EFFECTS.length);
    expect(DEMO_MORPH_EFFECTS.every((mode) => ALL_DEMO_MORPH_EFFECTS.includes(mode))).toBe(true);
    expect(ALL_DEMO_MORPH_EFFECTS).toContain("orbitTrapMandala");
    expect(ALL_DEMO_MORPH_EFFECTS).toContain("moebiusBloomLattice");
    expect(ALL_DEMO_MORPH_EFFECTS).not.toContain("radial");
    expect(readMorphDemoEffectLabel("flowerOfLife")).toBe("Flower of Life Reveal");
    expect(readDemoEffectLabel("orbitTrapMandala")).toBe("Orbit Trap Mandala");
  });

  it("keeps curated displacement choices inside their complete compatible libraries", () => {
    expect(DEMO_DISPLACEMENT_EFFECTS.length).toBeGreaterThan(50);
    expect(
      CURATED_DEMO_DISPLACEMENT_EFFECTS.every((mode) => DEMO_DISPLACEMENT_EFFECTS.includes(mode)),
    ).toBe(true);
    expect(
      CURATED_DISPLACEMENT_REVEAL_PATTERNS.every((mode) =>
        DISPLACEMENT_REVEAL_PATTERNS.includes(mode),
      ),
    ).toBe(true);
  });
});
