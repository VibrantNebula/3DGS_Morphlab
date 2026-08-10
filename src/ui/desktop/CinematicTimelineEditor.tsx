import { type MouseEvent, useMemo } from "react";
import { readCameraTrackSnapshot, targetFromPanTilt } from "../../camera/cameraPathMath";
import type { CameraKeyframe, CameraPathRampMode } from "../../camera/cameraPathTypes";
import type { CameraPathRecorderState } from "../../camera/useCameraPathRecorder";
import { CameraOutputFramingPanel } from "./CameraOutputFramingPanel";

const RAMP_OPTIONS: readonly { readonly label: string; readonly value: CameraPathRampMode }[] = [
  { label: "Linear", value: "continuous" },
  { label: "Ease In", value: "easeIn" },
  { label: "Ease In Out", value: "easeInOut" },
  { label: "Ease Out", value: "easeOut" },
  { label: "Hold", value: "hold" },
];

const TRACKS = ["Position XYZ", "PTZ Pan / Tilt", "FOV / Roll"] as const;

export function CinematicTimelineEditor({
  cameraPathRecorder,
}: {
  readonly cameraPathRecorder: CameraPathRecorderState;
}) {
  const keyframes = cameraPathRecorder.keyframes;
  const selected =
    keyframes.find((keyframe) => keyframe.id === cameraPathRecorder.selectedKeyframeId) ?? null;
  const activeSegment = useMemo(
    () => readActiveSegment(keyframes, cameraPathRecorder.playheadTimeSeconds),
    [cameraPathRecorder.playheadTimeSeconds, keyframes],
  );

  return (
    <section className="cinematic-editor" aria-label="Cinematic camera editor">
      <header className="cinematic-editor__header">
        <div>
          <span className="cinematic-editor__eyebrow">Cinematic Mode</span>
          <h2>Camera Timeline</h2>
        </div>
        <div className="cinematic-editor__transport">
          <button
            aria-pressed={cameraPathRecorder.editorViewMode === "overview"}
            onClick={() =>
              cameraPathRecorder.setEditorViewMode(
                cameraPathRecorder.editorViewMode === "overview" ? "firstPerson" : "overview",
              )
            }
            type="button"
          >
            {cameraPathRecorder.editorViewMode === "overview" ? "Overview Camera" : "View Camera"}
          </button>
          <button onClick={cameraPathRecorder.addCurrentKeyframe} type="button">
            Add Keyframe
          </button>
          <button
            disabled={!cameraPathRecorder.canPreview}
            onClick={cameraPathRecorder.preview}
            type="button"
          >
            Preview From Playhead
          </button>
          <button
            disabled={!cameraPathRecorder.canExport}
            onClick={cameraPathRecorder.exportVideo}
            type="button"
          >
            Export ZIP
          </button>
          <button onClick={() => cameraPathRecorder.setCinematicMode(false)} type="button">
            Exit Editor
          </button>
        </div>
      </header>

      <div className="cinematic-editor__body">
        <div className="cinematic-editor__timeline">
          <TimelineRuler
            durationSeconds={cameraPathRecorder.durationSeconds}
            onScrub={cameraPathRecorder.setPlayheadTimeSeconds}
            playheadTimeSeconds={cameraPathRecorder.playheadTimeSeconds}
          />
          {TRACKS.map((track) => (
            <TimelineTrack
              key={track}
              durationSeconds={cameraPathRecorder.durationSeconds}
              keyframes={keyframes}
              label={track}
              onSelect={cameraPathRecorder.setSelectedKeyframeId}
              selectedKeyframeId={cameraPathRecorder.selectedKeyframeId}
            />
          ))}
          <RampLane
            durationSeconds={cameraPathRecorder.durationSeconds}
            keyframes={keyframes}
            onSelect={cameraPathRecorder.setSelectedKeyframeId}
            selectedKeyframeId={cameraPathRecorder.selectedKeyframeId}
          />
          <input
            aria-label="Timeline playhead"
            className="cinematic-editor__playhead-input"
            max={cameraPathRecorder.durationSeconds}
            min="0"
            onChange={(event) =>
              cameraPathRecorder.setPlayheadTimeSeconds(event.currentTarget.valueAsNumber)
            }
            step={1 / cameraPathRecorder.fps}
            type="range"
            value={cameraPathRecorder.playheadTimeSeconds}
          />
          <span
            aria-hidden="true"
            className="cinematic-editor__playhead"
            style={{
              left: `${toPercent(cameraPathRecorder.playheadTimeSeconds, cameraPathRecorder.durationSeconds)}%`,
            }}
          />
        </div>

        <aside className="cinematic-editor__inspector">
          <div className="cinematic-editor__inspector-title">
            <span>Inspector</span>
            <strong>
              {selected ? `Keyframe ${keyframes.indexOf(selected) + 1}` : "Select a keyframe"}
            </strong>
          </div>
          {selected ? (
            <KeyframeInspector cameraPathRecorder={cameraPathRecorder} keyframe={selected} />
          ) : (
            <p>Select a diamond on any track, then edit its camera state here.</p>
          )}
          {activeSegment ? (
            <RampInspector cameraPathRecorder={cameraPathRecorder} segment={activeSegment} />
          ) : null}
          <CameraOutputFramingPanel cameraPathRecorder={cameraPathRecorder} />
        </aside>
      </div>
      <footer className="cinematic-editor__footer">
        <span>{cameraPathRecorder.statusMessage}</span>
        <span>
          {cameraPathRecorder.frameCount.toLocaleString()} frames · {cameraPathRecorder.fps} FPS
        </span>
      </footer>
    </section>
  );
}

function TimelineRuler({
  durationSeconds,
  onScrub,
  playheadTimeSeconds,
}: {
  readonly durationSeconds: number;
  readonly onScrub: (timeSeconds: number) => void;
  readonly playheadTimeSeconds: number;
}) {
  const steps = Math.max(2, Math.ceil(durationSeconds));
  return (
    <div className="cinematic-editor__ruler">
      <span>Time</span>
      <button
        className="cinematic-editor__ruler-scale"
        onClick={(event) => onScrub(readTimeFromPointer(event, durationSeconds))}
        type="button"
      >
        {Array.from({ length: steps + 1 }, (_, index) => (
          <span
            key={`${durationSeconds}-${index / steps}`}
            style={{ left: `${(index / steps) * 100}%` }}
          >
            {index === 0 || index === steps || index % Math.max(1, Math.round(steps / 6)) === 0
              ? `${((durationSeconds * index) / steps).toFixed(1)}s`
              : ""}
          </span>
        ))}
        <output>{playheadTimeSeconds.toFixed(2)}s</output>
      </button>
    </div>
  );
}

function TimelineTrack({
  durationSeconds,
  keyframes,
  label,
  onSelect,
  selectedKeyframeId,
}: {
  readonly durationSeconds: number;
  readonly keyframes: readonly CameraKeyframe[];
  readonly label: string;
  readonly onSelect: (id: string) => void;
  readonly selectedKeyframeId: string | null;
}) {
  return (
    <div className="cinematic-editor__track">
      <span>{label}</span>
      <div className="cinematic-editor__lane">
        {keyframes.map((keyframe) => (
          <button
            aria-label={`Select ${label} keyframe at ${keyframe.timeSeconds.toFixed(2)} seconds`}
            className={`cinematic-editor__key ${keyframe.id === selectedKeyframeId ? "cinematic-editor__key--selected" : ""}`}
            key={keyframe.id}
            onClick={() => onSelect(keyframe.id)}
            style={{ left: `${toPercent(keyframe.timeSeconds, durationSeconds)}%` }}
            type="button"
          />
        ))}
      </div>
    </div>
  );
}

function RampLane({
  durationSeconds,
  keyframes,
  onSelect,
  selectedKeyframeId,
}: {
  readonly durationSeconds: number;
  readonly keyframes: readonly CameraKeyframe[];
  readonly onSelect: (id: string) => void;
  readonly selectedKeyframeId: string | null;
}) {
  return (
    <div className="cinematic-editor__track cinematic-editor__track--ramp">
      <span>Segment Ramp</span>
      <div className="cinematic-editor__lane cinematic-editor__lane--ramp">
        {keyframes.slice(0, -1).map((keyframe, index) => {
          const next = keyframes[index + 1];
          if (!next) return null;
          const left = toPercent(keyframe.timeSeconds, durationSeconds);
          const width = toPercent(next.timeSeconds - keyframe.timeSeconds, durationSeconds);
          return (
            <button
              aria-label={`Edit ${RAMP_OPTIONS.find((option) => option.value === keyframe.rampToNext)?.label ?? "ramp"} segment`}
              className={`cinematic-editor__ramp cinematic-editor__ramp--${keyframe.rampToNext} ${keyframe.id === selectedKeyframeId ? "cinematic-editor__ramp--selected" : ""}`}
              key={keyframe.id}
              onClick={() => onSelect(keyframe.id)}
              style={{ left: `${left}%`, width: `${width}%` }}
              type="button"
            >
              <RampGlyph mode={keyframe.rampToNext} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function RampGlyph({ mode }: { readonly mode: CameraPathRampMode }) {
  const paths: Record<CameraPathRampMode, string> = {
    continuous: "M 2 18 L 46 3",
    easeIn: "M 2 18 C 30 18, 38 10, 46 3",
    easeInOut: "M 2 18 C 13 18, 35 3, 46 3",
    easeOut: "M 2 18 C 10 10, 18 3, 46 3",
    hold: "M 2 18 L 41 18 L 46 3",
  };
  return (
    <svg aria-hidden="true" viewBox="0 0 48 21">
      <path d={paths[mode]} />
    </svg>
  );
}

function KeyframeInspector({
  cameraPathRecorder,
  keyframe,
}: { readonly cameraPathRecorder: CameraPathRecorderState; readonly keyframe: CameraKeyframe }) {
  const snapshot = readCameraTrackSnapshot(keyframe);
  const setPosition = (axis: "x" | "y" | "z", value: number) =>
    cameraPathRecorder.setKeyframeValues(keyframe.id, {
      position: { ...keyframe.position, [axis]: value },
    });
  const setPanTilt = (axis: "pan" | "tilt", value: number) => {
    const pan = axis === "pan" ? value : snapshot.panDegrees;
    const tilt = axis === "tilt" ? value : snapshot.tiltDegrees;
    cameraPathRecorder.setKeyframeValues(keyframe.id, {
      target: targetFromPanTilt(keyframe.position, pan, tilt, snapshot.targetDistanceMeters),
    });
  };
  return (
    <div className="cinematic-editor__fields">
      <NumberField
        label="Time"
        max={cameraPathRecorder.durationSeconds}
        min={0}
        onChange={(value) => cameraPathRecorder.setKeyframeTime(keyframe.id, value)}
        value={keyframe.timeSeconds}
      />
      <div className="cinematic-editor__field-group">
        <span>Position</span>
        <NumberField
          label="X"
          onChange={(value) => setPosition("x", value)}
          value={keyframe.position.x}
        />
        <NumberField
          label="Y"
          onChange={(value) => setPosition("y", value)}
          value={keyframe.position.y}
        />
        <NumberField
          label="Z"
          onChange={(value) => setPosition("z", value)}
          value={keyframe.position.z}
        />
      </div>
      <div className="cinematic-editor__field-group">
        <span>Orientation</span>
        <NumberField
          label="Yaw"
          onChange={(value) => setPanTilt("pan", value)}
          value={snapshot.panDegrees}
        />
        <NumberField
          label="Pitch"
          onChange={(value) => setPanTilt("tilt", value)}
          value={snapshot.tiltDegrees}
        />
        <NumberField
          label="Roll"
          onChange={(value) =>
            cameraPathRecorder.setKeyframeValues(keyframe.id, { rollDegrees: value })
          }
          value={keyframe.rollDegrees}
        />
      </div>
      <div className="cinematic-editor__field-group">
        <span>Lens</span>
        <NumberField
          label="FOV"
          max={140}
          min={10}
          onChange={(value) =>
            cameraPathRecorder.setKeyframeValues(keyframe.id, { fovDegrees: value })
          }
          value={keyframe.fovDegrees}
        />
      </div>
      <div className="splat-effect-transport">
        <button onClick={cameraPathRecorder.updateSelectedKeyframeFromCurrentView} type="button">
          Update From View
        </button>
        <button onClick={() => cameraPathRecorder.removeKeyframe(keyframe.id)} type="button">
          Remove
        </button>
      </div>
    </div>
  );
}

function RampInspector({
  cameraPathRecorder,
  segment,
}: { readonly cameraPathRecorder: CameraPathRecorderState; readonly segment: CameraKeyframe }) {
  return (
    <div className="cinematic-editor__ramp-inspector">
      <span>Selected Segment Ramp</span>
      <div>
        {RAMP_OPTIONS.map((option) => (
          <button
            aria-pressed={segment.rampToNext === option.value}
            className={
              segment.rampToNext === option.value ? "cinematic-editor__ramp-option--selected" : ""
            }
            key={option.value}
            onClick={() => cameraPathRecorder.setKeyframeRamp(segment.id, option.value)}
            type="button"
          >
            <RampGlyph mode={option.value} />
            <small>{option.label}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

function NumberField({
  label,
  max,
  min,
  onChange,
  value,
}: {
  readonly label: string;
  readonly max?: number;
  readonly min?: number;
  readonly onChange: (value: number) => void;
  readonly value: number;
}) {
  return (
    <label>
      <span>{label}</span>
      <input
        max={max}
        min={min}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        step="0.01"
        type="number"
        value={Number.isFinite(value) ? value : 0}
      />
    </label>
  );
}

function readActiveSegment(
  keyframes: readonly CameraKeyframe[],
  timeSeconds: number,
): CameraKeyframe | null {
  return (
    keyframes.slice(0, -1).find((keyframe, index) => {
      const next = keyframes[index + 1];
      return next ? timeSeconds >= keyframe.timeSeconds && timeSeconds <= next.timeSeconds : false;
    }) ?? null
  );
}

function readTimeFromPointer(event: MouseEvent<HTMLElement>, durationSeconds: number): number {
  const bounds = event.currentTarget.getBoundingClientRect();
  return ((event.clientX - bounds.left) / Math.max(1, bounds.width)) * durationSeconds;
}

function toPercent(timeSeconds: number, durationSeconds: number): number {
  return Math.min(100, Math.max(0, (timeSeconds / Math.max(0.001, durationSeconds)) * 100));
}
