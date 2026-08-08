import type { ReactNode } from "react";
import type { CameraPathRecorderState } from "../../camera/useCameraPathRecorder";

export function CameraPathPanel({
  cameraPathRecorder,
}: {
  readonly cameraPathRecorder: CameraPathRecorderState;
}) {
  const keyframes = cameraPathRecorder.keyframes;

  return (
    <div className="perf-panel__settings" aria-label="Cinematic camera path settings">
      <p className="perf-panel__note">
        Desktop capture prototype. Add camera keyframes, preview the move, then export the current
        WebGL view as MP4 when supported by the browser.
      </p>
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
      <Metric label="Frame Count" value={cameraPathRecorder.frameCount.toLocaleString()} />
      <Metric label="Keyframes" value={keyframes.length.toString()} />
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
          Export Video
        </button>
      </div>
      <p className="perf-panel__note">{cameraPathRecorder.statusMessage}</p>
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
}): string {
  return `pos ${keyframe.position.x.toFixed(2)}, ${keyframe.position.y.toFixed(
    2,
  )}, ${keyframe.position.z.toFixed(2)} / fov ${keyframe.fovDegrees.toFixed(0)}`;
}

function Metric({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="perf-panel__metric">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function ControlRow({ children, label }: { readonly children: ReactNode; readonly label: string }) {
  return (
    <div className="perf-panel__control">
      <span>{label}</span>
      {children}
    </div>
  );
}
