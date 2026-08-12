import {
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  cloneElement,
  useId,
  useRef,
} from "react";
import type { CameraPathRecorderState } from "../../camera/useCameraPathRecorder";
import { CameraOutputFramingPanel } from "./CameraOutputFramingPanel";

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
        Build a path by choosing a playhead time, positioning the camera, and adding one complete
        camera pose. Each keyframe stores position, yaw, pitch, roll, and FOV.
      </p>
      <button
        className="camera-path-panel__editor-button"
        onClick={() => cameraPathRecorder.setCinematicMode(true)}
        type="button"
      >
        Open Cinematic Editor
      </button>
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
