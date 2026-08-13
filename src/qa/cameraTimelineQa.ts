import { insertCameraKeyframeAtPlayhead } from "../camera/cameraPathAuthoring";
import {
  interpolateCameraPath,
  readOutputDimensions,
  sortCameraKeyframes,
} from "../camera/cameraPathMath";
import type {
  CameraKeyframe,
  CameraOutputAspectRatio,
  CameraOutputResolution,
  CameraPathClip,
  CameraPathControllerApi,
} from "../camera/cameraPathTypes";

const ASPECT_RATIOS: readonly CameraOutputAspectRatio[] = [
  "16:9",
  "9:16",
  "1:1",
  "4:5",
  "5:4",
  "4:3",
];
const OUTPUT_RESOLUTIONS: readonly CameraOutputResolution[] = ["4k", "1080p", "720p", "480p"];

export interface CameraTimelineQaReport {
  readonly aspectRatios: readonly CameraAspectQaResult[];
  readonly durationSeconds: number;
  readonly fps: number;
  readonly insertedKeyframes: readonly CameraKeyframe[];
  readonly playbackSamples: readonly CameraPlaybackQaResult[];
  readonly seed: number;
  readonly status: "pass" | "fail";
  readonly updatedKeyframe: CameraKeyframe;
}

export interface CameraAspectQaResult {
  readonly aspectRatio: CameraOutputAspectRatio;
  readonly height: number;
  readonly resolution: CameraOutputResolution;
  readonly status: "pass" | "fail";
  readonly width: number;
}

export interface CameraPlaybackQaResult {
  readonly expected: CameraKeyframe;
  readonly captured: CameraKeyframe;
  readonly status: "pass" | "fail";
  readonly timeSeconds: number;
}

export interface CameraTimelineQaController {
  readonly applyFrame: CameraPathControllerApi["applyFrame"];
  readonly captureCurrentKeyframe: CameraPathControllerApi["captureCurrentKeyframe"];
}

export function runCameraTimelineQaProtocol({
  controller,
  durationSeconds = 6,
  fps = 30,
  seed = 12_345,
}: {
  readonly controller: CameraTimelineQaController;
  readonly durationSeconds?: number;
  readonly fps?: number;
  readonly seed?: number;
}): CameraTimelineQaReport {
  const random = createSeededRandom(seed);
  const times = [0, 1.4, 3.1, durationSeconds].map((value) =>
    snapToFrame(Math.min(durationSeconds, value), fps),
  );
  let keyframes: readonly CameraKeyframe[] = [];

  for (const [index, timeSeconds] of times.entries()) {
    const authoredPose = createRandomKeyframe({
      id: `qa-${index + 1}`,
      random,
      timeSeconds,
    });
    applyPoseToSceneCamera(controller, authoredPose, durationSeconds, fps);
    const captured = controller.captureCurrentKeyframe(timeSeconds);
    const result = insertCameraKeyframeAtPlayhead({
      captured: { ...captured, id: authoredPose.id },
      fps,
      keyframes,
      maxKeyframes: 100,
      playheadTimeSeconds: timeSeconds,
    });
    if (result.kind === "limit") {
      throw new Error("Camera QA could not insert generated keyframes.");
    }
    keyframes = result.keyframes;
  }

  const updateTimeSeconds = times[1] ?? 0;
  const updatedPose = createRandomKeyframe({
    id: "qa-updated",
    random,
    timeSeconds: updateTimeSeconds,
  });
  applyPoseToSceneCamera(controller, updatedPose, durationSeconds, fps);
  const updatedCapture = controller.captureCurrentKeyframe(updateTimeSeconds);
  const update = insertCameraKeyframeAtPlayhead({
    captured: { ...updatedCapture, id: updatedPose.id },
    fps,
    keyframes,
    maxKeyframes: 100,
    playheadTimeSeconds: updateTimeSeconds,
  });
  if (update.kind !== "updated") {
    throw new Error("Camera QA expected the occupied playhead to update an existing keyframe.");
  }
  keyframes = update.keyframes;

  const clip = createQaClip({ durationSeconds, fps, keyframes });
  const playbackTimes = [0, durationSeconds * 0.25, durationSeconds * 0.5, durationSeconds].map(
    (value) => snapToFrame(value, fps),
  );
  const playbackSamples = playbackTimes.map((timeSeconds) => {
    const expectedFrame = interpolateCameraPath(keyframes, timeSeconds);
    if (!expectedFrame) {
      throw new Error("Camera QA could not read an interpolated camera frame.");
    }
    controller.applyFrame(clip, timeSeconds);
    const captured = controller.captureCurrentKeyframe(timeSeconds);
    const expected = { ...captured, ...expectedFrame, id: `expected-${timeSeconds}` };
    return {
      captured,
      expected,
      status: cameraFramesNearlyEqual(expected, captured) ? "pass" : "fail",
      timeSeconds,
    } satisfies CameraPlaybackQaResult;
  });

  const aspectRatios = readAspectRatioQaMatrix();
  const insertedKeyframes = sortCameraKeyframes(keyframes);
  const status =
    insertedKeyframes.length === times.length &&
    playbackSamples.every((sample) => sample.status === "pass") &&
    aspectRatios.every((sample) => sample.status === "pass")
      ? "pass"
      : "fail";

  return {
    aspectRatios,
    durationSeconds,
    fps,
    insertedKeyframes,
    playbackSamples,
    seed,
    status,
    updatedKeyframe: update.keyframe,
  };
}

export function readAspectRatioQaMatrix(): readonly CameraAspectQaResult[] {
  return ASPECT_RATIOS.flatMap((aspectRatio) =>
    OUTPUT_RESOLUTIONS.map((resolution) => {
      const dimensions = readOutputDimensions(aspectRatio, resolution);
      const expectedAspect = readAspectNumber(aspectRatio);
      const measuredAspect = dimensions.width / dimensions.height;
      return {
        aspectRatio,
        height: dimensions.height,
        resolution,
        status:
          dimensions.width % 2 === 0 &&
          dimensions.height % 2 === 0 &&
          Math.abs(measuredAspect - expectedAspect) < 0.002
            ? "pass"
            : "fail",
        width: dimensions.width,
      };
    }),
  );
}

function applyPoseToSceneCamera(
  controller: CameraTimelineQaController,
  pose: CameraKeyframe,
  durationSeconds: number,
  fps: number,
) {
  controller.applyFrame(
    createQaClip({ durationSeconds, fps, keyframes: [pose] }),
    pose.timeSeconds,
  );
}

function createQaClip({
  durationSeconds,
  fps,
  keyframes,
}: {
  readonly durationSeconds: number;
  readonly fps: number;
  readonly keyframes: readonly CameraKeyframe[];
}): CameraPathClip {
  return {
    durationSeconds,
    effectClips: [],
    exportSettings: {
      preferHighQualitySplats: false,
      videoBitsPerSecond: 30_000_000,
    },
    fps,
    keyframes,
    output: {
      aspectRatio: "16:9",
      guides: {
        centerCrossEnabled: true,
        dimOutsideFrame: true,
        enabled: false,
        thirdsEnabled: true,
      },
      height: 1080,
      resolution: "1080p",
      width: 1920,
    },
    pathSmoothness: 1,
  };
}

function createRandomKeyframe({
  id,
  random,
  timeSeconds,
}: {
  readonly id: string;
  readonly random: () => number;
  readonly timeSeconds: number;
}): CameraKeyframe {
  return {
    fovDegrees: round(35 + random() * 55),
    id,
    pitchDegrees: round(-35 + random() * 70),
    position: {
      x: round(-4 + random() * 8),
      y: round(0.4 + random() * 3.6),
      z: round(-5 + random() * 10),
    },
    rampToNext: random() > 0.5 ? "easeInOut" : "continuous",
    rollDegrees: round(-25 + random() * 50),
    timeSeconds,
    yawDegrees: round(-170 + random() * 340),
  };
}

function cameraFramesNearlyEqual(expected: CameraKeyframe, actual: CameraKeyframe): boolean {
  return (
    nearlyEqual(expected.position.x, actual.position.x) &&
    nearlyEqual(expected.position.y, actual.position.y) &&
    nearlyEqual(expected.position.z, actual.position.z) &&
    nearlyEqual(expected.yawDegrees, actual.yawDegrees, 0.08) &&
    nearlyEqual(expected.pitchDegrees, actual.pitchDegrees, 0.08) &&
    nearlyEqual(expected.rollDegrees, actual.rollDegrees, 0.08) &&
    nearlyEqual(expected.fovDegrees, actual.fovDegrees, 0.08)
  );
}

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function readAspectNumber(aspectRatio: CameraOutputAspectRatio): number {
  const [width, height] = aspectRatio.split(":").map(Number);
  if (!width || !height) {
    throw new Error(`Invalid camera output aspect ratio: ${aspectRatio}`);
  }
  return width / height;
}

function snapToFrame(timeSeconds: number, fps: number): number {
  return Math.round(timeSeconds * fps) / fps;
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function nearlyEqual(left: number, right: number, tolerance = 0.01): boolean {
  return Math.abs(left - right) <= tolerance;
}
