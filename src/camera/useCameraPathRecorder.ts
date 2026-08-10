import { useCallback, useMemo, useRef, useState } from "react";
import { readOutputDimensions, sortCameraKeyframes } from "./cameraPathMath";
import {
  createCameraPathDocument,
  createCameraPathZip,
  readCameraPathDocumentFile,
  serializeCameraPathDocument,
} from "./cameraPathPackage";
import type {
  CameraCompositionGuides,
  CameraEditorViewMode,
  CameraKeyframe,
  CameraOutputAspectRatio,
  CameraOutputResolution,
  CameraOutputSettings,
  CameraPathClip,
  CameraPathControllerApi,
  CameraPathExportResult,
  CameraPathRampMode,
  CameraVideoExportSettings,
} from "./cameraPathTypes";

const DEFAULT_DURATION_SECONDS = 6;
const DEFAULT_FPS = 30;
const DEFAULT_VIDEO_BITS_PER_SECOND = 30_000_000;
const DEFAULT_PREFER_HIGH_QUALITY_SPLATS = true;
const MAX_KEYFRAMES = 12;
const DEFAULT_OUTPUT_ASPECT_RATIO: CameraOutputAspectRatio = "16:9";
const DEFAULT_OUTPUT_RESOLUTION: CameraOutputResolution = "1080p";
const DEFAULT_COMPOSITION_GUIDES: CameraCompositionGuides = {
  centerCrossEnabled: true,
  dimOutsideFrame: true,
  enabled: false,
  thirdsEnabled: true,
};
const DEFAULT_EXPORT_SETTINGS: CameraVideoExportSettings = {
  preferHighQualitySplats: DEFAULT_PREFER_HIGH_QUALITY_SPLATS,
  videoBitsPerSecond: DEFAULT_VIDEO_BITS_PER_SECOND,
};

export interface CameraPathRecorderOptions {
  readonly prepareHighQualityRender?: () => Promise<(() => void) | undefined>;
}

export interface CameraPathRecorderState {
  readonly canExport: boolean;
  readonly canPreview: boolean;
  readonly durationSeconds: number;
  readonly exportSettings: CameraVideoExportSettings;
  readonly exportResult: CameraPathExportResult | null;
  readonly editorViewMode: CameraEditorViewMode;
  readonly fps: number;
  readonly frameCount: number;
  readonly isBusy: boolean;
  readonly isCinematicMode: boolean;
  readonly keyframes: readonly CameraKeyframe[];
  readonly outputSettings: CameraOutputSettings;
  readonly playheadTimeSeconds: number;
  readonly selectedKeyframeId: string | null;
  readonly statusMessage: string;
  readonly addCurrentKeyframe: () => void;
  readonly clearKeyframes: () => void;
  readonly downloadCameraPathJson: () => void;
  readonly exportVideo: () => void;
  readonly loadCameraPathFile: (file: File | null) => void;
  readonly preview: () => void;
  readonly registerController: (controller: CameraPathControllerApi | null) => void;
  readonly removeKeyframe: (id: string) => void;
  readonly setCompositionGuide: (key: keyof CameraCompositionGuides, value: boolean) => void;
  readonly setDurationSeconds: (durationSeconds: number) => void;
  readonly setEditorViewMode: (mode: CameraEditorViewMode) => void;
  readonly setFps: (fps: number) => void;
  readonly setKeyframeRamp: (id: string, rampToNext: CameraPathRampMode) => void;
  readonly setKeyframeTime: (id: string, timeSeconds: number) => void;
  readonly setKeyframeValues: (id: string, values: Partial<Omit<CameraKeyframe, "id">>) => void;
  readonly setCinematicMode: (enabled: boolean) => void;
  readonly setOutputAspectRatio: (aspectRatio: CameraOutputAspectRatio) => void;
  readonly setOutputResolution: (resolution: CameraOutputResolution) => void;
  readonly setPlayheadTimeSeconds: (timeSeconds: number) => void;
  readonly setSelectedKeyframeId: (id: string | null) => void;
  readonly updateSelectedKeyframeFromCurrentView: () => void;
}

export function useCameraPathRecorder(
  options: CameraPathRecorderOptions = {},
): CameraPathRecorderState {
  const controllerRef = useRef<CameraPathControllerApi | null>(null);
  const [compositionGuides, setCompositionGuides] = useState(DEFAULT_COMPOSITION_GUIDES);
  const [durationSeconds, setDurationSecondsState] = useState(DEFAULT_DURATION_SECONDS);
  const [editorViewMode, setEditorViewMode] = useState<CameraEditorViewMode>("firstPerson");
  const [exportSettings, setExportSettings] =
    useState<CameraVideoExportSettings>(DEFAULT_EXPORT_SETTINGS);
  const [exportResult, setExportResult] = useState<CameraPathExportResult | null>(null);
  const [fps, setFpsState] = useState(DEFAULT_FPS);
  const [isBusy, setIsBusy] = useState(false);
  const [isCinematicMode, setCinematicMode] = useState(false);
  const [keyframes, setKeyframes] = useState<readonly CameraKeyframe[]>([]);
  const [outputAspectRatio, setOutputAspectRatioState] = useState<CameraOutputAspectRatio>(
    DEFAULT_OUTPUT_ASPECT_RATIO,
  );
  const [outputResolution, setOutputResolutionState] =
    useState<CameraOutputResolution>(DEFAULT_OUTPUT_RESOLUTION);
  const [statusMessage, setStatusMessage] = useState("Add at least two camera keyframes.");
  const [playheadTimeSeconds, setPlayheadTimeSecondsState] = useState(0);
  const [selectedKeyframeId, setSelectedKeyframeId] = useState<string | null>(null);

  const frameCount = Math.max(1, Math.round(durationSeconds * fps));
  const outputSettings = useMemo<CameraOutputSettings>(() => {
    const dimensions = readOutputDimensions(outputAspectRatio, outputResolution);
    return {
      aspectRatio: outputAspectRatio,
      guides: compositionGuides,
      height: dimensions.height,
      resolution: outputResolution,
      width: dimensions.width,
    };
  }, [compositionGuides, outputAspectRatio, outputResolution]);
  const clip = useMemo<CameraPathClip>(
    () => ({
      durationSeconds,
      exportSettings,
      fps,
      keyframes: sortCameraKeyframes(keyframes),
      output: outputSettings,
    }),
    [durationSeconds, exportSettings, fps, keyframes, outputSettings],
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
      setSelectedKeyframeId(keyframe.id);
      setPlayheadTimeSecondsState(timeSeconds);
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
    setSelectedKeyframeId(null);
    setPlayheadTimeSecondsState(0);
    setStatusMessage("Camera path cleared.");
  }, []);

  const preview = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller || keyframes.length < 2 || isBusy) {
      return;
    }

    setIsBusy(true);
    setStatusMessage("Preparing HQ scene preview...");
    void (async () => {
      const restoreRenderSettings =
        clip.exportSettings.preferHighQualitySplats && options.prepareHighQualityRender
          ? await options.prepareHighQualityRender()
          : undefined;

      try {
        await controller.previewPath(clip, playheadTimeSeconds);
        setStatusMessage("Preview complete.");
      } finally {
        restoreRenderSettings?.();
      }
    })()
      .catch((error: unknown) => {
        console.error("Morph Lab camera preview failed.", error);
        setStatusMessage("Camera preview failed.");
      })
      .finally(() => setIsBusy(false));
  }, [clip, isBusy, keyframes.length, options.prepareHighQualityRender, playheadTimeSeconds]);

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
    setStatusMessage(
      `Preparing HQ scene and recording ${frameCount.toLocaleString()} frames at ${fps} FPS...`,
    );
    void (async () => {
      const restoreExportSettings =
        clip.exportSettings.preferHighQualitySplats && options.prepareHighQualityRender
          ? await options.prepareHighQualityRender()
          : undefined;

      try {
        const video = await controller.exportPath(clip);
        const result = await createCameraPathZip({ clip, video });
        setExportResult(result);
        setStatusMessage(`Export ready: ${result.fileName}`);
      } finally {
        restoreExportSettings?.();
      }
    })()
      .catch((error: unknown) => {
        console.error("Morph Lab camera export failed.", error);
        setStatusMessage(error instanceof Error ? error.message : "Camera export failed.");
      })
      .finally(() => setIsBusy(false));
  }, [clip, fps, frameCount, isBusy, keyframes.length, options]);

  const downloadCameraPathJson = useCallback(() => {
    if (keyframes.length === 0) {
      setStatusMessage("Add at least one camera keyframe before saving JSON.");
      return;
    }

    const pathDocument = createCameraPathDocument(clip);
    const blob = new Blob([serializeCameraPathDocument(pathDocument)], {
      type: "application/json",
    });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = `morph-lab-camera-path-${Date.now()}.json`;
    link.href = objectUrl;
    link.click();
    URL.revokeObjectURL(objectUrl);
    setStatusMessage("Camera path JSON saved.");
  }, [clip, keyframes.length]);

  const loadCameraPathFile = useCallback((file: File | null) => {
    if (!file) {
      return;
    }

    setIsBusy(true);
    setStatusMessage(`Loading camera path JSON: ${file.name}`);
    void readCameraPathDocumentFile(file)
      .then((document) => {
        const loadedClip = document.clip;
        setCompositionGuides(loadedClip.output.guides);
        setDurationSecondsState(clamp(loadedClip.durationSeconds, 1, 60));
        setExportSettings({
          preferHighQualitySplats: loadedClip.exportSettings.preferHighQualitySplats,
          videoBitsPerSecond: Math.round(
            clamp(loadedClip.exportSettings.videoBitsPerSecond, 1_000_000, 100_000_000),
          ),
        });
        setFpsState(Math.round(clamp(loadedClip.fps, 12, 60)));
        setKeyframes(sortCameraKeyframes(loadedClip.keyframes));
        setSelectedKeyframeId(loadedClip.keyframes[0]?.id ?? null);
        setPlayheadTimeSecondsState(0);
        setOutputAspectRatioState(loadedClip.output.aspectRatio);
        setOutputResolutionState(loadedClip.output.resolution);
        setStatusMessage(`Loaded camera path JSON from ${file.name}.`);
      })
      .catch((error: unknown) => {
        console.error("Morph Lab camera path JSON load failed.", error);
        setStatusMessage("Camera path JSON failed to load.");
      })
      .finally(() => setIsBusy(false));
  }, []);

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

  const setCompositionGuide = useCallback((key: keyof CameraCompositionGuides, value: boolean) => {
    setCompositionGuides((current) => ({
      ...current,
      [key]: value,
    }));
  }, []);

  const setKeyframeRamp = useCallback((id: string, rampToNext: CameraPathRampMode) => {
    setKeyframes((current) =>
      sortCameraKeyframes(
        current.map((keyframe) =>
          keyframe.id === id
            ? {
                ...keyframe,
                rampToNext,
              }
            : keyframe,
        ),
      ),
    );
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

  const setKeyframeValues = useCallback(
    (id: string, values: Partial<Omit<CameraKeyframe, "id">>) => {
      setKeyframes((current) =>
        sortCameraKeyframes(
          current.map((keyframe) =>
            keyframe.id === id
              ? {
                  ...keyframe,
                  ...values,
                  timeSeconds: clamp(
                    values.timeSeconds ?? keyframe.timeSeconds,
                    0,
                    durationSeconds,
                  ),
                }
              : keyframe,
          ),
        ),
      );
    },
    [durationSeconds],
  );

  const setPlayheadTimeSeconds = useCallback(
    (timeSeconds: number) => {
      const nextTime = clamp(timeSeconds, 0, durationSeconds);
      setPlayheadTimeSecondsState(nextTime);
      if (editorViewMode === "firstPerson") {
        controllerRef.current?.applyFrame(clip, nextTime);
      }
    },
    [clip, durationSeconds, editorViewMode],
  );

  const updateSelectedKeyframeFromCurrentView = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller || !selectedKeyframeId) {
      return;
    }
    const captured = controller.captureCurrentKeyframe(playheadTimeSeconds);
    setKeyframeValues(selectedKeyframeId, {
      fovDegrees: captured.fovDegrees,
      position: captured.position,
      rollDegrees: captured.rollDegrees,
      target: captured.target,
    });
    setStatusMessage("Updated the selected keyframe from the current camera view.");
  }, [playheadTimeSeconds, selectedKeyframeId, setKeyframeValues]);

  const setOutputAspectRatio = useCallback((value: CameraOutputAspectRatio) => {
    setOutputAspectRatioState(value);
  }, []);

  const setOutputResolution = useCallback((value: CameraOutputResolution) => {
    setOutputResolutionState(value);
  }, []);

  return {
    addCurrentKeyframe,
    canExport,
    canPreview,
    clearKeyframes,
    durationSeconds,
    downloadCameraPathJson,
    editorViewMode,
    exportSettings,
    exportResult,
    exportVideo,
    fps,
    frameCount,
    isBusy,
    isCinematicMode,
    keyframes,
    loadCameraPathFile,
    outputSettings,
    playheadTimeSeconds,
    preview,
    registerController,
    removeKeyframe,
    setCompositionGuide,
    setDurationSeconds,
    setEditorViewMode,
    setFps,
    setKeyframeRamp,
    setKeyframeTime,
    setKeyframeValues,
    setCinematicMode,
    setOutputAspectRatio,
    setOutputResolution,
    setPlayheadTimeSeconds,
    selectedKeyframeId,
    setSelectedKeyframeId,
    statusMessage,
    updateSelectedKeyframeFromCurrentView,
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
