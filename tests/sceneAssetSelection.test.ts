import { describe, expect, it } from "vitest";
import { readSceneAssetMode, selectSceneAssetUrl } from "../src/services/sceneAssetSelection";
import type { SceneDefinition } from "../src/types/scene";

const scene = {
  assets: {
    colliderUrl: "",
    highResolutionUrl: "/scene-hr.spz",
    lowResolutionUrl: "/scene-lr.spz",
    panoUrl: "",
    promptUrl: "",
    sourcePageUrl: "",
  },
  format: "spz",
  sourceUrl: "/scene.rad",
} as SceneDefinition;

describe("scene asset selection", () => {
  it("reports the asset that the renderer actually selects", () => {
    const defaults = { forceHighResolution: false, forceLowResolution: false };
    expect(selectSceneAssetUrl(scene, defaults)).toBe("/scene-lr.spz");
    expect(readSceneAssetMode(scene, defaults)).toBe("LR");
    expect(readSceneAssetMode(scene, { ...defaults, forceHighResolution: true })).toBe("HR");
  });

  it("recognizes explicit RAD and imported PLY assets", () => {
    const radScene = {
      ...scene,
      assets: { ...scene.assets, lowResolutionUrl: "/scene.rad" },
    };
    const plyScene = { ...scene, format: "ply", sourceUrl: "blob:imported" } as SceneDefinition;
    const defaults = { forceHighResolution: false, forceLowResolution: false };

    expect(readSceneAssetMode(radScene, defaults)).toBe("RAD");
    expect(readSceneAssetMode(plyScene, defaults)).toBe("PLY");
  });

  it("uses the lightweight morph asset for the mobile balanced mode", () => {
    const mobileScene = {
      ...scene,
      assets: {
        ...scene.assets,
        lowResolutionUrl: "/scene.rad",
        morphLowResolutionUrl: "/scene-mobile.spz",
      },
    };

    expect(
      selectSceneAssetUrl(mobileScene, {
        forceHighResolution: false,
        forceLowResolution: true,
      }),
    ).toBe("/scene-mobile.spz");
  });
});
