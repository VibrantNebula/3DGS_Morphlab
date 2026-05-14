import type { SceneAnchorOffset, SceneAnchorState } from "../../sceneAnchor/sceneAnchorTypes";

const ANCHOR_FIELDS: readonly {
  readonly field: keyof SceneAnchorOffset;
  readonly label: string;
  readonly max: number;
  readonly min: number;
  readonly step: number;
}[] = [
  { field: "xMeters", label: "X", max: 20, min: -20, step: 0.01 },
  { field: "yMeters", label: "Y", max: 20, min: -20, step: 0.01 },
  { field: "zMeters", label: "Z", max: 20, min: -20, step: 0.01 },
  { field: "yawDegrees", label: "Yaw", max: 180, min: -180, step: 0.1 },
  { field: "pitchDegrees", label: "Pitch", max: 180, min: -180, step: 0.1 },
  { field: "rollDegrees", label: "Roll", max: 180, min: -180, step: 0.1 },
];

export interface SceneAnchorPanelProps {
  readonly sceneAnchor: SceneAnchorState;
}

export function SceneAnchorPanel({ sceneAnchor }: SceneAnchorPanelProps) {
  const viewAnchor = sceneAnchor.viewAnchor;
  return (
    <details className="desktop-hud__details">
      <summary>Scene Anchor Offset</summary>
      <div className="anchor-panel">
        <div className="anchor-panel__actions">
          <button type="button" onClick={sceneAnchor.requestSetHomeAnchor}>
            Set Scene Anchorpoint
          </button>
          <button type="button" onClick={sceneAnchor.requestResetViewToAnchor}>
            Reset viewpoint / HMD
          </button>
          <button type="button" onClick={sceneAnchor.resetAnchor}>
            Reset anchor
          </button>
        </div>
        <div className="anchor-panel__grid">
          {ANCHOR_FIELDS.map((item) => (
            <AnchorNumberInput
              key={item.field}
              field={item.field}
              label={item.label}
              max={item.max}
              min={item.min}
              offset={sceneAnchor.offset}
              onChange={sceneAnchor.setAnchorValue}
              step={item.step}
            />
          ))}
        </div>
        <p className="anchor-panel__note">
          {viewAnchor
            ? `Saved Scene Anchorpoint: ${viewAnchor.position
                .map((value) => value.toFixed(2))
                .join(", ")} at yaw ${viewAnchor.yawDegrees.toFixed(1)} deg. `
            : "No Scene Anchorpoint saved yet. "}
          Each reality keeps its own manual offset and saved viewpoint. Set Scene Anchorpoint saves
          the current head or camera position and yaw for that reality. Reset viewpoint / HMD
          returns to it without preserving HMD pitch or roll.
        </p>
      </div>
    </details>
  );
}

interface AnchorNumberInputProps {
  readonly field: keyof SceneAnchorOffset;
  readonly label: string;
  readonly max: number;
  readonly min: number;
  readonly offset: SceneAnchorOffset;
  readonly onChange: (field: keyof SceneAnchorOffset, value: number) => void;
  readonly step: number;
}

function AnchorNumberInput({
  field,
  label,
  max,
  min,
  offset,
  onChange,
  step,
}: AnchorNumberInputProps) {
  return (
    <label className="anchor-panel__field">
      <span>{label}</span>
      <input
        max={max}
        min={min}
        onChange={(event) => onChange(field, event.currentTarget.valueAsNumber)}
        step={step}
        type="number"
        value={offset[field]}
      />
    </label>
  );
}
