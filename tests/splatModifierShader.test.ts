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
});
