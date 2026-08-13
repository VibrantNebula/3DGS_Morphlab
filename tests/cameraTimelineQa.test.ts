import { type Camera, Euler, PerspectiveCamera } from "three";
import { describe, expect, it } from "vitest";
import { interpolateCameraPath } from "../src/camera/cameraPathMath";
import type { CameraKeyframe, CameraPathClip } from "../src/camera/cameraPathTypes";
import { readAspectRatioQaMatrix, runCameraTimelineQaProtocol } from "../src/qa/cameraTimelineQa";

describe("camera timeline QA protocol", () => {
  it("runs deterministic authoring, update, playback, and output checks", () => {
    const controller = new FakeCameraController();
    const report = runCameraTimelineQaProtocol({
      controller,
      durationSeconds: 6,
      fps: 30,
      seed: 2026,
    });

    expect(report.status).toBe("pass");
    expect(report.insertedKeyframes).toHaveLength(4);
    expect(report.insertedKeyframes.map((keyframe) => keyframe.timeSeconds)).toEqual([
      0, 1.4, 3.1, 6,
    ]);
    expect(report.updatedKeyframe.id).toBe("qa-2");
    expect(report.playbackSamples.every((sample) => sample.status === "pass")).toBe(true);
    expect(report.aspectRatios.every((sample) => sample.status === "pass")).toBe(true);
  });

  it("covers every supported output aspect and resolution pair", () => {
    const matrix = readAspectRatioQaMatrix();

    expect(matrix).toHaveLength(24);
    expect(matrix.map((entry) => `${entry.aspectRatio}/${entry.resolution}`)).toContain("4:5/4k");
    expect(matrix.map((entry) => `${entry.aspectRatio}/${entry.resolution}`)).toContain("4:3/720p");
    expect(matrix.map((entry) => `${entry.aspectRatio}/${entry.resolution}`)).toContain(
      "9:16/480p",
    );
  });
});

class FakeCameraController {
  readonly camera = new PerspectiveCamera(75, 16 / 9, 0.01, 1000);

  applyFrame(clip: CameraPathClip, timeSeconds: number) {
    const frame = interpolateCameraPath(clip.keyframes, timeSeconds, clip.pathSmoothness);
    if (!frame) return;
    applyKeyframeToCamera(this.camera, {
      ...frame,
      id: "interpolated",
      rampToNext: "continuous",
      timeSeconds,
    });
  }

  captureCurrentKeyframe(timeSeconds: number): CameraKeyframe {
    const rotation = new Euler().setFromQuaternion(this.camera.quaternion, "YXZ");
    return {
      fovDegrees: this.camera.fov,
      id: "captured",
      pitchDegrees: radiansToDegrees(rotation.x),
      position: {
        x: this.camera.position.x,
        y: this.camera.position.y,
        z: this.camera.position.z,
      },
      rampToNext: "continuous",
      rollDegrees: radiansToDegrees(rotation.z),
      timeSeconds,
      yawDegrees: -radiansToDegrees(rotation.y),
    };
  }
}

function applyKeyframeToCamera(camera: Camera, keyframe: CameraKeyframe) {
  camera.position.set(keyframe.position.x, keyframe.position.y, keyframe.position.z);
  camera.rotation.set(
    degreesToRadians(keyframe.pitchDegrees),
    -degreesToRadians(keyframe.yawDegrees),
    degreesToRadians(keyframe.rollDegrees),
    "YXZ",
  );
  if (camera instanceof PerspectiveCamera) {
    camera.fov = keyframe.fovDegrees;
    camera.updateProjectionMatrix();
  }
}

function degreesToRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function radiansToDegrees(value: number): number {
  return (value * 180) / Math.PI;
}
