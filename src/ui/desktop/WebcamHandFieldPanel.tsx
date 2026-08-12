import {
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  cloneElement,
  useEffect,
  useId,
  useRef,
} from "react";
import {
  LOCAL_EFFECT_RADIUS_MAX_METERS,
  LOCAL_EFFECT_RADIUS_MIN_METERS,
} from "../../config/effectScale";
import type { WebcamHandFieldState } from "../../handTracking/handTrackingTypes";
import type { SplatEffectMode } from "../../splatEffects/splatEffectTypes";
import { HandSkeletonOverlay } from "./HandSkeletonOverlay";
import { SelectorStepperButtons } from "./SelectorStepperButtons";
import { ToggleStatusLabel } from "./ToggleStatusLabel";

const HAND_TRACKING_BACKEND_OPTIONS = [{ value: "mediaPipe" }, { value: "motionProxy" }] as const;

const HAND_FRACTAL_OPTIONS: readonly { readonly label: string; readonly value: SplatEffectMode }[] =
  [
    { label: "Fractal Breathing", value: "fractalBreathing" },
    { label: "Girih Decagon", value: "girihDecagon" },
    { label: "Chrysanthemum Tunnel", value: "radialBloomTunnel" },
    { label: "Domain Warp", value: "periodicDomainWarpedTessellation" },
  ];

export function WebcamHandFieldPanel({
  webcamHandField,
}: {
  readonly webcamHandField: WebcamHandFieldState;
}) {
  const settings = webcamHandField.settings;
  const debug = webcamHandField.debug;
  const previewRef = useRef<HTMLVideoElement | null>(null);
  const previewX = 1 - debug.normalizedX;
  const markerStyle: CSSProperties = {
    left: `${previewX * 100}%`,
    opacity: Math.max(0.22, debug.confidence),
    top: `${debug.normalizedY * 100}%`,
  };
  const fieldStyle: CSSProperties = {
    left: `${previewX * 100}%`,
    opacity: Math.max(0.16, debug.confidence * 0.72),
    top: `${debug.normalizedY * 100}%`,
  };

  useEffect(() => {
    if (!previewRef.current) {
      return;
    }
    previewRef.current.srcObject = webcamHandField.previewStream;
  }, [webcamHandField.previewStream]);

  return (
    <div className="perf-panel__settings" aria-label="Experimental webcam hand field settings">
      <p className="perf-panel__note">
        Webcam hand field. MediaPipe landmarks drive a volumetric splat displacement field, with
        motion proxy fallback when the model is unavailable.
      </p>
      <label className="desktop-hud__select-label" htmlFor="webcam-hand-backend">
        Tracking Backend
      </label>
      <select
        className="desktop-hud__select"
        id="webcam-hand-backend"
        onChange={(event) =>
          webcamHandField.setSetting(
            "backend",
            event.currentTarget.value === "mediaPipe" ? "mediaPipe" : "motionProxy",
          )
        }
        value={settings.backend}
      >
        <option value="mediaPipe">MediaPipe Landmarks</option>
        <option value="motionProxy">Motion Proxy</option>
      </select>
      <SelectorStepperButtons
        ariaLabel="Cycle webcam tracking backends"
        onChange={(value) => webcamHandField.setSetting("backend", value)}
        options={HAND_TRACKING_BACKEND_OPTIONS}
        value={settings.backend}
      />
      <ToggleStatusLabel enabled={settings.enabled}>
        <input
          checked={settings.enabled}
          onChange={(event) => {
            if (!event.currentTarget.checked) {
              webcamHandField.stop();
              return;
            }
            void webcamHandField.start();
          }}
          type="checkbox"
        />
        {settings.enabled ? "Webcam Hand Field Enabled" : "Webcam Hand Field Disabled"}
      </ToggleStatusLabel>
      {settings.enabled && webcamHandField.status !== "active" ? (
        <button
          type="button"
          onClick={() => {
            webcamHandField.stop();
            void webcamHandField.start();
          }}
        >
          Restart Webcam Tracking
        </button>
      ) : null}
      <dl className="perf-panel__metrics">
        <Metric label="Status" value={webcamHandField.status} />
        <Metric label="Backend" value={formatBackend(debug.backend)} />
        <Metric label="Hands" value={`${debug.hands.length}`} />
        <Metric label="Handedness" value={debug.handedness} />
        <Metric label="Confidence" value={`${Math.round(settings.confidence * 100)}%`} />
        <Metric label="Gesture" value={debug.gestureName} />
        <Metric
          label="Gesture Confidence"
          value={`${Math.round(debug.gestureConfidence * 100)}%`}
        />
        <Metric label="Openness" value={`${Math.round(debug.openness * 100)}%`} />
        <Metric label="Pinch" value={`${Math.round(debug.pinchStrength * 100)}%`} />
        <Metric label="Tracked Center" value={formatCenter(settings)} />
      </dl>
      <div className="webcam-hand-debug" aria-label="Webcam hand pose debug">
        <div className="webcam-hand-debug__header">
          <span>Hand Pose Debug</span>
          <span className={getConfidenceClass(debug.confidence)}>
            {debug.confidence >= 0.35 ? "tracking" : "low signal"}
          </span>
        </div>
        <div className="webcam-hand-debug__viewport">
          <video
            aria-label="Mirrored webcam hand pose preview"
            autoPlay
            className="webcam-hand-debug__video"
            muted
            playsInline
            ref={previewRef}
          />
          <span className="webcam-hand-debug__axis webcam-hand-debug__axis--x" />
          <span className="webcam-hand-debug__axis webcam-hand-debug__axis--y" />
          <span className="webcam-hand-debug__field" style={fieldStyle} />
          {debug.hands.length > 0 ? (
            debug.hands.map((hand, index) => (
              <HandSkeletonOverlay
                handIndex={index}
                key={`${hand.handedness}-${index}`}
                landmarks={hand.landmarks}
              />
            ))
          ) : (
            <span className="webcam-hand-debug__marker" style={markerStyle}>
              <span className="webcam-hand-debug__palm" />
              <span className="webcam-hand-debug__finger webcam-hand-debug__finger--one" />
              <span className="webcam-hand-debug__finger webcam-hand-debug__finger--two" />
              <span className="webcam-hand-debug__finger webcam-hand-debug__finger--three" />
              <span className="webcam-hand-debug__finger webcam-hand-debug__finger--four" />
              <span className="webcam-hand-debug__finger webcam-hand-debug__finger--five" />
            </span>
          )}
        </div>
        <dl className="perf-panel__metrics">
          <Metric label="Motion Coverage" value={`${(debug.activePixelRatio * 100).toFixed(1)}%`} />
          <Metric label="Motion Activity" value={`${Math.round(debug.activity * 100)}%`} />
          <Metric label="Sample Grid" value={`${debug.sampleWidth} x ${debug.sampleHeight}`} />
        </dl>
      </div>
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
      <SelectorStepperButtons
        ariaLabel="Cycle webcam fractal influence modes"
        onChange={(value) => webcamHandField.setSetting("fractalMode", value)}
        options={HAND_FRACTAL_OPTIONS}
        value={settings.fractalMode}
      />
      <ControlRow label={`Radius ${settings.radiusMeters.toFixed(2)}m`}>
        <input
          max={LOCAL_EFFECT_RADIUS_MAX_METERS}
          min={LOCAL_EFFECT_RADIUS_MIN_METERS}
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
          max="8"
          min="0"
          onChange={(event) =>
            webcamHandField.setSetting("displacementMeters", event.currentTarget.valueAsNumber)
          }
          step="0.01"
          type="range"
          value={settings.displacementMeters}
        />
      </ControlRow>
      <ControlRow label={`Gesture Influence ${settings.gestureInfluence.toFixed(2)}`}>
        <input
          max="2"
          min="0"
          onChange={(event) =>
            webcamHandField.setSetting("gestureInfluence", event.currentTarget.valueAsNumber)
          }
          step="0.01"
          type="range"
          value={settings.gestureInfluence}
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
  readonly children: ReactElement<InputHTMLAttributes<HTMLInputElement>>;
  readonly label: string;
}) {
  const generatedId = useId();
  const controlId = children.props.id ?? generatedId;
  return (
    <div className="perf-panel__control">
      <label htmlFor={controlId}>{label}</label>
      {cloneElement(children, { id: controlId })}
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

function formatBackend(backend: string) {
  return backend === "mediaPipe" ? "MediaPipe" : "Motion Proxy";
}

function getConfidenceClass(confidence: number) {
  return confidence >= 0.35
    ? "webcam-hand-debug__signal webcam-hand-debug__signal--good"
    : "webcam-hand-debug__signal webcam-hand-debug__signal--low";
}
