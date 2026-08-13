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
import { canStartCameraPreview, previewCameraPathFromStart } from "./cameraPathPreview";
import { cameraKeyframePoseDiffers } from "./cameraPathSceneEditorMath";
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
  CinematicEffectClip,
  CinematicEffectKind,
  CinematicEffectSnapshot,
} from "./cameraPathTypes";
import { readCinematicEffectFrame, sortCinematicEffectClips } from "./cinematicEffectTimeline";

const DEFAULT_DURATION_SECONDS = 6;
const DEFAULT_FPS = 30;
const DEFAULT_VIDEO_BITS_PER_SECOND = 30_000_000;
const DEFAULT_PREFER_HIGH_QUALITY_SPLATS = true;
const MAX_KEYFRAMES = 100;
const DEFAULT_OUTPUT_ASPECT_RATIO: CameraOutputAspectRatio = "16:9";
const DEFAULT_OUTPUT_RESOLUTION: CameraOutputResolution = "1080p";
const DEFAULT_PATH_SMOOTHNESS = 1;
const DEFAULT_COMPOSITION_GUIDES: CameraCompositionGuides = {
  centerCrossEnabled: true,
  dimOutsideFrame: true,
  enabled: true,
  thirdsEnabled: true,
};
const DEFAULT_EXPORT_SETTINGS: CameraVideoExportSettings = {
  preferHighQualitySplats: DEFAULT_PREFER_HIGH_QUALITY_SPLATS,
  videoBitsPerSecond: DEFAULT_VIDEO_BITS_PER_SECOND,
};

export interface CameraPathRecorderOptions {
  readonly applyEffectFrame?: (
    frame: ReturnType<typeof readCinematicEffectFrame>,
    syncUi: boolean,
  ) => void;
  readonly captureEffectSnapshot?: (kind: CinematicEffectKind) => CinematicEffectSnapshot;
  readonly prepareHighQualityRender?: () => Promise<(() => void) | undefined>;
}

export interface CameraPathRecorderState {
  readonly canExport: boolean;
  readonly canPreview: boolean;
  readonly durationSeconds: number;
  readonly exportSettings: CameraVideoExportSettings;
  readonly exportResult: CameraPathExportResult | null;
  readonly editorViewMode: CameraEditorViewMode;
  readonly effectClips: readonly CinematicEffectClip[];
  readonly fps: number;
  readonly frameCount: number;
  readonly isBusy: boolean;
  readonly isPreviewing: boolean;
  readonly isCinematicMode: boolean;
  readonly keyframes: readonly CameraKeyframe[];
  readonly outputSettings: CameraOutputSettings;
  readonly pathSmoothness: number;
  readonly playheadTimeSeconds: number;
  readonly selectedKeyframeId: string | null;
  readonly selectedKeyframeViewDirty: boolean;
  readonly selectedEffectClipId: string | null;
  readonly selectedEffectKeyframeId: string | null;
  readonly statusMessage: string;
  readonly addCurrentKeyframe: () => void;
  readonly addEffectClip: (kind: CinematicEffectKind) => void;
  readonly addOrUpdateEffectKeyframe: () => void;
  readonly clearKeyframes: () => void;
  readonly createLoopFromFirstKeyframe: () => void;
  readonly downloadCameraPathJson: () => void;
  readonly exportVideo: () => void;
  readonly loadCameraPathFile: (file: File | null) => void;
  readonly preview: () => void;
  readonly registerController: (controller: CameraPathControllerApi | null) => void;
  readonly removeKeyframe: (id: string) => void;
  readonly removeEffectClip: (id: string) => void;
  readonly removeEffectKeyframe: (id: string) => void;
  readonly runAuthoringQa: (seed?: number) => CameraTimelineQaReport;
  readonly setCompositionGuide: (key: keyof CameraCompositionGuides, value: boolean) => void;
  readonly setDurationSeconds: (durationSeconds: number) => void;
  readonly setEditorViewMode: (mode: CameraEditorViewMode) => void;
  readonly setEffectClipRange: (
    id: string,
    startTimeSeconds: number,
    endTimeSeconds: number,
  ) => void;
  readonly setEffectKeyframeSnapshot: (id: string, snapshot: CinematicEffectSnapshot) => void;
  readonly setEffectKeyframeTime: (id: string, timeSeconds: number) => void;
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
  readonly setSelectedEffectClipId: (id: string | null) => void;
  readonly setSelectedEffectKeyframeId: (id: string | null) => void;
  readonly updateSelectedKeyframeFromCurrentView: () => void;
}

export function useCameraPathRecorder(
  options: CameraPathRecorderOptions = {},
): CameraPathRecorderState {
  const controllerRef = useRef<CameraPathControllerApi | null>(null);
  const previewRequestIdRef = useRef(0);
  const [compositionGuides, setCompositionGuides] = useState(DEFAULT_COMPOSITION_GUIDES);
  const [durationSeconds, setDurationSecondsState] = useState(DEFAULT_DURATION_SECONDS);
  const [editorViewMode, setEditorViewMode] = useState<CameraEditorViewMode>("firstPerson");
  const [effectClips, setEffectClips] = useState<readonly CinematicEffectClip[]>([]);
  const [exportSettings, setExportSettings] =
    useState<CameraVideoExportSettings>(DEFAULT_EXPORT_SETTINGS);
  const [exportResult, setExportResult] = useState<CameraPathExportResult | null>(null);
  const [fps, setFpsState] = useState(DEFAULT_FPS);
  const [isBusy, setIsBusy] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isCinematicMode, setCinematicModeState] = useState(false);
  const [keyframes, setKeyframes] = useState<readonly CameraKeyframe[]>([]);
  const [outputAspectRatio, setOutputAspectRatioState] = useState<CameraOutputAspectRatio>(
    DEFAULT_OUTPUT_ASPECT_RATIO,
  );
  const [outputResolution, setOutputResolutionState] =
    useState<CameraOutputResolution>(DEFAULT_OUTPUT_RESOLUTION);
  const [pathSmoothness, setPathSmoothnessState] = useState(DEFAULT_PATH_SMOOTHNESS);
  const [statusMessage, setStatusMessage] = useState(
    "Add two camera keyframes or start with an effect clip.",
  );
  const [playheadTimeSeconds, setPlayheadTimeSecondsState] = useState(0);
  const [selectedKeyframeId, setSelectedKeyframeId] = useState<string | null>(null);
  const [selectedKeyframeViewDirty, setSelectedKeyframeViewDirty] = useState(false);
  const [selectedEffectClipId, setSelectedEffectClipIdState] = useState<string | null>(null);
  const [selectedEffectKeyframeId, setSelectedEffectKeyframeIdState] = useState<string | null>(
    null,
  );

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
      effectClips: sortCinematicEffectClips(effectClips),
      exportSettings,
      fps,
      keyframes: sortCameraKeyframes(keyframes),
      output: outputSettings,
      pathSmoothness,
    }),
    [durationSeconds, effectClips, exportSettings, fps, keyframes, outputSettings, pathSmoothness],
  );
  const hasPreviewContent = keyframes.length >= 2 || effectClips.length > 0;
  const canPreview = canStartCameraPreview({ hasContent: hasPreviewContent, isBusy, isPreviewing });
  const canExport = hasPreviewContent && !isBusy;

  useEffect(() => {
    if (isBusy || !isCinematicMode || editorViewMode !== "firstPerson" || !selectedKeyframeId) {
      return;
    }
    const selected = keyframes.find((keyframe) => keyframe.id === selectedKeyframeId);
    if (!selected) return;
    controllerRef.current?.applyFrame(clip, selected.timeSeconds);
  }, [clip, editorViewMode, isBusy, isCinematicMode, keyframes, selectedKeyframeId]);

  const registerController = useCallback((controller: CameraPathControllerApi | null) => {
    controllerRef.current = controller;
  }, []);

  useEffect(() => {
    if (!isCinematicMode || isBusy || editorViewMode !== "firstPerson" || !selectedKeyframeId) {
      setSelectedKeyframeViewDirty(false);
      return;
    }
    const selected = keyframes.find((keyframe) => keyframe.id === selectedKeyframeId);
    if (!selected) {
      setSelectedKeyframeViewDirty(false);
      return;
    }
    const intervalId = window.setInterval(() => {
      const current = controllerRef.current?.captureCurrentKeyframe(selected.timeSeconds);
      if (current && cameraKeyframePoseDiffers(selected, current)) {
        setSelectedKeyframeViewDirty(true);
      }
    }, 180);
    return () => window.clearInterval(intervalId);
  }, [editorViewMode, isBusy, isCinematicMode, keyframes, selectedKeyframeId]);

  const applyEffectAtTime = useCallback(
    (timeSeconds: number, syncUi: boolean) => {
      if (!options.applyEffectFrame || effectClips.length === 0) return;
      options.applyEffectFrame(readCinematicEffectFrame(effectClips, timeSeconds), syncUi);
    },
    [effectClips, options.applyEffectFrame],
  );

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
    setSelectedKeyframeViewDirty(false);
    setSelectedEffectClipIdState(null);
    setSelectedEffectKeyframeIdState(null);
    setStatusMessage(
      `${result.kind === "updated" ? "Updated" : "Added"} camera keyframe at ${result.keyframe.timeSeconds.toFixed(2)}s.`,
    );
  }, [fps, keyframes, playheadTimeSeconds]);

  const addEffectClip = useCallback(
    (kind: CinematicEffectKind) => {
      if (!options.captureEffectSnapshot) return;
      const startTimeSeconds = Math.min(playheadTimeSeconds, Math.max(0, durationSeconds - 0.25));
      const nextClipStart = effectClips
        .map((clip) => clip.startTimeSeconds)
        .filter((timeSeconds) => timeSeconds > startTimeSeconds + 0.0001)
        .sort((left, right) => left - right)[0];
      const endTimeSeconds = nextClipStart ?? durationSeconds;
      const keyframeId = crypto.randomUUID();
      const initialSnapshot = createInitialEffectSnapshot(
        kind,
        options.captureEffectSnapshot(kind),
      );
      const effectClip: CinematicEffectClip = {
        endTimeSeconds,
        id: crypto.randomUUID(),
        keyframes: [
          {
            id: keyframeId,
            snapshot: initialSnapshot,
            timeSeconds: startTimeSeconds,
          },
        ],
        kind,
        startTimeSeconds,
      };
      setEffectClips((current) =>
        sortCinematicEffectClips([
          ...current
            .filter((clip) => Math.abs(clip.startTimeSeconds - startTimeSeconds) > 0.0001)
            .map((clip) =>
              clip.startTimeSeconds < startTimeSeconds && clip.endTimeSeconds > startTimeSeconds
                ? {
                    ...clip,
                    endTimeSeconds: startTimeSeconds,
                    keyframes: clip.keyframes.filter(
                      (keyframe) => keyframe.timeSeconds <= startTimeSeconds,
                    ),
                  }
                : clip,
            ),
          effectClip,
        ]),
      );
      setSelectedEffectClipIdState(effectClip.id);
      setSelectedEffectKeyframeIdState(keyframeId);
      setSelectedKeyframeId(null);
      setStatusMessage(`Added ${readEffectKindLabel(kind)} clip.`);
      options.applyEffectFrame?.(readCinematicEffectFrame([effectClip], startTimeSeconds), true);
    },
    [durationSeconds, effectClips, options, playheadTimeSeconds],
  );

  const addOrUpdateEffectKeyframe = useCallback(() => {
    if (!selectedEffectClipId || !options.captureEffectSnapshot) return;
    const effectClip = effectClips.find((candidate) => candidate.id === selectedEffectClipId);
    if (!effectClip) return;
    const timeSeconds = clamp(
      playheadTimeSeconds,
      effectClip.startTimeSeconds,
      effectClip.endTimeSeconds,
    );
    const occupied = effectClip.keyframes.find(
      (keyframe) => Math.abs(keyframe.timeSeconds - timeSeconds) <= 0.5 / fps,
    );
    const keyframeId = occupied?.id ?? crypto.randomUUID();
    const nextKeyframe = {
      id: keyframeId,
      snapshot: options.captureEffectSnapshot(effectClip.kind),
      timeSeconds,
    };
    setEffectClips((current) =>
      sortCinematicEffectClips(
        current.map((candidate) =>
          candidate.id === effectClip.id
            ? {
                ...candidate,
                keyframes: [
                  ...candidate.keyframes.filter((keyframe) => keyframe.id !== keyframeId),
                  nextKeyframe,
                ].sort((left, right) => left.timeSeconds - right.timeSeconds),
              }
            : candidate,
        ),
      ),
    );
    setSelectedEffectKeyframeIdState(keyframeId);
    setStatusMessage(
      `${occupied ? "Updated" : "Added"} effect keyframe at ${timeSeconds.toFixed(2)}s.`,
    );
  }, [effectClips, fps, options, playheadTimeSeconds, selectedEffectClipId]);

  const clearKeyframes = useCallback(() => {
    setExportResult((current) => {
      if (current) {
        URL.revokeObjectURL(current.objectUrl);
      }
      return null;
    });
    setKeyframes([]);
    setSelectedKeyframeId(null);
    setSelectedKeyframeViewDirty(false);
    setPlayheadTimeSecondsState(0);
    setStatusMessage("Camera path cleared.");
  }, []);

  const preview = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller || !canPreview) {
      return;
    }

    const requestId = previewRequestIdRef.current + 1;
    previewRequestIdRef.current = requestId;
    const previewStartTimeSeconds = 0;
    setPlayheadTimeSecondsState(previewStartTimeSeconds);
    setSelectedKeyframeId(
      findCameraKeyframeAtTime(clip.keyframes, previewStartTimeSeconds, clip.fps)?.id ?? null,
    );
    applyEffectAtTime(previewStartTimeSeconds, false);
    setIsBusy(true);
    setIsPreviewing(true);
    setStatusMessage("Playing cinematic preview...");
    void (async () => {
      await previewCameraPathFromStart(controller, clip, (timeSeconds) => {
        applyEffectAtTime(timeSeconds, false);
        setPlayheadTimeSecondsState(timeSeconds);
        setSelectedKeyframeId(
          findCameraKeyframeAtTime(clip.keyframes, timeSeconds, clip.fps)?.id ?? null,
        );
      });
      if (previewRequestIdRef.current === requestId) {
        setStatusMessage("Preview complete.");
      }
    })()
      .catch((error: unknown) => {
        if (previewRequestIdRef.current === requestId) {
          console.error("Morph Lab camera preview failed.", error);
          setStatusMessage("Cinematic preview failed.");
        }
      })
      .finally(() => {
        if (previewRequestIdRef.current === requestId) {
          setIsPreviewing(false);
          setIsBusy(false);
        }
      });
  }, [applyEffectAtTime, canPreview, clip]);

  const exportVideo = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller || (keyframes.length < 2 && effectClips.length === 0) || isBusy) {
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
        const video = await controller.exportPath(clip, (timeSeconds) => {
          applyEffectAtTime(timeSeconds, false);
        });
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
  }, [
    applyEffectAtTime,
    clip,
    effectClips.length,
    fps,
    frameCount,
    isBusy,
    keyframes.length,
    options,
  ]);

  const downloadCameraPathJson = useCallback(() => {
    if (keyframes.length === 0 && effectClips.length === 0) {
      setStatusMessage("Add a camera keyframe or effect clip before saving JSON.");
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
  }, [clip, effectClips.length, keyframes.length]);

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
        const loadedEffectClips = sortCinematicEffectClips(loadedClip.effectClips);
        setKeyframes(loadedKeyframes);
        setEffectClips(loadedEffectClips);
        setSelectedKeyframeId(loadedKeyframes[0]?.id ?? null);
        setSelectedEffectClipIdState(null);
        setSelectedEffectKeyframeIdState(null);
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

  const removeEffectClip = useCallback(
    (id: string) => {
      const next = effectClips.filter((clip) => clip.id !== id);
      setEffectClips(next);
      setSelectedEffectClipIdState((current) => (current === id ? null : current));
      setSelectedEffectKeyframeIdState(null);
      options.applyEffectFrame?.(readCinematicEffectFrame(next, playheadTimeSeconds), true);
      setStatusMessage("Removed effect clip.");
    },
    [effectClips, options.applyEffectFrame, playheadTimeSeconds],
  );

  const removeEffectKeyframe = useCallback((id: string) => {
    setEffectClips((current) =>
      current.map((clip) => ({
        ...clip,
        keyframes: clip.keyframes.filter((keyframe) => keyframe.id !== id),
      })),
    );
    setSelectedEffectKeyframeIdState((current) => (current === id ? null : current));
    setStatusMessage("Removed effect keyframe.");
  }, []);

  const setEffectClipRange = useCallback(
    (id: string, startTimeSeconds: number, endTimeSeconds: number) => {
      const start = clamp(startTimeSeconds, 0, Math.max(0, durationSeconds - 0.05));
      const end = clamp(endTimeSeconds, start + 0.05, durationSeconds);
      setEffectClips((current) =>
        sortCinematicEffectClips(
          current.map((clip) =>
            clip.id === id
              ? {
                  ...clip,
                  endTimeSeconds: end,
                  keyframes: clip.keyframes.map((keyframe) => ({
                    ...keyframe,
                    timeSeconds: clamp(keyframe.timeSeconds, start, end),
                  })),
                  startTimeSeconds: start,
                }
              : clip,
          ),
        ),
      );
    },
    [durationSeconds],
  );

  const setEffectKeyframeTime = useCallback((id: string, timeSeconds: number) => {
    setEffectClips((current) =>
      current.map((clip) => ({
        ...clip,
        keyframes: clip.keyframes
          .map((keyframe) =>
            keyframe.id === id
              ? {
                  ...keyframe,
                  timeSeconds: clamp(timeSeconds, clip.startTimeSeconds, clip.endTimeSeconds),
                }
              : keyframe,
          )
          .sort((left, right) => left.timeSeconds - right.timeSeconds),
      })),
    );
  }, []);

  const setEffectKeyframeSnapshot = useCallback(
    (id: string, snapshot: CinematicEffectSnapshot) => {
      const next = effectClips.map((clip) => ({
        ...clip,
        keyframes: clip.keyframes.map((keyframe) =>
          keyframe.id === id ? { ...keyframe, snapshot } : keyframe,
        ),
      }));
      setEffectClips(next);
      options.applyEffectFrame?.(readCinematicEffectFrame(next, playheadTimeSeconds), true);
    },
    [effectClips, options.applyEffectFrame, playheadTimeSeconds],
  );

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
      const latestEffectTime = effectClips.reduce(
        (latest, effectClip) => Math.max(latest, effectClip.endTimeSeconds),
        0,
      );
      const nextDuration = clamp(Math.max(value, latestKeyframeTime, latestEffectTime), 1, 60);
      setDurationSecondsState(nextDuration);
      setPlayheadTimeSecondsState((current) => clamp(current, 0, nextDuration));
    },
    [effectClips, keyframes],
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
      if (id === selectedKeyframeId) {
        setSelectedKeyframeViewDirty(true);
      }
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
    [durationSeconds, selectedKeyframeId],
  );

  const setPlayheadTimeSeconds = useCallback(
    (timeSeconds: number) => {
      const nextTime = clamp(timeSeconds, 0, durationSeconds);
      setPlayheadTimeSecondsState(nextTime);
      setSelectedKeyframeId(findCameraKeyframeAtTime(keyframes, nextTime, fps)?.id ?? null);
      setSelectedKeyframeViewDirty(false);
      applyEffectAtTime(nextTime, true);
      if (editorViewMode === "firstPerson") {
        controllerRef.current?.applyFrame(clip, nextTime);
      }
    },
    [applyEffectAtTime, clip, durationSeconds, editorViewMode, fps, keyframes],
  );

  const selectKeyframe = useCallback(
    (id: string | null) => {
      setSelectedKeyframeId(id);
      setSelectedKeyframeViewDirty(false);
      setSelectedEffectClipIdState(null);
      setSelectedEffectKeyframeIdState(null);
      const keyframe = keyframes.find((candidate) => candidate.id === id);
      if (!keyframe) return;
      setPlayheadTimeSecondsState(keyframe.timeSeconds);
      if (editorViewMode === "firstPerson") {
        controllerRef.current?.applyFrame(clip, keyframe.timeSeconds);
      }
    },
    [clip, editorViewMode, keyframes],
  );

  const selectEffectClip = useCallback(
    (id: string | null) => {
      setSelectedEffectClipIdState(id);
      setSelectedKeyframeId(null);
      const effectClip = effectClips.find((candidate) => candidate.id === id);
      const keyframe = effectClip?.keyframes[0];
      setSelectedEffectKeyframeIdState(keyframe?.id ?? null);
      if (keyframe) {
        setPlayheadTimeSecondsState(keyframe.timeSeconds);
        applyEffectAtTime(keyframe.timeSeconds, true);
      }
    },
    [applyEffectAtTime, effectClips],
  );

  const selectEffectKeyframe = useCallback(
    (id: string | null) => {
      setSelectedEffectKeyframeIdState(id);
      setSelectedKeyframeId(null);
      const effectClip = effectClips.find((clip) =>
        clip.keyframes.some((keyframe) => keyframe.id === id),
      );
      const keyframe = effectClip?.keyframes.find((candidate) => candidate.id === id);
      if (!effectClip || !keyframe) return;
      setSelectedEffectClipIdState(effectClip.id);
      setPlayheadTimeSecondsState(keyframe.timeSeconds);
      applyEffectAtTime(keyframe.timeSeconds, true);
    },
    [applyEffectAtTime, effectClips],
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
    setSelectedKeyframeViewDirty(false);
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
    setSelectedKeyframeViewDirty(false);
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
    addEffectClip,
    addOrUpdateEffectKeyframe,
    canExport,
    canPreview,
    clearKeyframes,
    createLoopFromFirstKeyframe,
    durationSeconds,
    downloadCameraPathJson,
    editorViewMode,
    effectClips,
    exportSettings,
    exportResult,
    exportVideo,
    fps,
    frameCount,
    isBusy,
    isPreviewing,
    isCinematicMode,
    keyframes,
    loadCameraPathFile,
    outputSettings,
    pathSmoothness,
    playheadTimeSeconds,
    preview,
    registerController,
    removeKeyframe,
    removeEffectClip,
    removeEffectKeyframe,
    runAuthoringQa,
    setCompositionGuide,
    setDurationSeconds,
    setEditorViewMode,
    setEffectClipRange,
    setEffectKeyframeSnapshot,
    setEffectKeyframeTime,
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
    selectedKeyframeViewDirty,
    selectedEffectClipId,
    selectedEffectKeyframeId,
    setSelectedKeyframeId: selectKeyframe,
    setSelectedEffectClipId: selectEffectClip,
    setSelectedEffectKeyframeId: selectEffectKeyframe,
    statusMessage,
    updateSelectedKeyframeFromCurrentView,
  };
}

function readEffectKindLabel(kind: CinematicEffectKind): string {
  if (kind === "fractalReveal") return "Fractal Reveal";
  if (kind === "idleFractals") return "Idle Fractals";
  if (kind === "sceneMorph") return "Scene Morph";
  return "Displacement";
}

function createInitialEffectSnapshot(
  kind: CinematicEffectKind,
  snapshot: CinematicEffectSnapshot,
): CinematicEffectSnapshot {
  if (snapshot.morph) {
    const progress = kind === "idleFractals" ? 0.5 : 0;
    return {
      ...snapshot,
      morph: {
        ...snapshot.morph,
        elapsedSeconds: progress * snapshot.morph.durationSeconds,
        progress,
      },
    };
  }
  if (snapshot.splat) {
    return {
      ...snapshot,
      splat: {
        ...snapshot.splat,
        timeline: {
          ...snapshot.splat.timeline,
          elapsedSeconds: 0,
          progress: 0,
        },
      },
    };
  }
  return snapshot;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}

function finiteOr(fallback: number, value: number): number {
  return Number.isFinite(value) ? value : fallback;
}
