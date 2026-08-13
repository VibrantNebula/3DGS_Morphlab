import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type CameraTimelineQaReport, runCameraTimelineQaProtocol } from "../qa/cameraTimelineQa";
import { findCameraKeyframeAtTime, insertCameraKeyframeAtPlayhead } from "./cameraPathAuthoring";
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
const MAX_KEYFRAMES = 100;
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
  readonly pathSmoothness: number;
  readonly playheadTimeSeconds: number;
  readonly selectedKeyframeId: string | null;
  readonly statusMessage: string;
  readonly addCurrentKeyframe: () => void;
  readonly clearKeyframes: () => void;
  readonly createLoopFromFirstKeyframe: () => void;
  readonly downloadCameraPathJson: () => void;
  readonly exportVideo: () => void;
  readonly loadCameraPathFile: (file: File | null) => void;
  readonly preview: () => void;
  readonly registerController: (controller: CameraPathControllerApi | null) => void;
  readonly removeKeyframe: (id: string) => void;
  readonly runAuthoringQa: (seed?: number) => CameraTimelineQaReport;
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
  readonly setPathSmoothness: (pathSmoothness: number) => void;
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
  const [isCinematicMode, setCinematicModeState] = useState(false);
  const [keyframes, setKeyframes] = useState<readonly CameraKeyframe[]>([]);
  const [outputAspectRatio, setOutputAspectRatioState] = useState<CameraOutputAspectRatio>(
    DEFAULT_OUTPUT_ASPECT_RATIO,
  );
  const [outputResolution, setOutputResolutionState] =
    useState<CameraOutputResolution>(DEFAULT_OUTPUT_RESOLUTION);
  const [pathSmoothness, setPathSmoothnessState] = useState(0);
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
      pathSmoothness,
    }),
    [durationSeconds, exportSettings, fps, keyframes, outputSettings, pathSmoothness],
  );
  const canPreview = keyframes.length >= 2 && !isBusy;
  const canExport = canPreview;

  useEffect(() => {
    if (!isCinematicMode || editorViewMode !== "firstPerson" || !selectedKeyframeId) return;
    const selected = keyframes.find((keyframe) => keyframe.id === selectedKeyframeId);
    if (!selected) return;
    controllerRef.current?.applyFrame(clip, selected.timeSeconds);
  }, [clip, editorViewMode, isCinematicMode, keyframes, selectedKeyframeId]);

  const registerController = useCallback((controller: CameraPathControllerApi | null) => {
    controllerRef.current = controller;
  }, []);

  const addCurrentKeyframe = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) {
      setStatusMessage("Camera recorder is waiting for the 3D view.");
      return;
    }

    const timeSeconds = playheadTimeSeconds;
    const captured = controller.captureCurrentKeyframe(timeSeconds);
    const result = insertCameraKeyframeAtPlayhead({
      captured,
      fps,
      keyframes,
      maxKeyframes: MAX_KEYFRAMES,
      playheadTimeSeconds: timeSeconds,
    });
    if (result.kind === "limit") {
      setStatusMessage(`Maximum ${MAX_KEYFRAMES} camera keyframes reached.`);
      return;
    }
    setKeyframes(result.keyframes);
    setSelectedKeyframeId(result.keyframe.id);
    setStatusMessage(
      `${result.kind === "updated" ? "Updated" : "Added"} camera keyframe at ${result.keyframe.timeSeconds.toFixed(2)}s.`,
    );
  }, [fps, keyframes, playheadTimeSeconds]);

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
    setStatusMessage("Playing camera preview...");
    void (async () => {
      await controller.previewPath(clip, playheadTimeSeconds, (timeSeconds) => {
        setPlayheadTimeSecondsState(timeSeconds);
        setSelectedKeyframeId(
          findCameraKeyframeAtTime(clip.keyframes, timeSeconds, clip.fps)?.id ?? null,
        );
      });
      setStatusMessage("Preview complete.");
    })()
      .catch((error: unknown) => {
        console.error("Morph Lab camera preview failed.", error);
        setStatusMessage("Camera preview failed.");
      })
      .finally(() => setIsBusy(false));
  }, [clip, isBusy, keyframes.length, playheadTimeSeconds]);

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
        const loadedKeyframes = sortCameraKeyframes(loadedClip.keyframes);
        setKeyframes(loadedKeyframes);
        setSelectedKeyframeId(loadedKeyframes[0]?.id ?? null);
        setPlayheadTimeSecondsState(loadedKeyframes[0]?.timeSeconds ?? 0);
        setOutputAspectRatioState(loadedClip.output.aspectRatio);
        setOutputResolutionState(loadedClip.output.resolution);
        setPathSmoothnessState(clamp(loadedClip.pathSmoothness, 0, 1));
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
    setSelectedKeyframeId((current) => (current === id ? null : current));
    setStatusMessage("Removed camera keyframe.");
  }, []);

  const createLoopFromFirstKeyframe = useCallback(() => {
    const sorted = sortCameraKeyframes(keyframes);
    const first = sorted[0];
    if (!first) {
      setStatusMessage("Add a camera keyframe before creating a loop.");
      return;
    }

    const loopTime = durationSeconds;
    const endFrameEpsilon = 0.5 / fps;
    const loopKeyframe: CameraKeyframe = {
      ...first,
      id: crypto.randomUUID(),
      timeSeconds: loopTime,
    };
    const nextKeyframes = sortCameraKeyframes([
      ...sorted.filter((keyframe) => Math.abs(keyframe.timeSeconds - loopTime) > endFrameEpsilon),
      loopKeyframe,
    ]);
    setKeyframes(nextKeyframes);
    setSelectedKeyframeId(loopKeyframe.id);
    setPlayheadTimeSecondsState(loopTime);
    setStatusMessage(`Created a loop keyframe at ${loopTime.toFixed(2)}s from keyframe 1.`);
  }, [durationSeconds, fps, keyframes]);

  const setDurationSeconds = useCallback(
    (value: number) => {
      const latestKeyframeTime = keyframes.reduce(
        (latest, keyframe) => Math.max(latest, keyframe.timeSeconds),
        0,
      );
      const nextDuration = clamp(Math.max(value, latestKeyframeTime), 1, 60);
      setDurationSecondsState(nextDuration);
      setPlayheadTimeSecondsState((current) => clamp(current, 0, nextDuration));
    },
    [keyframes],
  );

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
      const nextTime = clamp(timeSeconds, 0, durationSeconds);
      const occupied = findCameraKeyframeAtTime(
        keyframes.filter((keyframe) => keyframe.id !== id),
        nextTime,
        fps,
      );
      if (occupied) {
        setStatusMessage(`A keyframe already exists at ${occupied.timeSeconds.toFixed(2)}s.`);
        return;
      }
      setKeyframes(
        sortCameraKeyframes(
          keyframes.map((keyframe) =>
            keyframe.id === id ? { ...keyframe, timeSeconds: nextTime } : keyframe,
          ),
        ),
      );
      if (selectedKeyframeId === id) {
        setPlayheadTimeSecondsState(nextTime);
      }
    },
    [durationSeconds, fps, keyframes, selectedKeyframeId],
  );

  const setKeyframeValues = useCallback(
    (id: string, values: Partial<Omit<CameraKeyframe, "id">>) => {
      setKeyframes((current) =>
        sortCameraKeyframes(
          current.map((keyframe) => {
            if (keyframe.id !== id) return keyframe;
            const position = values.position
              ? {
                  x: finiteOr(keyframe.position.x, values.position.x),
                  y: finiteOr(keyframe.position.y, values.position.y),
                  z: finiteOr(keyframe.position.z, values.position.z),
                }
              : keyframe.position;
            return {
              ...keyframe,
              ...values,
              fovDegrees: clamp(values.fovDegrees ?? keyframe.fovDegrees, 10, 140),
              pitchDegrees: clamp(values.pitchDegrees ?? keyframe.pitchDegrees, -89, 89),
              position,
              rollDegrees: clamp(values.rollDegrees ?? keyframe.rollDegrees, -180, 180),
              timeSeconds: clamp(values.timeSeconds ?? keyframe.timeSeconds, 0, durationSeconds),
              yawDegrees: clamp(values.yawDegrees ?? keyframe.yawDegrees, -180, 180),
            };
          }),
        ),
      );
    },
    [durationSeconds],
  );

  const setPlayheadTimeSeconds = useCallback(
    (timeSeconds: number) => {
      const nextTime = clamp(timeSeconds, 0, durationSeconds);
      setPlayheadTimeSecondsState(nextTime);
      setSelectedKeyframeId(findCameraKeyframeAtTime(keyframes, nextTime, fps)?.id ?? null);
      if (editorViewMode === "firstPerson") {
        controllerRef.current?.applyFrame(clip, nextTime);
      }
    },
    [clip, durationSeconds, editorViewMode, fps, keyframes],
  );

  const selectKeyframe = useCallback(
    (id: string | null) => {
      setSelectedKeyframeId(id);
      const keyframe = keyframes.find((candidate) => candidate.id === id);
      if (!keyframe) return;
      setPlayheadTimeSecondsState(keyframe.timeSeconds);
      if (editorViewMode === "firstPerson") {
        controllerRef.current?.applyFrame(clip, keyframe.timeSeconds);
      }
    },
    [clip, editorViewMode, keyframes],
  );

  const updateSelectedKeyframeFromCurrentView = useCallback(() => {
    const controller = controllerRef.current;
    const selected = keyframes.find((keyframe) => keyframe.id === selectedKeyframeId);
    if (!controller || !selected) {
      return;
    }
    const captured = controller.captureCurrentKeyframe(selected.timeSeconds);
    setKeyframeValues(selected.id, {
      fovDegrees: captured.fovDegrees,
      pitchDegrees: captured.pitchDegrees,
      position: captured.position,
      rollDegrees: captured.rollDegrees,
      yawDegrees: captured.yawDegrees,
    });
    setStatusMessage("Updated the selected keyframe from the current camera view.");
  }, [keyframes, selectedKeyframeId, setKeyframeValues]);

  const runAuthoringQa = useCallback(
    (seed = 12_345) => {
      const controller = controllerRef.current;
      if (!controller) {
        throw new Error("Camera QA is waiting for the 3D view.");
      }
      const report = runCameraTimelineQaProtocol({
        controller,
        durationSeconds,
        fps,
        seed,
      });
      setKeyframes(report.insertedKeyframes);
      setSelectedKeyframeId(report.updatedKeyframe.id);
      setPlayheadTimeSecondsState(report.updatedKeyframe.timeSeconds);
      setStatusMessage(
        `Camera QA ${report.status}: ${report.insertedKeyframes.length} keyframes, ${report.playbackSamples.length} playback samples, ${report.aspectRatios.length} output checks.`,
      );
      return report;
    },
    [durationSeconds, fps],
  );

  const setCinematicMode = useCallback((enabled: boolean) => {
    setEditorViewMode("firstPerson");
    setCinematicModeState(enabled);
  }, []);

  const setOutputAspectRatio = useCallback((value: CameraOutputAspectRatio) => {
    setOutputAspectRatioState(value);
  }, []);

  const setOutputResolution = useCallback((value: CameraOutputResolution) => {
    setOutputResolutionState(value);
  }, []);

  const setPathSmoothness = useCallback((value: number) => {
    setPathSmoothnessState(clamp(value, 0, 1));
  }, []);

  return {
    addCurrentKeyframe,
    canExport,
    canPreview,
    clearKeyframes,
    createLoopFromFirstKeyframe,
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
    pathSmoothness,
    playheadTimeSeconds,
    preview,
    registerController,
    removeKeyframe,
    runAuthoringQa,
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
    setPathSmoothness,
    setPlayheadTimeSeconds,
    selectedKeyframeId,
    setSelectedKeyframeId: selectKeyframe,
    statusMessage,
    updateSelectedKeyframeFromCurrentView,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}

function finiteOr(fallback: number, value: number): number {
  return Number.isFinite(value) ? value : fallback;
}
