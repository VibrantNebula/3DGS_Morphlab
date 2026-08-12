import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  DISPLACEMENT_REVEAL_SHADER_ALIASES,
  MORPH_FRACTAL_CONTRACTS,
  MORPH_MASK_SHADER_MODES,
  SPLAT_EFFECT_SHADER_MODES,
  readDisplacementRevealShaderMode,
  readMorphMaskShaderMode,
  readSplatEffectShaderMode,
} from "../src/fractal/effectRegistry";
import {
  COSINE_PALETTE_SHADER_CONSTANTS,
  FRACTAL_PARAMETER_CONTRACTS,
  cosinePalette,
  readFractalRevealProgress,
  sampleGearyTilesField,
  sampleRibbonLatticeField,
} from "../src/fractal/referenceMath";
import { DISPLACEMENT_REVEAL_SHADER_CONSTANTS } from "../src/splatEffects/splatEffectMath";

describe("renderer-neutral fractal contracts", () => {
  it("keeps every morph shader id unique and stable", () => {
    const ids = Object.values(MORPH_MASK_SHADER_MODES);
    expect(ids).toHaveLength(70);
    expect(new Set(ids).size).toBe(ids.length);
    expect(readMorphMaskShaderMode("domainWarp")).toBe(4);
    expect(readMorphMaskShaderMode("girihTiles")).toBe(8);
    expect(readMorphMaskShaderMode("harmonicKleinBloom")).toBe(69);
    expect(
      MORPH_FRACTAL_CONTRACTS.every((contract) => contract.fieldSemantics === "bounded-density"),
    ).toBe(true);
  });

  it("maps single-scene and displacement reveal modes to the shader dispatch", () => {
    expect(readSplatEffectShaderMode("fractalTruchetMaze")).toBe(7);
    expect(readSplatEffectShaderMode("flowingRibbonLattice")).toBe(18);
    expect(readSplatEffectShaderMode("displacementReveal")).toBe(68);
    expect(readDisplacementRevealShaderMode("girihTiles")).toBe(22);
    expect(readDisplacementRevealShaderMode("domainWarp")).toBe(8);
    expect(readDisplacementRevealShaderMode("orbitTrapMandala")).toBe(67);
    expect(DISPLACEMENT_REVEAL_SHADER_ALIASES.ribbonLattice).toBe(
      SPLAT_EFFECT_SHADER_MODES.flowingRibbonLattice,
    );
  });

  it("keeps flagship CPU references finite and bounded", () => {
    const samples = [
      sampleGearyTilesField([0.12, -0.3, 0.45], 1.4, {
        cellDensity: FRACTAL_PARAMETER_CONTRACTS.cellDensity.default,
        lineWidth: FRACTAL_PARAMETER_CONTRACTS.lineWidth.default,
        revealSharpness: FRACTAL_PARAMETER_CONTRACTS.revealSharpness.default,
        twist: FRACTAL_PARAMETER_CONTRACTS.gearyTwist.default,
      }),
      sampleRibbonLatticeField([-0.32, 0.2, 0.61], 0.8, {
        cellDensity: FRACTAL_PARAMETER_CONTRACTS.ribbonCellDensity.default,
        foldStrength: FRACTAL_PARAMETER_CONTRACTS.foldStrength.default,
        ribbonWidth: FRACTAL_PARAMETER_CONTRACTS.ribbonWidth.default,
        symmetry: FRACTAL_PARAMETER_CONTRACTS.symmetry.default,
        twist: FRACTAL_PARAMETER_CONTRACTS.ribbonTwist.default,
      }),
      ...cosinePalette(0.37),
    ];
    expect(samples.every(Number.isFinite)).toBe(true);
    expect(samples.every((sample) => sample >= 0 && sample <= 1)).toBe(true);
  });

  it("matches the runtime shader's cosine palette at golden sample points", () => {
    expect(COSINE_PALETTE_SHADER_CONSTANTS.phase).toEqual([0.263, 0.416, 0.557]);
    const goldens = [
      [0, [0.459204694215867, 0.068038291403539, 0.031725056625944]],
      [0.125, [0.118778744494224, 0.016499256118811, 0.292812209503486]],
      [0.37, [0.164657211731737, 0.612135380474849, 0.948320518392703]],
    ] as const;
    for (const [input, expected] of goldens) {
      const actual = cosinePalette(input);
      expect(actual[0]).toBeCloseTo(expected[0], 12);
      expect(actual[1]).toBeCloseTo(expected[1], 12);
      expect(actual[2]).toBeCloseTo(expected[2], 12);
    }
  });

  it("preserves authored reveal milestones through the full zero-to-one range", () => {
    expect(readFractalRevealProgress(0)).toEqual({
      coverage: 0,
      fillStage: 0,
      patternThreshold: 0.98,
    });
    expect(readFractalRevealProgress(0.25).coverage).toBeCloseTo(0.28);
    expect(readFractalRevealProgress(0.72).coverage).toBeCloseTo(0.7);
    const completion = readFractalRevealProgress(1);
    expect(completion.coverage).toBe(1);
    expect(completion.fillStage).toBe(1);
    expect(completion.patternThreshold).toBeCloseTo(-0.05);
  });

  it("makes the registries the only TypeScript source of shader integer mappings", () => {
    const morphModifier = readFileSync("src/morphEffects/morphMaskModifier.ts", "utf8");
    const splatModifier = readFileSync("src/splatEffects/twistSplatModifier.ts", "utf8");
    expect(morphModifier).toContain("readMorphMaskShaderMode(settings.maskMode)");
    expect(morphModifier).not.toContain("function readMaskModeIndex");
    expect(splatModifier).toContain("readSplatEffectShaderMode(settings.mode)");
    expect(splatModifier).not.toContain("function readModifierMode");
  });

  it("keeps CPU conformance constants synchronized with the canonical splat shader", () => {
    const shader = readFileSync("src/splatEffects/twistSplatModifier.ts", "utf8").replace(
      /\s+/g,
      " ",
    );
    const palette = COSINE_PALETTE_SHADER_CONSTANTS;
    const reveal = DISPLACEMENT_REVEAL_SHADER_CONSTANTS;
    expect(shader).toContain(`vec3 a = vec3(${palette.offset[0]});`);
    expect(shader).toContain(`vec3 b = vec3(${palette.amplitude[0]});`);
    expect(shader).toContain(`vec3 c = vec3(${palette.frequency[0].toFixed(1)});`);
    expect(shader).toContain(`vec3 d = vec3(${palette.phase.join(", ")});`);
    expect(shader).toContain(`${palette.tau} * (c * t + d)`);
    expect(shader).toContain(`revealP, ${reveal.fieldPhase},`);
    expect(shader).toContain(
      `revealP.y * ${reveal.spatialOrderCoefficients[1]} + revealP.x * ${reveal.spatialOrderCoefficients[0]} - revealP.z * ${Math.abs(reveal.spatialOrderCoefficients[2])}`,
    );
    expect(shader).toContain(`smoothstep(0.0, ${reveal.startupGateEnd}, revealProgress)`);
    expect(shader).toContain(`revealProgress >= ${reveal.completionProgress}`);
    expect(shader).toContain(`revealProgress * ${reveal.offsetPhaseScale}`);
    expect(shader).toContain(
      `1.0 - smoothstep(${reveal.settleStart}, ${reveal.settleEnd.toFixed(1)}, revealProgress)`,
    );
  });
});

describe("fractal portability documentation", () => {
  it("links the actual implementation and states the 3DGS integration hazards", () => {
    const guide = readFileSync("docs/porting-fractal-effects-to-3dgs.md", "utf8");
    for (const requiredText of [
      "src/fractal/effectRegistry.ts",
      "src/fractal/referenceMath.ts",
      "morphLabGearyTilesField",
      "morphLabRibbonLatticeField",
      "restCenter",
      "Opacity semantics",
      "Sorting",
      "Bounds/culling",
      "Naming Crosswalk",
      "Audio stage ordering and portability",
      "p_normalized.y * 4.1 + p_normalized.x * 2.3 - p_normalized.z * 3.2",
      "LLM Modification Checklist",
    ]) {
      expect(guide).toContain(requiredText);
    }
  });

  it("publishes both contributor guides in development and production builds", () => {
    const viteConfig = readFileSync("vite.config.ts", "utf8");
    expect(viteConfig).toContain('"fractal-effects.md"');
    expect(viteConfig).toContain('"porting-fractal-effects-to-3dgs.md"');
    expect(viteConfig).toContain("fileName: `docs/${fileName}`");
  });
});
