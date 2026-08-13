import { useEffect, useLayoutEffect, useRef } from "react";
import type {
  CameraKeyframe,
  CameraOutputAspectRatio,
  CameraOutputResolution,
  CinematicEffectClip,
  CinematicEffectKind,
} from "../camera/cameraPathTypes";
import type { CameraPathRecorderState } from "../camera/useCameraPathRecorder";
import { type CameraTimelineQaReport, readAspectRatioQaMatrix } from "./cameraTimelineQa";

export interface MorphLabQaBridge {
  readonly camera: {
    readonly readState: () => CameraQaState;
    readonly addEffectClip: (kind: CinematicEffectKind) => CameraQaState;
    readonly captureEffectKeyframe: () => CameraQaState;
    readonly runTimelineAuthoringQa: (seed?: number) => CameraTimelineQaReport;
    readonly setAspectRatio: (aspectRatio: CameraOutputAspectRatio) => CameraQaState;
    readonly setCinematicMode: (enabled: boolean) => CameraQaState;
    readonly setEditorViewMode: (mode: "firstPerson" | "overview") => CameraQaState;
    readonly setGuides: (enabled: boolean) => CameraQaState;
    readonly setPlayheadTime: (timeSeconds: number) => CameraQaState;
    readonly setResolution: (resolution: CameraOutputResolution) => CameraQaState;
  };
  readonly readAspectRatioMatrix: () => ReturnType<typeof readAspectRatioQaMatrix>;
  readonly version: string;
}

export interface CameraQaState {
  readonly aspectRatio: CameraOutputAspectRatio;
  readonly durationSeconds: number;
  readonly editorViewMode: "firstPerson" | "overview";
  readonly effectClips: readonly CinematicEffectClip[];
  readonly fps: number;
  readonly height: number;
  readonly isCinematicMode: boolean;
  readonly keyframes: readonly CameraKeyframe[];
  readonly keyframeCount: number;
  readonly guidesEnabled: boolean;
  readonly pathSmoothness: number;
  readonly playheadTimeSeconds: number;
  readonly resolution: CameraOutputResolution;
  readonly selectedKeyframeId: string | null;
  readonly statusMessage: string;
  readonly width: number;
}

declare global {
  interface Window {
    __MORPH_LAB_QA__: MorphLabQaBridge | undefined;
  }
}

export function useMorphLabQaBridge({
  appVersion,
  cameraPathRecorder,
}: {
  readonly appVersion: string;
  readonly cameraPathRecorder: CameraPathRecorderState;
}) {
  const cameraPathRecorderRef = useRef(cameraPathRecorder);

  useEffect(() => {
    cameraPathRecorderRef.current = cameraPathRecorder;
  }, [cameraPathRecorder]);

  useLayoutEffect(() => {
    const enabled = new URLSearchParams(window.location.search).get("qa") === "1";
    if (!enabled) {
      return;
    }

    const readState = () => readCameraQaState(cameraPathRecorderRef.current);
    window.__MORPH_LAB_QA__ = {
      camera: {
        addEffectClip: (kind) => {
          cameraPathRecorderRef.current.addEffectClip(kind);
          return readState();
        },
        captureEffectKeyframe: () => {
          cameraPathRecorderRef.current.addOrUpdateEffectKeyframe();
          return readState();
        },
        readState,
        runTimelineAuthoringQa: (seed?: number) =>
          cameraPathRecorderRef.current.runAuthoringQa(seed),
        setAspectRatio: (aspectRatio) => {
          cameraPathRecorderRef.current.setOutputAspectRatio(aspectRatio);
          return readState();
        },
        setCinematicMode: (enabled) => {
          cameraPathRecorderRef.current.setCinematicMode(enabled);
          return readState();
        },
        setEditorViewMode: (mode) => {
          cameraPathRecorderRef.current.setEditorViewMode(mode);
          return readState();
        },
        setGuides: (enabled) => {
          cameraPathRecorderRef.current.setCompositionGuide("enabled", enabled);
          return readState();
        },
        setPlayheadTime: (timeSeconds) => {
          cameraPathRecorderRef.current.setPlayheadTimeSeconds(timeSeconds);
          return readState();
        },
        setResolution: (resolution) => {
          cameraPathRecorderRef.current.setOutputResolution(resolution);
          return readState();
        },
      },
      readAspectRatioMatrix: readAspectRatioQaMatrix,
      version: appVersion,
    };

    return () => {
      window.__MORPH_LAB_QA__ = undefined;
    };
  }, [appVersion]);
}

function readCameraQaState(cameraPathRecorder: CameraPathRecorderState): CameraQaState {
  return {
    aspectRatio: cameraPathRecorder.outputSettings.aspectRatio,
    durationSeconds: cameraPathRecorder.durationSeconds,
    editorViewMode: cameraPathRecorder.editorViewMode,
    effectClips: cameraPathRecorder.effectClips,
    fps: cameraPathRecorder.fps,
    height: cameraPathRecorder.outputSettings.height,
    isCinematicMode: cameraPathRecorder.isCinematicMode,
    guidesEnabled: cameraPathRecorder.outputSettings.guides.enabled,
    keyframes: cameraPathRecorder.keyframes,
    keyframeCount: cameraPathRecorder.keyframes.length,
    pathSmoothness: cameraPathRecorder.pathSmoothness,
    playheadTimeSeconds: cameraPathRecorder.playheadTimeSeconds,
    resolution: cameraPathRecorder.outputSettings.resolution,
    selectedKeyframeId: cameraPathRecorder.selectedKeyframeId,
    statusMessage: cameraPathRecorder.statusMessage,
    width: cameraPathRecorder.outputSettings.width,
  };
}
