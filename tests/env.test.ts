import { describe, expect, it } from "vitest";
import { readAppEnvironment } from "../src/config/env";

describe("readAppEnvironment", () => {
  it("uses defaults when optional env values are absent", () => {
    const environment = readAppEnvironment({} as ImportMetaEnv);
    expect(environment.appName).toBe("Splat Morph Lab");
    expect(environment.appVersion).toMatch(/^\d+\.\d+\.\d+/);
    expect(environment.sceneCatalogUrl).toBe("/config/scenes.json");
    expect(environment.defaultSceneId).toBeNull();
    expect(environment.hmdTestItems).toHaveLength(3);
  });

  it("trims configured values while keeping package metadata as the version source", () => {
    const environment = readAppEnvironment({
      VITE_APP_NAME: "  Custom Lab  ",
      VITE_APP_VERSION: " 9.9.9 ",
      VITE_SCENE_CATALOG_URL: " /catalog.json ",
      VITE_DEFAULT_SCENE_ID: " scene-1 ",
      VITE_HMD_TEST_ITEMS: " Check one | Check two ",
    } as unknown as ImportMetaEnv);

    expect(environment.appName).toBe("Custom Lab");
    expect(environment.appVersion).toMatch(/^\d+\.\d+\.\d+/);
    expect(environment.appVersion).not.toBe("9.9.9");
    expect(environment.sceneCatalogUrl).toBe("/catalog.json");
    expect(environment.defaultSceneId).toBe("scene-1");
    expect(environment.hmdTestItems).toEqual(["Check one", "Check two"]);
  });
});
