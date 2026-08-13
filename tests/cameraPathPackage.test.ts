import { describe, expect, it } from "vitest";
import {
  createCameraPathDocument,
  createCameraPathZip,
  parseCameraPathDocument,
  serializeCameraPathDocument,
} from "../src/camera/cameraPathPackage";
import type { CameraPathClip, CameraPathVideoExportResult } from "../src/camera/cameraPathTypes";
import { cloneDefaultMorphEffectSettings } from "../src/morphEffects/morphEffectMath";

const SAMPLE_CLIP: CameraPathClip = {
  durationSeconds: 6,
  effectClips: [
    {
      endTimeSeconds: 6,
      id: "reveal",
      keyframes: [
        {
          id: "reveal-start",
          snapshot: {
            morph: {
              ...cloneDefaultMorphEffectSettings(),
              enabled: true,
              progress: 0,
              sourceMode: "black",
              targetSceneId: "scene-a",
            },
            sceneAId: "scene-a",
            sceneBId: "scene-a",
            splat: null,
          },
          timeSeconds: 0,
        },
      ],
      kind: "fractalReveal",
      startTimeSeconds: 0,
    },
  ],
  exportSettings: {
    preferHighQualitySplats: true,
    videoBitsPerSecond: 30_000_000,
  },
  fps: 30,
  keyframes: [
    {
      fovDegrees: 75,
      id: "start",
      pitchDegrees: 0,
      position: { x: 0, y: 1, z: 2 },
      rampToNext: "continuous",
      rollDegrees: 0,
      timeSeconds: 0,
      yawDegrees: 0,
    },
    {
      fovDegrees: 68,
      id: "end",
      pitchDegrees: -5,
      position: { x: 2, y: 1.5, z: 4 },
      rampToNext: "continuous",
      rollDegrees: 0,
      timeSeconds: 6,
      yawDegrees: 25,
    },
  ],
  output: {
    aspectRatio: "9:16",
    guides: {
      centerCrossEnabled: true,
      dimOutsideFrame: true,
      enabled: true,
      thirdsEnabled: true,
    },
    height: 1920,
    resolution: "1080p",
    width: 1080,
  },
  pathSmoothness: 0.65,
};

describe("cameraPathPackage", () => {
  it("serializes and parses a camera path document", () => {
    const document = createCameraPathDocument(SAMPLE_CLIP);
    const parsed = parseCameraPathDocument(JSON.parse(serializeCameraPathDocument(document)));

    expect(parsed.app).toBe("Morph Lab");
    expect(parsed.schemaVersion).toBe(3);
    expect(parsed.clip.output.aspectRatio).toBe("9:16");
    expect(parsed.clip.exportSettings.videoBitsPerSecond).toBe(30_000_000);
    expect(parsed.clip.pathSmoothness).toBe(0.65);
    expect(parsed.clip.keyframes).toHaveLength(2);
    expect(parsed.clip.effectClips[0]?.kind).toBe("fractalReveal");
    expect(parsed.clip.effectClips[0]?.keyframes[0]?.snapshot.morph?.sourceMode).toBe("black");
  });

  it("migrates schema 1 look-at targets to explicit yaw and pitch", () => {
    const legacy = JSON.parse(serializeCameraPathDocument(createCameraPathDocument(SAMPLE_CLIP)));
    legacy.schemaVersion = 1;
    legacy.clip.keyframes = [
      {
        fovDegrees: 75,
        id: "legacy",
        position: { x: 0, y: 0, z: 0 },
        rampToNext: "continuous",
        rollDegrees: 0,
        target: { x: 5, y: 0, z: 0 },
        timeSeconds: 1,
      },
    ];

    const parsed = parseCameraPathDocument(legacy);

    expect(parsed.schemaVersion).toBe(3);
    expect(parsed.clip.effectClips).toEqual([]);
    expect(parsed.clip.pathSmoothness).toBe(0.65);
    expect(parsed.clip.keyframes[0]?.yawDegrees).toBeCloseTo(90);
    expect(parsed.clip.keyframes[0]?.pitchDegrees).toBeCloseTo(0);
  });

  it("defaults imported paths without smoothing metadata to a fully smooth path", () => {
    const document = JSON.parse(serializeCameraPathDocument(createCameraPathDocument(SAMPLE_CLIP)));
    document.clip.pathSmoothness = undefined;

    expect(parseCameraPathDocument(document).clip.pathSmoothness).toBe(1);
  });

  it("packages MP4 bytes and path JSON as a ZIP download", async () => {
    const video: CameraPathVideoExportResult = {
      blob: new Blob([new Uint8Array([1, 2, 3, 4])], { type: "video/mp4" }),
      fileName: "morph-lab-camera-path-1080x1920-123.mp4",
      mimeType: "video/mp4",
    };

    const result = await createCameraPathZip({ clip: SAMPLE_CLIP, video });
    const response = await fetch(result.objectUrl);
    const bytes = new Uint8Array(await response.arrayBuffer());
    URL.revokeObjectURL(result.objectUrl);

    expect(result.fileName).toBe("morph-lab-camera-path-1080x1920-123.zip");
    expect(result.mimeType).toBe("application/zip");
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe("PK\u0003\u0004");
    expect(String.fromCharCode(...bytes.slice(-22, -18))).toBe("PK\u0005\u0006");
  });

  it("packages fallback video formats with ZIP filenames", async () => {
    const video: CameraPathVideoExportResult = {
      blob: new Blob([new Uint8Array([5, 6, 7, 8])], { type: "video/webm" }),
      fileName: "morph-lab-camera-path-1080x1920-123.webm",
      mimeType: "video/webm",
    };

    const result = await createCameraPathZip({ clip: SAMPLE_CLIP, video });
    URL.revokeObjectURL(result.objectUrl);

    expect(result.fileName).toBe("morph-lab-camera-path-1080x1920-123.zip");
  });
});
