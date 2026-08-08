import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  type Camera,
  PerspectiveCamera,
  type Scene,
  Vector2,
  Vector3,
  type WebGLRenderer,
} from "three";
import { interpolateCameraPath } from "./cameraPathMath";
import type {
  CameraKeyframe,
  CameraPathClip,
  CameraPathControllerApi,
  CameraPathVideoExportResult,
} from "./cameraPathTypes";

export interface CameraPathControllerProps {
  readonly onRegister: (controller: CameraPathControllerApi | null) => void;
}

const TARGET_DISTANCE_METERS = 5;

export function CameraPathController({ onRegister }: CameraPathControllerProps) {
  const { camera, gl, scene } = useThree();

  const controller = useMemo<CameraPathControllerApi>(
    () => ({
      captureCurrentKeyframe: (timeSeconds) => captureCurrentKeyframe(camera, timeSeconds),
      exportPath: (clip) => exportCameraPath({ camera, clip, gl, scene }),
      previewPath: (clip) => previewCameraPath({ camera, clip, gl, scene }),
    }),
    [camera, gl, scene],
  );

  useEffect(() => {
    onRegister(controller);
    return () => onRegister(null);
  }, [controller, onRegister]);

  return null;
}

function captureCurrentKeyframe(camera: Camera, timeSeconds: number): CameraKeyframe {
  const direction = new Vector3();
  camera.getWorldDirection(direction);
  const target = camera.position.clone().add(direction.multiplyScalar(TARGET_DISTANCE_METERS));
  return {
    fovDegrees: camera instanceof PerspectiveCamera ? camera.fov : 75,
    id: crypto.randomUUID(),
    position: {
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
    },
    rampToNext: "continuous",
    rollDegrees: 0,
    target: {
      x: target.x,
      y: target.y,
      z: target.z,
    },
    timeSeconds,
  };
}

async function previewCameraPath({
  camera,
  clip,
  gl,
  scene,
}: {
  readonly camera: Camera;
  readonly clip: CameraPathClip;
  readonly gl: WebGLRenderer;
  readonly scene: Scene;
}) {
  const original = captureCameraPose(camera);
  await animateCameraPath({ camera, clip, gl, scene, shouldHoldFinalFrame: false });
  restoreCameraPose(camera, original);
}

async function exportCameraPath({
  camera,
  clip,
  gl,
  scene,
}: {
  readonly camera: Camera;
  readonly clip: CameraPathClip;
  readonly gl: WebGLRenderer;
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
    gl.setPixelRatio(1);
    gl.setSize(clip.output.width, clip.output.height, false);
    applyExportCameraAspect(camera, clip.output.width / clip.output.height);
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
    await animateCameraPath({ camera, clip, gl, scene, shouldHoldFinalFrame: true });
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

function animateCameraPath({
  camera,
  clip,
  gl,
  scene,
  shouldHoldFinalFrame,
}: {
  readonly camera: Camera;
  readonly clip: CameraPathClip;
  readonly gl: WebGLRenderer;
  readonly scene: Scene;
  readonly shouldHoldFinalFrame: boolean;
}): Promise<void> {
  const startedAtMs = performance.now();
  const durationMs = clip.durationSeconds * 1000;

  return new Promise((resolve) => {
    const step = () => {
      const elapsedMs = performance.now() - startedAtMs;
      const timeSeconds = Math.min(clip.durationSeconds, elapsedMs / 1000);
      applyCameraFrame(camera, clip, timeSeconds);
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

function applyCameraFrame(camera: Camera, clip: CameraPathClip, timeSeconds: number) {
  const frame = interpolateCameraPath(clip.keyframes, timeSeconds);
  if (!frame) {
    return;
  }

  camera.position.set(frame.position.x, frame.position.y, frame.position.z);
  camera.lookAt(frame.target.x, frame.target.y, frame.target.z);
  if (frame.rollDegrees !== 0) {
    camera.rotateZ(degreesToRadians(frame.rollDegrees));
  }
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
