import type { CameraOutputAspectRatio, CameraOutputResolution } from "../../camera/cameraPathTypes";
import type { CameraPathRecorderState } from "../../camera/useCameraPathRecorder";

const ASPECT_RATIO_OPTIONS: readonly CameraOutputAspectRatio[] = [
  "16:9",
  "9:16",
  "1:1",
  "4:5",
  "5:4",
  "4:3",
];
const RESOLUTION_OPTIONS: readonly CameraOutputResolution[] = ["4k", "1080p", "720p", "480p"];

export function CameraOutputFramingPanel({
  cameraPathRecorder,
}: {
  readonly cameraPathRecorder: CameraPathRecorderState;
}) {
  const output = cameraPathRecorder.outputSettings;
  const guides = output.guides;

  return (
    <div className="camera-path-panel__output">
      <h3>Output Framing</h3>
      <div className="camera-path-panel__output-grid">
        <label>
          <span>Aspect</span>
          <select
            onChange={(event) =>
              cameraPathRecorder.setOutputAspectRatio(
                event.currentTarget.value as CameraOutputAspectRatio,
              )
            }
            value={output.aspectRatio}
          >
            {ASPECT_RATIO_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Resolution</span>
          <select
            onChange={(event) =>
              cameraPathRecorder.setOutputResolution(
                event.currentTarget.value as CameraOutputResolution,
              )
            }
            value={output.resolution}
          >
            {RESOLUTION_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Metric
        label="Output Size"
        value={`${output.width.toLocaleString()} x ${output.height.toLocaleString()}`}
      />
      <div className="camera-path-panel__guide-grid">
        <GuideToggle
          checked={guides.enabled}
          label="Composition Preview"
          onChange={(value) => cameraPathRecorder.setCompositionGuide("enabled", value)}
        />
        <GuideToggle
          checked={guides.dimOutsideFrame}
          label="Dim Outside Frame"
          onChange={(value) => cameraPathRecorder.setCompositionGuide("dimOutsideFrame", value)}
        />
        <GuideToggle
          checked={guides.thirdsEnabled}
          label="Rule of Thirds"
          onChange={(value) => cameraPathRecorder.setCompositionGuide("thirdsEnabled", value)}
        />
        <GuideToggle
          checked={guides.centerCrossEnabled}
          label="Center X"
          onChange={(value) => cameraPathRecorder.setCompositionGuide("centerCrossEnabled", value)}
        />
      </div>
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

function GuideToggle({
  checked,
  label,
  onChange,
}: {
  readonly checked: boolean;
  readonly label: string;
  readonly onChange: (checked: boolean) => void;
}) {
  return (
    <label
      className={`camera-path-panel__toggle camera-path-panel__toggle--${checked ? "on" : "off"}`}
    >
      <input
        checked={checked}
        onChange={(event) => onChange(event.currentTarget.checked)}
        type="checkbox"
      />
      <span>{label}</span>
    </label>
  );
}
