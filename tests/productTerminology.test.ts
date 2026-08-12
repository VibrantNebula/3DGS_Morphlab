import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PRODUCT_TERMS } from "../src/ui/productTerminology";

const ROOT = process.cwd();
const SCAN_ROOTS = ["src", "docs", "README.md", "public"];
const IGNORED_DIRS = new Set(["coverage", "dist", "node_modules"]);

describe("product terminology", () => {
  it("defines the canonical reveal and morph vocabulary", () => {
    expect(PRODUCT_TERMS.audioReactivity).toBe("Audio Reactivity");
    expect(PRODUCT_TERMS.displacementReveals).toBe("Displacement Reveals");
    expect(PRODUCT_TERMS.displacementReveal).toBe("Displacement Reveal");
    expect(PRODUCT_TERMS.continuousDisplacement).toBe("Continuous Displacement");
    expect(PRODUCT_TERMS.fractalReveals).toBe("Fractal Reveals");
    expect(PRODUCT_TERMS.fractalReveal).toBe("Fractal Reveal");
    expect(PRODUCT_TERMS.fractalDisplacementReveal).toBe("Fractal + Displacement Reveal");
    expect(PRODUCT_TERMS.morphEffects).toBe("Morph Effects");
    expect(PRODUCT_TERMS.idleMorph).toBe("Idle Morph");
    expect(PRODUCT_TERMS.idleFractals).toBe("Idle Fractals");
    expect(PRODUCT_TERMS.morphPlayback).toBe("Morph Playback");
    expect(PRODUCT_TERMS.sceneToSceneMorph).toBe("Scene to Scene Morph");
  });

  it("does not expose deprecated reveal labels", () => {
    const deprecatedLabels = ["Morph Reveal", "Black Reveal"];
    const matches = readProjectTextFiles()
      .filter((file) => !file.endsWith("tests/productTerminology.test.ts"))
      .flatMap((file) =>
        readFileSync(file, "utf8")
          .split("\n")
          .map((line, index) => ({ file, index: index + 1, line }))
          .filter(({ line }) => deprecatedLabels.some((label) => line.includes(label))),
      );

    expect(matches).toEqual([]);
  });
});

function readProjectTextFiles(): readonly string[] {
  return SCAN_ROOTS.flatMap((root) => walk(join(ROOT, root)));
}

function walk(path: string): readonly string[] {
  const stats = statSync(path);
  if (stats.isFile()) {
    return isTextFile(path) ? [path] : [];
  }

  return readdirSync(path).flatMap((entry) => {
    if (IGNORED_DIRS.has(entry)) {
      return [];
    }
    return walk(join(path, entry));
  });
}

function isTextFile(path: string): boolean {
  return /\.(css|html|md|ts|tsx|json)$/.test(path);
}
