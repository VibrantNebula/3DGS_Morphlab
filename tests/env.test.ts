import { describe, expect, it } from "vitest";
import { readAppEnvironment } from "../src/config/env";

describe("readAppEnvironment", () => {
  it("uses defaults when optional env values are absent", () => {
    const environment = readAppEnvironment({} as ImportMetaEnv);
    expect(environment.appName).toBe("Morph Lab");
    expect(environment.sceneCatalogUrl).toBe("/config/scenes.json");
    expect(environment.defaultSceneId).toBeNull();
  });

  it("trims configured values", () => {
    const environment = readAppEnvironment({
      VITE_APP_NAME: "  Custom Lab  ",
      VITE_APP_VERSION: " 9.9.9 ",
      VITE_SCENE_CATALOG_URL: " /catalog.json ",
      VITE_DEFAULT_SCENE_ID: " scene-1 ",
    } as unknown as ImportMetaEnv);

    expect(environment.appName).toBe("Custom Lab");
    expect(environment.appVersion).toBe("9.9.9");
    expect(environment.sceneCatalogUrl).toBe("/catalog.json");
    expect(environment.defaultSceneId).toBe("scene-1");
  });
});
