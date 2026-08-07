import type { ReactNode } from "react";
import type { WebcamHandFieldState } from "../../handTracking/handTrackingTypes";
import type { SplatEffectMode } from "../../splatEffects/splatEffectTypes";

const HAND_FRACTAL_OPTIONS: readonly { readonly label: string; readonly value: SplatEffectMode }[] =
  [
    { label: "Fractal Breathing", value: "fractalBreathing" },
    { label: "Girih Decagon", value: "girihDecagon" },
    { label: "Chrysanthemum Tunnel", value: "radialBloomTunnel" },
    { label: "Domain Warp", value: "periodicDomainWarpedTessellation" },
    { label: "Passive Curl Noise", value: "passiveCurlNoise" },
  ];

export function WebcamHandFieldPanel({
  webcamHandField,
}: {
  readonly webcamHandField: WebcamHandFieldState;
}) {
  const settings = webcamHandField.settings;
  const isActive = settings.enabled && webcamHandField.status === "active";

  return (
    <div className="perf-panel__settings" aria-label="Experimental webcam hand field settings">
      <p className="perf-panel__note">
        Prototype webcam hand proxy. It uses cheap browser camera motion tracking to drive a
        volumetric splat displacement field.
      </p>
      <button
        aria-pressed={isActive}
        type="button"
        onClick={() => {
          if (settings.enabled) {
            webcamHandField.stop();
            return;
          }
          void webcamHandField.start();
        }}
      >
        {isActive ? "Disable Webcam Hand Field" : "Enable Webcam Hand Field"}
      </button>
      <dl className="perf-panel__metrics">
        <Metric label="Status" value={webcamHandField.status} />
        <Metric label="Confidence" value={`${Math.round(settings.confidence * 100)}%`} />
        <Metric label="Tracked Center" value={formatCenter(settings)} />
      </dl>
      {webcamHandField.errorMessage ? (
        <p className="perf-panel__warning">{webcamHandField.errorMessage}</p>
      ) : null}
      <label className="desktop-hud__select-label" htmlFor="webcam-hand-fractal">
        Fractal Influence
      </label>
      <select
        className="desktop-hud__select"
        id="webcam-hand-fractal"
        onChange={(event) =>
          webcamHandField.setSetting("fractalMode", event.currentTarget.value as SplatEffectMode)
        }
        value={settings.fractalMode}
      >
        {HAND_FRACTAL_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ControlRow label={`Radius ${settings.radiusMeters.toFixed(2)}m`}>
        <input
          max="20"
          min="0.1"
          onChange={(event) =>
            webcamHandField.setSetting("radiusMeters", event.currentTarget.valueAsNumber)
          }
          step="0.1"
          type="range"
          value={settings.radiusMeters}
        />
      </ControlRow>
      <ControlRow label={`Displacement ${settings.displacementMeters.toFixed(2)}m`}>
        <input
          max="4"
          min="0"
          onChange={(event) =>
            webcamHandField.setSetting("displacementMeters", event.currentTarget.valueAsNumber)
          }
          step="0.01"
          type="range"
          value={settings.displacementMeters}
        />
      </ControlRow>
      <ControlRow label={`Sensitivity ${settings.sensitivity.toFixed(2)}`}>
        <input
          max="1"
          min="0"
          onChange={(event) =>
            webcamHandField.setSetting("sensitivity", event.currentTarget.valueAsNumber)
          }
          step="0.01"
          type="range"
          value={settings.sensitivity}
        />
      </ControlRow>
      <ControlRow label={`Smoothing ${settings.smoothing.toFixed(2)}`}>
        <input
          max="0.95"
          min="0"
          onChange={(event) =>
            webcamHandField.setSetting("smoothing", event.currentTarget.valueAsNumber)
          }
          step="0.01"
          type="range"
          value={settings.smoothing}
        />
      </ControlRow>
      <ControlRow label={`Depth Z ${settings.centerZ.toFixed(2)}m`}>
        <input
          max="10"
          min="-10"
          onChange={(event) =>
            webcamHandField.setSetting("centerZ", event.currentTarget.valueAsNumber)
          }
          step="0.05"
          type="range"
          value={settings.centerZ}
        />
      </ControlRow>
    </div>
  );
}

function Metric({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function ControlRow({
  children,
  label,
}: {
  readonly children: ReactNode;
  readonly label: string;
}) {
  return (
    <div className="perf-panel__control">
      <span>{label}</span>
      {children}
    </div>
  );
}

function formatCenter(settings: {
  readonly centerX: number;
  readonly centerY: number;
  readonly centerZ: number;
}) {
  return `${settings.centerX.toFixed(2)}, ${settings.centerY.toFixed(2)}, ${settings.centerZ.toFixed(2)}`;
}
