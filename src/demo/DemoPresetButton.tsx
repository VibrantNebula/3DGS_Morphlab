import type { DemoPreset } from "./demoPresets";

export function DemoPresetButton({
  active = false,
  onApply,
  onTooltipChange,
  preset,
  tooltipOpen = false,
}: {
  readonly active?: boolean;
  readonly onApply: (preset: DemoPreset) => void;
  readonly onTooltipChange?: ((presetId: string | null) => void) | undefined;
  readonly preset: DemoPreset;
  readonly tooltipOpen?: boolean;
}) {
  const tooltipId = `demo-tooltip-${preset.id}`;
  const layoutClass =
    preset.id === "morph-reveal"
      ? " demo-preset-button--featured"
      : preset.id === "audio-reactivity"
        ? " demo-preset-button--wide"
        : "";
  return (
    <div
      className={`demo-preset-button${layoutClass}${tooltipOpen ? " demo-preset-button--tooltip-open" : ""}`}
      onBlur={() => onTooltipChange?.(null)}
      onFocus={() => onTooltipChange?.(preset.id)}
      onPointerEnter={() => onTooltipChange?.(preset.id)}
      onPointerLeave={() => onTooltipChange?.(null)}
    >
      <button
        aria-describedby={tooltipOpen ? tooltipId : undefined}
        className={active ? "demo-presets__action-button--active" : undefined}
        onClick={() => {
          onTooltipChange?.(null);
          onApply(preset);
        }}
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
