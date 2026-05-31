import { useState } from "react";
import type { DemoPreset } from "./demoPresets";

export function DemoPresetPanel({
  busy,
  onApplyPreset,
  presets,
}: {
  readonly busy: boolean;
  readonly onApplyPreset: (preset: DemoPreset) => void;
  readonly presets: readonly DemoPreset[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <aside className={`demo-presets demo-presets--${open ? "open" : "closed"}`}>
      <button
        aria-expanded={open}
        aria-label={open ? "Hide demo presets" : "Show demo presets"}
        className="demo-presets__toggle"
        onClick={() => setOpen((visible) => !visible)}
        title={open ? "Hide demo presets" : "Show demo presets"}
        type="button"
      >
        Demo
      </button>
      {open ? (
        <div className="demo-presets__panel">
          <h2>Demos</h2>
          <div className="demo-presets__actions">
            {presets.map((preset) => (
              <button
                disabled={busy}
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset)}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <p>Temporary preconfigs for testing. Remove the demo folder to ship without this UI.</p>
        </div>
      ) : null}
    </aside>
  );
}
