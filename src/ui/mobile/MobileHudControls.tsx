import { readDemoEffectCategory, readDemoEffectLabel } from "../../demo/demoEffectDecks";

export function EffectTitle({
  mode,
}: { readonly mode: Parameters<typeof readDemoEffectLabel>[0] }) {
  return (
    <div className="mobile-hud__effect-title">
      <span>{readDemoEffectCategory(mode)}</span>
      <strong>{readDemoEffectLabel(mode)}</strong>
    </div>
  );
}

export function MobileSlider({
  label,
  max,
  min,
  onChange,
  step,
  value,
}: {
  readonly label: string;
  readonly max: number;
  readonly min: number;
  readonly onChange: (value: number) => void;
  readonly step: number;
  readonly value: number;
}) {
  return (
    <label className="mobile-hud__slider">
      <span>{label}</span>
      <input
        max={max}
        min={min}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        step={step}
        type="range"
        value={value}
      />
    </label>
  );
}
