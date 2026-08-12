import { useEffect } from "react";
import type { CameraOutputAspectRatio, CameraOutputResolution } from "../camera/cameraPathTypes";
import type { CameraPathRecorderState } from "../camera/useCameraPathRecorder";
import { type CameraTimelineQaReport, readAspectRatioQaMatrix } from "./cameraTimelineQa";

export interface MorphLabQaBridge {
  readonly camera: {
    readonly readState: () => CameraQaState;
    readonly runTimelineAuthoringQa: (seed?: number) => CameraTimelineQaReport;
    readonly setAspectRatio: (aspectRatio: CameraOutputAspectRatio) => CameraQaState;
    readonly setCinematicMode: (enabled: boolean) => CameraQaState;
    readonly setEditorViewMode: (mode: "firstPerson" | "overview") => CameraQaState;
    readonly setResolution: (resolution: CameraOutputResolution) => CameraQaState;
  };
  readonly readAspectRatioMatrix: () => ReturnType<typeof readAspectRatioQaMatrix>;
  readonly version: string;
}

export interface CameraQaState {
  readonly aspectRatio: CameraOutputAspectRatio;
  readonly durationSeconds: number;
  readonly editorViewMode: "firstPerson" | "overview";
  readonly fps: number;
  readonly height: number;
  readonly isCinematicMode: boolean;
  readonly keyframeCount: number;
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
  useEffect(() => {
    const enabled = new URLSearchParams(window.location.search).get("qa") === "1";
    if (!enabled) {
      return;
    }

    const readState = () => readCameraQaState(cameraPathRecorder);
    window.__MORPH_LAB_QA__ = {
      camera: {
        readState,
        runTimelineAuthoringQa: (seed?: number) => cameraPathRecorder.runAuthoringQa(seed),
        setAspectRatio: (aspectRatio) => {
          cameraPathRecorder.setOutputAspectRatio(aspectRatio);
          return readState();
        },
        setCinematicMode: (enabled) => {
          cameraPathRecorder.setCinematicMode(enabled);
          return readState();
        },
        setEditorViewMode: (mode) => {
          cameraPathRecorder.setEditorViewMode(mode);
          return readState();
        },
        setResolution: (resolution) => {
          cameraPathRecorder.setOutputResolution(resolution);
          return readState();
        },
      },
      readAspectRatioMatrix: readAspectRatioQaMatrix,
      version: appVersion,
    };

    return () => {
      window.__MORPH_LAB_QA__ = undefined;
    };
  }, [appVersion, cameraPathRecorder]);
}

function readCameraQaState(cameraPathRecorder: CameraPathRecorderState): CameraQaState {
  return {
    aspectRatio: cameraPathRecorder.outputSettings.aspectRatio,
    durationSeconds: cameraPathRecorder.durationSeconds,
    editorViewMode: cameraPathRecorder.editorViewMode,
    fps: cameraPathRecorder.fps,
    height: cameraPathRecorder.outputSettings.height,
    isCinematicMode: cameraPathRecorder.isCinematicMode,
    keyframeCount: cameraPathRecorder.keyframes.length,
    playheadTimeSeconds: cameraPathRecorder.playheadTimeSeconds,
    resolution: cameraPathRecorder.outputSettings.resolution,
    selectedKeyframeId: cameraPathRecorder.selectedKeyframeId,
    statusMessage: cameraPathRecorder.statusMessage,
    width: cameraPathRecorder.outputSettings.width,
  };
}
