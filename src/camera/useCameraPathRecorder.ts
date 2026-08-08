import { useCallback, useMemo, useRef, useState } from "react";
import { sortCameraKeyframes } from "./cameraPathMath";
import type {
  CameraKeyframe,
  CameraPathClip,
  CameraPathControllerApi,
  CameraPathExportResult,
} from "./cameraPathTypes";

const DEFAULT_DURATION_SECONDS = 6;
const DEFAULT_FPS = 30;
const MAX_KEYFRAMES = 12;

export interface CameraPathRecorderState {
  readonly canExport: boolean;
  readonly canPreview: boolean;
  readonly durationSeconds: number;
  readonly exportResult: CameraPathExportResult | null;
  readonly fps: number;
  readonly frameCount: number;
  readonly isBusy: boolean;
  readonly keyframes: readonly CameraKeyframe[];
  readonly statusMessage: string;
  readonly addCurrentKeyframe: () => void;
  readonly clearKeyframes: () => void;
  readonly exportVideo: () => void;
  readonly preview: () => void;
  readonly registerController: (controller: CameraPathControllerApi | null) => void;
  readonly removeKeyframe: (id: string) => void;
  readonly setDurationSeconds: (durationSeconds: number) => void;
  readonly setFps: (fps: number) => void;
  readonly setKeyframeTime: (id: string, timeSeconds: number) => void;
}

export function useCameraPathRecorder(): CameraPathRecorderState {
  const controllerRef = useRef<CameraPathControllerApi | null>(null);
  const [durationSeconds, setDurationSecondsState] = useState(DEFAULT_DURATION_SECONDS);
  const [exportResult, setExportResult] = useState<CameraPathExportResult | null>(null);
  const [fps, setFpsState] = useState(DEFAULT_FPS);
  const [isBusy, setIsBusy] = useState(false);
  const [keyframes, setKeyframes] = useState<readonly CameraKeyframe[]>([]);
  const [statusMessage, setStatusMessage] = useState("Add at least two camera keyframes.");

  const frameCount = Math.max(1, Math.round(durationSeconds * fps));
  const clip = useMemo<CameraPathClip>(
    () => ({
      durationSeconds,
      fps,
      keyframes: sortCameraKeyframes(keyframes),
    }),
    [durationSeconds, fps, keyframes],
  );
  const canPreview = keyframes.length >= 2 && !isBusy;
  const canExport = canPreview;

  const registerController = useCallback((controller: CameraPathControllerApi | null) => {
    controllerRef.current = controller;
  }, []);

  const addCurrentKeyframe = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) {
      setStatusMessage("Camera recorder is waiting for the 3D view.");
      return;
    }

    setKeyframes((current) => {
      if (current.length >= MAX_KEYFRAMES) {
        setStatusMessage(`Maximum ${MAX_KEYFRAMES} camera keyframes reached.`);
        return current;
      }

      const timeSeconds = readNextKeyframeTime(current, durationSeconds);
      const keyframe = controller.captureCurrentKeyframe(timeSeconds);
      setStatusMessage(`Captured camera keyframe at ${timeSeconds.toFixed(1)}s.`);
      return sortCameraKeyframes([...current, keyframe]);
    });
  }, [durationSeconds]);

  const clearKeyframes = useCallback(() => {
    setExportResult((current) => {
      if (current) {
        URL.revokeObjectURL(current.objectUrl);
      }
      return null;
    });
    setKeyframes([]);
    setStatusMessage("Camera path cleared.");
  }, []);

  const preview = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller || keyframes.length < 2 || isBusy) {
      return;
    }

    setIsBusy(true);
    setStatusMessage("Previewing camera path...");
    void controller
      .previewPath(clip)
      .then(() => setStatusMessage("Preview complete."))
      .catch((error: unknown) => {
        console.error("Morph Lab camera preview failed.", error);
        setStatusMessage("Camera preview failed.");
      })
      .finally(() => setIsBusy(false));
  }, [clip, isBusy, keyframes.length]);

  const exportVideo = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller || keyframes.length < 2 || isBusy) {
      return;
    }

    setExportResult((current) => {
      if (current) {
        URL.revokeObjectURL(current.objectUrl);
      }
      return null;
    });
    setIsBusy(true);
    setStatusMessage(`Recording ${frameCount} frames at ${fps} FPS...`);
    void controller
      .exportPath(clip)
      .then((result) => {
        setExportResult(result);
        setStatusMessage(`Export ready: ${result.fileName}`);
      })
      .catch((error: unknown) => {
        console.error("Morph Lab camera export failed.", error);
        setStatusMessage("Camera export failed.");
      })
      .finally(() => setIsBusy(false));
  }, [clip, fps, frameCount, isBusy, keyframes.length]);

  const removeKeyframe = useCallback((id: string) => {
    setKeyframes((current) => current.filter((keyframe) => keyframe.id !== id));
    setStatusMessage("Removed camera keyframe.");
  }, []);

  const setDurationSeconds = useCallback((value: number) => {
    setDurationSecondsState(clamp(value, 1, 60));
  }, []);

  const setFps = useCallback((value: number) => {
    setFpsState(Math.round(clamp(value, 12, 60)));
  }, []);

  const setKeyframeTime = useCallback(
    (id: string, timeSeconds: number) => {
      setKeyframes((current) =>
        sortCameraKeyframes(
          current.map((keyframe) =>
            keyframe.id === id
              ? { ...keyframe, timeSeconds: clamp(timeSeconds, 0, durationSeconds) }
              : keyframe,
          ),
        ),
      );
    },
    [durationSeconds],
  );

  return {
    addCurrentKeyframe,
    canExport,
    canPreview,
    clearKeyframes,
    durationSeconds,
    exportResult,
    exportVideo,
    fps,
    frameCount,
    isBusy,
    keyframes,
    preview,
    registerController,
    removeKeyframe,
    setDurationSeconds,
    setFps,
    setKeyframeTime,
    statusMessage,
  };
}

function readNextKeyframeTime(
  keyframes: readonly CameraKeyframe[],
  durationSeconds: number,
): number {
  if (keyframes.length === 0) {
    return 0;
  }

  if (keyframes.length === 1) {
    return durationSeconds;
  }

  const sorted = sortCameraKeyframes(keyframes);
  const lastTime = sorted[sorted.length - 1]?.timeSeconds ?? 0;
  return clamp(lastTime + 1, 0, durationSeconds);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}
