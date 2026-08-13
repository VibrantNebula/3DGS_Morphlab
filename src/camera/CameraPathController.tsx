import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  type Camera,
  Euler,
  type Object3D,
  PerspectiveCamera,
  type Scene,
  Vector2,
  Vector3,
  type WebGLRenderer,
} from "three";
import { interpolateCameraPath } from "./cameraPathMath";
import { createCameraPreviewGeneration } from "./cameraPathPreview";
import type {
  CameraKeyframe,
  CameraPathClip,
  CameraPathControllerApi,
  CameraPathVideoExportResult,
} from "./cameraPathTypes";

export interface CameraPathControllerProps {
  readonly onRegister: (controller: CameraPathControllerApi | null) => void;
}

const EXPORT_PATH_PREFETCH_SAMPLES = 8;
const EXPORT_WARMUP_MIN_FRAMES = 45;
const EXPORT_WARMUP_MIN_MS = 1_500;

export function CameraPathController({ onRegister }: CameraPathControllerProps) {
  const { camera, gl, scene } = useThree();
  const previewGenerationRef = useRef(createCameraPreviewGeneration());

  const controller = useMemo<CameraPathControllerApi>(
    () => ({
      applyFrame: (clip, timeSeconds) => {
        applyCameraFrame(camera, clip, timeSeconds);
        gl.render(scene, camera);
      },
      captureCurrentKeyframe: (timeSeconds) => captureCurrentKeyframe(camera, timeSeconds),
      exportPath: (clip, onTimeSeconds) => {
        previewGenerationRef.current.cancel();
        return exportCameraPath({ camera, clip, gl, onTimeSeconds, scene });
      },
      previewPath: (clip, startTimeSeconds, onTimeSeconds) => {
        const generation = previewGenerationRef.current.start();
        return previewCameraPath({
          camera,
          clip,
          gl,
          onTimeSeconds,
          scene,
          shouldContinue: generation.shouldContinue,
          startTimeSeconds: startTimeSeconds ?? 0,
        });
      },
    }),
    [camera, gl, scene],
  );

  useEffect(() => {
    onRegister(controller);
    return () => {
      previewGenerationRef.current.cancel();
      onRegister(null);
    };
  }, [controller, onRegister]);

  return null;
}

function captureCurrentKeyframe(camera: Camera, timeSeconds: number): CameraKeyframe {
  const rotation = new Euler().setFromQuaternion(camera.quaternion, "YXZ");
  return {
    fovDegrees: camera instanceof PerspectiveCamera ? camera.fov : 75,
    id: crypto.randomUUID(),
    pitchDegrees: radiansToDegrees(rotation.x),
    position: {
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
    },
    rampToNext: "continuous",
    rollDegrees: radiansToDegrees(rotation.z),
    timeSeconds,
    yawDegrees: -radiansToDegrees(rotation.y),
  };
}

async function previewCameraPath({
  camera,
  clip,
  gl,
  onTimeSeconds,
  scene,
  shouldContinue,
  startTimeSeconds,
}: {
  readonly camera: Camera;
  readonly clip: CameraPathClip;
  readonly gl: WebGLRenderer;
  readonly onTimeSeconds?: ((timeSeconds: number) => void) | undefined;
  readonly scene: Scene;
  readonly shouldContinue: () => boolean;
  readonly startTimeSeconds: number;
}) {
  if (!shouldContinue()) return;
  applyCameraFrame(camera, clip, startTimeSeconds);
  onTimeSeconds?.(startTimeSeconds);
  gl.render(scene, camera);
  await nextAnimationFrame();
  await animateCameraPath({
    camera,
    clip,
    gl,
    onTimeSeconds,
    scene,
    shouldContinue,
    shouldHoldFinalFrame: false,
    startTimeSeconds,
  });
}

async function exportCameraPath({
  camera,
  clip,
  gl,
  onTimeSeconds,
  scene,
}: {
  readonly camera: Camera;
  readonly clip: CameraPathClip;
  readonly gl: WebGLRenderer;
  readonly onTimeSeconds?: ((timeSeconds: number) => void) | undefined;
  readonly scene: Scene;
}): Promise<CameraPathVideoExportResult> {
  const canvas = gl.domElement;
  const recorderOptions = readRecorderOptions();
  if (!canvas.captureStream || !recorderOptions) {
    throw new Error("This browser does not support canvas video export.");
  }

  const original = captureCameraPose(camera);
  const originalRenderer = captureRendererSize(gl);
  let stream: MediaStream | null = null;

  try {
    prepareOutputRenderer({ camera, clip, gl });
    await warmUpExportRender({ camera, clip, gl, scene, startTimeSeconds: 0 });
    stream = canvas.captureStream(clip.fps);

    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream, {
      mimeType: recorderOptions.mimeType,
      videoBitsPerSecond: clip.exportSettings.videoBitsPerSecond,
    });
    const recordingDone = new Promise<void>((resolve, reject) => {
      recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      });
      recorder.addEventListener("error", () => reject(new Error("Video recorder failed.")));
      recorder.addEventListener("stop", () => resolve(), { once: true });
    });

    recorder.start();
    await animateCameraPath({
      camera,
      clip,
      gl,
      onTimeSeconds,
      scene,
      shouldHoldFinalFrame: true,
      startTimeSeconds: 0,
    });
    recorder.stop();
    await recordingDone;

    const blob = new Blob(chunks, { type: recorderOptions.mimeType });
    return {
      blob,
      fileName: `morph-lab-camera-path-${clip.output.width}x${clip.output.height}-${Date.now()}.${
        recorderOptions.extension
      }`,
      mimeType: recorderOptions.mimeType,
    };
  } finally {
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
    }
    restoreCameraPose(camera, original);
    restoreRendererSize(gl, originalRenderer);
  }
}

function prepareOutputRenderer({
  camera,
  clip,
  gl,
}: {
  readonly camera: Camera;
  readonly clip: CameraPathClip;
  readonly gl: WebGLRenderer;
}) {
  gl.setPixelRatio(1);
  gl.setSize(clip.output.width, clip.output.height, false);
  applyExportCameraAspect(camera, clip.output.width / clip.output.height);
}

function animateCameraPath({
  camera,
  clip,
  gl,
  onTimeSeconds,
  scene,
  shouldHoldFinalFrame,
  shouldContinue = () => true,
  startTimeSeconds,
}: {
  readonly camera: Camera;
  readonly clip: CameraPathClip;
  readonly gl: WebGLRenderer;
  readonly onTimeSeconds?: ((timeSeconds: number) => void) | undefined;
  readonly scene: Scene;
  readonly shouldHoldFinalFrame: boolean;
  readonly shouldContinue?: () => boolean;
  readonly startTimeSeconds: number;
}): Promise<void> {
  const startedAtMs = performance.now();
  const safeStartTime = Math.min(clip.durationSeconds, Math.max(0, startTimeSeconds));
  const durationMs = Math.max(0, clip.durationSeconds - safeStartTime) * 1000;

  return new Promise((resolve) => {
    const step = () => {
      if (!shouldContinue()) {
        resolve();
        return;
      }
      const elapsedMs = performance.now() - startedAtMs;
      const timeSeconds = Math.min(clip.durationSeconds, safeStartTime + elapsedMs / 1000);
      applyCameraFrame(camera, clip, timeSeconds);
      onTimeSeconds?.(timeSeconds);
      gl.render(scene, camera);

      if (elapsedMs < durationMs) {
        requestAnimationFrame(step);
        return;
      }

      if (shouldHoldFinalFrame) {
        window.setTimeout(resolve, Math.ceil(1000 / clip.fps));
        return;
      }

      resolve();
    };
    requestAnimationFrame(step);
  });
}

async function warmUpExportRender({
  camera,
  clip,
  gl,
  scene,
  startTimeSeconds,
}: {
  readonly camera: Camera;
  readonly clip: CameraPathClip;
  readonly gl: WebGLRenderer;
  readonly scene: Scene;
  readonly startTimeSeconds: number;
}) {
  await warmUpCameraPathSamples({ camera, clip, gl, scene, startTimeSeconds });

  const startedAtMs = performance.now();
  let frameCount = 0;
  while (
    frameCount < EXPORT_WARMUP_MIN_FRAMES ||
    performance.now() - startedAtMs < EXPORT_WARMUP_MIN_MS
  ) {
    applyCameraFrame(camera, clip, startTimeSeconds);
    await updateSparkRenderers(scene, camera);
    gl.render(scene, camera);
    frameCount += 1;
    await nextAnimationFrame();
  }
}

async function warmUpCameraPathSamples({
  camera,
  clip,
  gl,
  scene,
  startTimeSeconds,
}: {
  readonly camera: Camera;
  readonly clip: CameraPathClip;
  readonly gl: WebGLRenderer;
  readonly scene: Scene;
  readonly startTimeSeconds: number;
}) {
  const sampleCount = Math.min(
    EXPORT_PATH_PREFETCH_SAMPLES,
    Math.max(2, Math.ceil(clip.durationSeconds)),
  );
  for (let index = 0; index < sampleCount; index += 1) {
    const progress = sampleCount <= 1 ? 0 : index / (sampleCount - 1);
    applyCameraFrame(
      camera,
      clip,
      startTimeSeconds + (clip.durationSeconds - startTimeSeconds) * progress,
    );
    await updateSparkRenderers(scene, camera);
    gl.render(scene, camera);
    await nextAnimationFrame();
  }
}

async function updateSparkRenderers(scene: Scene, camera: Camera) {
  const renderers = readSparkRenderers(scene);
  if (renderers.length === 0) {
    return;
  }

  try {
    await Promise.all(renderers.map((renderer) => renderer.update({ camera, scene })));
  } catch (error: unknown) {
    console.warn("Morph Lab could not pre-warm Spark before camera export.", error);
  }
}

function readSparkRenderers(scene: Scene): SparkRendererLike[] {
  const renderers: SparkRendererLike[] = [];
  scene.traverse((object) => {
    if (isSparkRendererLike(object)) {
      renderers.push(object);
    }
  });
  return renderers;
}

function isSparkRendererLike(object: Object3D): object is Object3D & SparkRendererLike {
  return (
    object.name === "MorphLab.SparkRenderer" &&
    typeof (object as unknown as SparkRendererLike).update === "function"
  );
}

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

function applyCameraFrame(camera: Camera, clip: CameraPathClip, timeSeconds: number) {
  const frame = interpolateCameraPath(clip.keyframes, timeSeconds, clip.pathSmoothness);
  if (!frame) {
    return;
  }

  camera.position.set(frame.position.x, frame.position.y, frame.position.z);
  camera.rotation.set(
    degreesToRadians(frame.pitchDegrees),
    -degreesToRadians(frame.yawDegrees),
    degreesToRadians(frame.rollDegrees),
    "YXZ",
  );
  if (camera instanceof PerspectiveCamera) {
    camera.fov = frame.fovDegrees;
    camera.updateProjectionMatrix();
  }
}

function captureCameraPose(camera: Camera) {
  return {
    aspect: camera instanceof PerspectiveCamera ? camera.aspect : 1,
    fovDegrees: camera instanceof PerspectiveCamera ? camera.fov : 75,
    position: camera.position.clone(),
    quaternion: camera.quaternion.clone(),
  };
}

function applyExportCameraAspect(camera: Camera, aspect: number) {
  if (!(camera instanceof PerspectiveCamera)) {
    return;
  }

  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}

function captureRendererSize(gl: WebGLRenderer) {
  const size = gl.getSize(new Vector2());
  return {
    height: size.height,
    pixelRatio: gl.getPixelRatio(),
    width: size.width,
  };
}

function restoreRendererSize(gl: WebGLRenderer, size: ReturnType<typeof captureRendererSize>) {
  gl.setPixelRatio(size.pixelRatio);
  gl.setSize(size.width, size.height, false);
}

function restoreCameraPose(camera: Camera, pose: ReturnType<typeof captureCameraPose>) {
  camera.position.copy(pose.position);
  camera.quaternion.copy(pose.quaternion);
  if (camera instanceof PerspectiveCamera) {
    camera.aspect = pose.aspect;
    camera.fov = pose.fovDegrees;
    camera.updateProjectionMatrix();
  }
}

function readRecorderOptions(): {
  readonly extension: "mp4" | "webm";
  readonly mimeType: string;
} | null {
  if (typeof MediaRecorder === "undefined") {
    return null;
  }

  const candidates = [
    { extension: "mp4", mimeType: "video/mp4;codecs=avc1.42E01E" },
    { extension: "mp4", mimeType: "video/mp4" },
    { extension: "webm", mimeType: "video/webm;codecs=vp9" },
    { extension: "webm", mimeType: "video/webm;codecs=vp8" },
    { extension: "webm", mimeType: "video/webm" },
  ] as const;

  return candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate.mimeType)) ?? null;
}

function degreesToRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function radiansToDegrees(value: number): number {
  return (value * 180) / Math.PI;
}

interface SparkRendererLike {
  update(args: { readonly camera: Camera; readonly scene: Scene }): Promise<void>;
}
