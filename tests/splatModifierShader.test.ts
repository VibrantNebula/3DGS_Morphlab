import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SHADER_SOURCE_PATH = "src/splatEffects/twistSplatModifier.ts";

describe("splat effect modifier shader source", () => {
  it("does not use recursive GLSL calls", () => {
    const source = readFileSync(SHADER_SOURCE_PATH, "utf8");
    const functionBodyStart = source.indexOf("float morphLabArabicStarField");
    const functionBodyEnd = source.indexOf("float morphLabTessellationField", functionBodyStart);
    const arabicStarSource = source.slice(functionBodyStart, functionBodyEnd);
    const recursiveCalls = arabicStarSource.match(/(?<!float\s)morphLabArabicStarField\(/g) ?? [];

    expect(recursiveCalls).toHaveLength(0);
  });

  it("keeps audio effects in splat space with spectrum, ripple, gate, and melt inputs", () => {
    const source = readFileSync(SHADER_SOURCE_PATH, "utf8");

    expect(source).toContain("morphLabSpectrumAt");
    expect(source).toContain("audioDistance * ${inputs.audioRippleFrequency}");
    expect(source).toContain("float audioResponse = smoothstep");
    expect(source).toContain("float gateAlpha = smoothstep");
    expect(source).toContain("${inputs.audioLevels}.x + ${inputs.audioTransient} * 0.45");
    expect(source).toContain("audioResponse * (0.35 + ${inputs.audioTransient} * 1.65)");
    expect(source).toContain("${inputs.audioDebugField} * audioFalloff");
    expect(source).toContain("${outputs.gsplat}.center.y = ${outputs.gsplat}.center.y -");
  });

  it("passes the complete ribbon lattice parameter set from hybrid fields", () => {
    const source = readFileSync(SHADER_SOURCE_PATH, "utf8");
    const hybridStart = source.indexOf("float morphLabRadialRibbonCarpetField");
    const hybridEnd = source.indexOf("float morphLabRegularPolygonStroke", hybridStart);
    const hybridSource = source.slice(hybridStart, hybridEnd);

    expect(hybridSource).toContain("morphLabRibbonLatticeField(");
    expect(hybridSource).toContain("6.0");
    expect(hybridSource).toContain("0.08");
    expect(hybridSource).toContain("0.72");
    expect(hybridSource).toContain("0.42");
  });

  it("links Displacement Reveal opacity to a moving front that settles at completion", () => {
    const source = readFileSync(SHADER_SOURCE_PATH, "utf8");

    expect(source).toContain("else if (${inputs.mode} == 68)");
    expect(source).toContain("float coverage = smoothstep");
    expect(source).toContain("${outputs.gsplat}.rgba.a = ${inputs.gsplat}.rgba.a * coverage");
    expect(source).toContain("float settle = 1.0 - smoothstep(0.78, 1.0, revealProgress)");
  });
});
