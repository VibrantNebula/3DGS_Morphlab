import { describe, expect, it } from "vitest";
import { SceneCatalogError, parseSceneCatalog } from "../src/services/sceneCatalogService";

const validCatalog = {
  scenes: [
    {
      id: "room-a",
      label: "Room A",
      sourceUrl: "https://example.invalid/room-a.rad",
      format: "rad",
      paged: true,
      lod: true,
      backgroundColor: "#101214",
      transform: {
        position: [0, 0, 0],
        rotationQuaternion: [0, 0, 0, 1],
        uniformScale: 1,
      },
      camera: {
        position: [0, 1.6, 0],
        rotationQuaternion: [0, 0, 0, 1],
      },
      assets: {
        colliderUrl: "https://example.invalid/room-a-collider.glb",
        highResolutionUrl: "https://example.invalid/room-a-hr.spz",
        lowResolutionUrl: "https://example.invalid/room-a-lr.spz",
        panoUrl: "https://example.invalid/room-a-pano.png",
        promptUrl: "https://example.invalid/room-a-prompt.jpg",
        sourcePageUrl: "https://worldlabs.ai/",
      },
    },
  ],
};

describe("parseSceneCatalog", () => {
  it("parses a valid scene catalog", () => {
    const catalog = parseSceneCatalog(validCatalog);
    expect(catalog.scenes).toHaveLength(1);
    expect(catalog.scenes[0]?.id).toBe("room-a");
  });

  it("rejects duplicate scene ids", () => {
    expect(() =>
      parseSceneCatalog({
        scenes: [...validCatalog.scenes, { ...validCatalog.scenes[0] }],
      }),
    ).toThrow(SceneCatalogError);
  });

  it("rejects unsupported formats", () => {
    expect(() =>
      parseSceneCatalog({
        scenes: [{ ...validCatalog.scenes[0], format: "obj" }],
      }),
    ).toThrow('Unsupported splat format "obj".');
  });
});
