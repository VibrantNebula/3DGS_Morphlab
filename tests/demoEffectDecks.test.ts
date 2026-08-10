import { describe, expect, it } from "vitest";
import { DEMO_MORPH_EFFECTS, readDemoEffectLabel } from "../src/demo/demoEffectDecks";

describe("demo effect decks", () => {
  it("uses the curated five-effect morph deck for Fractal Reveal and Idle Morph demos", () => {
    expect(DEMO_MORPH_EFFECTS).toEqual([
      "girihTiles",
      "chrysanthemumTunnel",
      "domainWarp",
      "domainMelt",
      "orbitTrapMandala",
    ]);
    expect(DEMO_MORPH_EFFECTS.map(readDemoEffectLabel)).toEqual([
      "Girih Tiles Reveal",
      "Radial Bloom Tunnel Reveal",
      "Domain Warp Reveal",
      "Domain Melt Reveal",
      "Orbit Trap Mandala Reveal",
    ]);
  });
});
