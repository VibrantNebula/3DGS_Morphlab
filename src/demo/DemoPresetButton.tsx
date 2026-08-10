import type { DemoPreset } from "./demoPresets";

export function DemoPresetButton({
  active = false,
  onApply,
  preset,
}: {
  readonly active?: boolean;
  readonly onApply: (preset: DemoPreset) => void;
  readonly preset: DemoPreset;
}) {
  const tooltipId = `demo-tooltip-${preset.id}`;
  return (
    <div className="demo-preset-button">
      <button
        aria-describedby={tooltipId}
        className={active ? "demo-presets__action-button--active" : undefined}
        onClick={() => onApply(preset)}
        title={preset.description}
        type="button"
      >
        {preset.label}
      </button>
      <span className="demo-preset-button__tooltip" id={tooltipId} role="tooltip">
        {preset.description}
      </span>
    </div>
  );
}
