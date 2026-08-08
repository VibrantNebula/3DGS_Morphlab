import { readCameraTrackSnapshot } from "../../camera/cameraPathMath";
import type { CameraKeyframe, CameraPathRampMode } from "../../camera/cameraPathTypes";

export function CameraTrackEditor({
  durationSeconds,
  keyframes,
}: {
  readonly durationSeconds: number;
  readonly keyframes: readonly CameraKeyframe[];
}) {
  if (keyframes.length === 0) {
    return null;
  }

  return (
    <div className="camera-track-editor" aria-label="Camera animation tracks">
      <div className="camera-track-editor__ruler">
        <span>0s</span>
        <span>{durationSeconds.toFixed(1)}s</span>
      </div>
      <TrackRow
        durationSeconds={durationSeconds}
        keyframes={keyframes}
        label="Position XYZ"
        readValue={(keyframe) =>
          `${keyframe.position.x.toFixed(1)}, ${keyframe.position.y.toFixed(
            1,
          )}, ${keyframe.position.z.toFixed(1)}`
        }
      />
      <TrackRow
        durationSeconds={durationSeconds}
        keyframes={keyframes}
        label="PTZ Pan / Tilt"
        readValue={(keyframe) => {
          const snapshot = readCameraTrackSnapshot(keyframe);
          return `${snapshot.panDegrees.toFixed(0)}°, ${snapshot.tiltDegrees.toFixed(0)}°`;
        }}
      />
      <TrackRow
        durationSeconds={durationSeconds}
        keyframes={keyframes}
        label="FOV / Roll"
        readValue={(keyframe) =>
          `${keyframe.fovDegrees.toFixed(0)}°, ${keyframe.rollDegrees.toFixed(0)}°`
        }
      />
      <TrackRow
        durationSeconds={durationSeconds}
        keyframes={keyframes}
        label="Ramp Out"
        readValue={(keyframe) => formatRampLabel(keyframe.rampToNext)}
      />
    </div>
  );
}

function TrackRow({
  durationSeconds,
  keyframes,
  label,
  readValue,
}: {
  readonly durationSeconds: number;
  readonly keyframes: readonly CameraKeyframe[];
  readonly label: string;
  readonly readValue: (keyframe: CameraKeyframe) => string;
}) {
  return (
    <div className="camera-track-editor__row">
      <span className="camera-track-editor__label">{label}</span>
      <div className="camera-track-editor__lane">
        {keyframes.map((keyframe) => {
          const left = `${(keyframe.timeSeconds / Math.max(0.1, durationSeconds)) * 100}%`;
          return (
            <span
              className="camera-track-editor__dot"
              key={`${label}-${keyframe.id}`}
              style={{ left }}
              title={`${keyframe.timeSeconds.toFixed(1)}s ${readValue(keyframe)}`}
            />
          );
        })}
      </div>
    </div>
  );
}

function formatRampLabel(value: CameraPathRampMode): string {
  switch (value) {
    case "continuous":
      return "Continuous";
    case "easeIn":
      return "Ease In";
    case "easeInOut":
      return "Ease In / Out";
    case "easeOut":
      return "Ease Out";
    case "hold":
      return "Hold";
  }
}
