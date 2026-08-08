import type { ReactNode } from "react";

export function ToggleStatusLabel({
  children,
  enabled,
}: {
  readonly children: ReactNode;
  readonly enabled: boolean;
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: ToggleStatusLabel always wraps a checkbox input.
    <label className={`perf-panel__toggle perf-panel__toggle--${enabled ? "enabled" : "disabled"}`}>
      {children}
    </label>
  );
}
