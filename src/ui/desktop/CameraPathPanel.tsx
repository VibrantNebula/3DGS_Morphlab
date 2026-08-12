import type { CameraPathRecorderState } from "../../camera/useCameraPathRecorder";

export function CameraPathPanel({
  cameraPathRecorder,
}: {
  readonly cameraPathRecorder: CameraPathRecorderState;
}) {
  const output = cameraPathRecorder.outputSettings;

  return (
    <div className="perf-panel__settings" aria-label="Cinematic camera launcher">
      <button
        className="camera-path-panel__editor-button"
        onClick={() => cameraPathRecorder.setCinematicMode(true)}
        type="button"
      >
        Launch Cinematic Editor
      </button>
      <Metric label="Path" value={`${cameraPathRecorder.keyframes.length} keyframes`} />
      <Metric
        label="Output"
        value={`${output.aspectRatio} · ${output.width.toLocaleString()} x ${output.height.toLocaleString()}`}
      />
      <p className="perf-panel__note">{cameraPathRecorder.statusMessage}</p>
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
