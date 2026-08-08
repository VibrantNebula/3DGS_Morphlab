export interface SelectorStepperOption<Value extends string> {
  readonly disabled?: boolean;
  readonly value: Value;
}

export function SelectorStepperButtons<Value extends string>({
  ariaLabel,
  onChange,
  options,
  value,
}: {
  readonly ariaLabel: string;
  readonly onChange: (value: Value) => void;
  readonly options: readonly SelectorStepperOption<Value>[];
  readonly value: Value;
}) {
  const activeOptions = options.filter((option) => !option.disabled);

  function selectAdjacent(direction: -1 | 1) {
    if (activeOptions.length === 0) {
      return;
    }

    const currentIndex = activeOptions.findIndex((option) => option.value === value);
    const safeIndex = currentIndex >= 0 ? currentIndex : 0;
    const nextIndex = (safeIndex + direction + activeOptions.length) % activeOptions.length;
    const nextOption = activeOptions[nextIndex];
    if (nextOption) {
      onChange(nextOption.value);
    }
  }

  return (
    <div className="desktop-hud__selector-stepper" aria-label={ariaLabel}>
      <button type="button" onClick={() => selectAdjacent(-1)}>
        ←
      </button>
      <button type="button" onClick={() => selectAdjacent(1)}>
        →
      </button>
    </div>
  );
}
