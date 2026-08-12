import {
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  cloneElement,
  useId,
  useRef,
} from "react";
import type { CameraPathRampMode } from "../../camera/cameraPathTypes";
import type { CameraPathRecorderState } from "../../camera/useCameraPathRecorder";
import { CameraOutputFramingPanel } from "./CameraOutputFramingPanel";
import { CameraTrackEditor } from "./CameraTrackEditor";

const RAMP_OPTIONS: readonly { readonly label: string; readonly value: CameraPathRampMode }[] = [
  { label: "Continuous", value: "continuous" },
  { label: "Ease In / Out", value: "easeInOut" },
  { label: "Ease In", value: "easeIn" },
  { label: "Ease Out", value: "easeOut" },
  { label: "Hold", value: "hold" },
];

export function CameraPathPanel({
  cameraPathRecorder,
}: {
  readonly cameraPathRecorder: CameraPathRecorderState;
}) {
  const keyframes = cameraPathRecorder.keyframes;
  const output = cameraPathRecorder.outputSettings;
  const pathInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="perf-panel__settings" aria-label="Cinematic camera path settings">
      <input
        accept=".json,application/json"
        aria-label="Load camera path JSON"
        hidden
        onChange={(event) => {
          cameraPathRecorder.loadCameraPathFile(event.currentTarget.files?.[0] ?? null);
          event.currentTarget.value = "";
        }}
        ref={pathInputRef}
        type="file"
      />
      <p className="perf-panel__note">
        Desktop capture uses continuous ramps to preserve speed through intermediate keyframes;
        choose easing only when a segment should intentionally accelerate or settle.
      </p>
      <button
        className="camera-path-panel__editor-button"
        onClick={() => cameraPathRecorder.setCinematicMode(true)}
        type="button"
      >
        Open Cinematic Editor
      </button>
      <div className="splat-effect-transport">
        <button type="button" onClick={cameraPathRecorder.addCurrentKeyframe}>
          Add Current View
        </button>
        <button type="button" onClick={cameraPathRecorder.clearKeyframes}>
          Clear
        </button>
      </div>
      <ControlRow label={`Duration ${cameraPathRecorder.durationSeconds.toFixed(1)}s`}>
        <input
          max="60"
          min="1"
          onChange={(event) =>
            cameraPathRecorder.setDurationSeconds(event.currentTarget.valueAsNumber)
          }
          step="0.5"
          type="range"
          value={cameraPathRecorder.durationSeconds}
        />
      </ControlRow>
      <ControlRow label={`FPS ${cameraPathRecorder.fps}`}>
        <input
          max="60"
          min="12"
          onChange={(event) => cameraPathRecorder.setFps(event.currentTarget.valueAsNumber)}
          step="1"
          type="range"
          value={cameraPathRecorder.fps}
        />
      </ControlRow>
      <CameraOutputFramingPanel cameraPathRecorder={cameraPathRecorder} />
      <Metric label="Frame Count" value={cameraPathRecorder.frameCount.toLocaleString()} />
      <Metric label="Keyframes" value={keyframes.length.toString()} />
      <CameraTrackEditor
        durationSeconds={cameraPathRecorder.durationSeconds}
        keyframes={keyframes}
      />
      <div className="camera-path-panel__keyframes">
        {keyframes.length === 0 ? (
          <p className="perf-panel__note">No camera keyframes yet.</p>
        ) : (
          keyframes.map((keyframe, index) => (
            <div className="camera-path-panel__keyframe" key={keyframe.id}>
              <div>
                <strong>{`Keyframe ${index + 1}`}</strong>
                <span>{formatPose(keyframe)}</span>
              </div>
              <label>
                <span>Time</span>
                <input
                  max={cameraPathRecorder.durationSeconds}
                  min="0"
                  onChange={(event) =>
                    cameraPathRecorder.setKeyframeTime(
                      keyframe.id,
                      event.currentTarget.valueAsNumber,
                    )
                  }
                  step="0.1"
                  type="number"
                  value={keyframe.timeSeconds}
                />
              </label>
              <label>
                <span>Ramp Out</span>
                <select
                  disabled={index === keyframes.length - 1}
                  onChange={(event) =>
                    cameraPathRecorder.setKeyframeRamp(
                      keyframe.id,
                      event.currentTarget.value as CameraPathRampMode,
                    )
                  }
                  value={keyframe.rampToNext}
                >
                  {RAMP_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                aria-label={`Remove camera keyframe ${index + 1}`}
                onClick={() => cameraPathRecorder.removeKeyframe(keyframe.id)}
                type="button"
              >
                Remove
              </button>
            </div>
          ))
        )}
      </div>
      <div className="splat-effect-transport">
        <button
          disabled={!cameraPathRecorder.canPreview}
          onClick={cameraPathRecorder.preview}
          type="button"
        >
          Preview
        </button>
        <button
          disabled={!cameraPathRecorder.canExport}
          onClick={cameraPathRecorder.exportVideo}
          type="button"
        >
          Export Video ZIP
        </button>
      </div>
      <div className="splat-effect-transport">
        <button
          disabled={keyframes.length === 0 || cameraPathRecorder.isBusy}
          onClick={cameraPathRecorder.downloadCameraPathJson}
          type="button"
        >
          Save Path JSON
        </button>
        <button
          disabled={cameraPathRecorder.isBusy}
          onClick={() => pathInputRef.current?.click()}
          type="button"
        >
          Load Path JSON
        </button>
      </div>
      <p className="perf-panel__note">{cameraPathRecorder.statusMessage}</p>
      <p className="perf-panel__note">
        Export target: {output.width.toLocaleString()} x {output.height.toLocaleString()} at{" "}
        {cameraPathRecorder.fps} FPS,{" "}
        {(cameraPathRecorder.exportSettings.videoBitsPerSecond / 1_000_000).toFixed(0)} Mbps video.
        HQ splats: {cameraPathRecorder.exportSettings.preferHighQualitySplats ? "On" : "Off"}.
      </p>
      {cameraPathRecorder.exportResult ? (
        <a
          className="camera-path-panel__download"
          download={cameraPathRecorder.exportResult.fileName}
          href={cameraPathRecorder.exportResult.objectUrl}
        >
          Download {cameraPathRecorder.exportResult.fileName}
        </a>
      ) : null}
    </div>
  );
}

function formatPose(keyframe: {
  readonly fovDegrees: number;
  readonly position: { readonly x: number; readonly y: number; readonly z: number };
  readonly rollDegrees: number;
}): string {
  return `pos ${keyframe.position.x.toFixed(2)}, ${keyframe.position.y.toFixed(
    2,
  )}, ${keyframe.position.z.toFixed(2)} / fov ${keyframe.fovDegrees.toFixed(
    0,
  )} / roll ${keyframe.rollDegrees.toFixed(0)}`;
}

function Metric({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="perf-panel__metric">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function ControlRow({
  children,
  label,
}: {
  readonly children: ReactElement<InputHTMLAttributes<HTMLInputElement>>;
  readonly label: string;
}) {
  const generatedId = useId();
  const controlId = children.props.id ?? generatedId;
  return (
    <div className="perf-panel__control">
      <label htmlFor={controlId}>{label}</label>
      {cloneElement(children, { id: controlId })}
    </div>
  );
}
