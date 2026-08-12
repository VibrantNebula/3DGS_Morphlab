import type { PointerEvent as ReactPointerEvent } from "react";
import type { CameraKeyframe } from "../../camera/cameraPathTypes";
import type { CameraPathRecorderState } from "../../camera/useCameraPathRecorder";

export function CinematicTimelineEditor({
  cameraPathRecorder,
}: {
  readonly cameraPathRecorder: CameraPathRecorderState;
}) {
  const keyframes = cameraPathRecorder.keyframes;
  const selected =
    keyframes.find((keyframe) => keyframe.id === cameraPathRecorder.selectedKeyframeId) ?? null;
  const scrubTimeline = (event: ReactPointerEvent<HTMLDivElement>) => {
    const range = event.currentTarget.querySelector<HTMLInputElement>('input[type="range"]');
    if (!range) return;
    const bounds = range.getBoundingClientRect();
    const progress = clamp((event.clientX - bounds.left) / Math.max(1, bounds.width), 0, 1);
    const frame = Math.round(
      progress * cameraPathRecorder.durationSeconds * cameraPathRecorder.fps,
    );
    cameraPathRecorder.setPlayheadTimeSeconds(frame / cameraPathRecorder.fps);
  };

  return (
    <section className="cinematic-editor" aria-label="Cinematic camera editor">
      <header className="cinematic-editor__header">
        <div>
          <span className="cinematic-editor__eyebrow">Camera Path</span>
          <h2>Cinematic Editor</h2>
        </div>
        <div className="cinematic-editor__transport">
          <button onClick={cameraPathRecorder.addCurrentKeyframe} type="button">
            {selected ? "Update Keyframe" : "Add Keyframe"}
          </button>
          <button
            disabled={!cameraPathRecorder.canPreview}
            onClick={cameraPathRecorder.preview}
            type="button"
          >
            Preview
          </button>
          <button onClick={cameraPathRecorder.clearKeyframes} type="button">
            Clear
          </button>
          <button onClick={() => cameraPathRecorder.setCinematicMode(false)} type="button">
            Done
          </button>
        </div>
      </header>

      <div className="cinematic-editor__body cinematic-editor__body--simple">
        <div className="cinematic-editor__timeline cinematic-editor__timeline--simple">
          <div className="cinematic-editor__timeline-heading">
            <div>
              <strong>Playhead</strong>
              <span>Click or drag to choose where the next keyframe belongs.</span>
            </div>
            <label>
              <span>Time</span>
              <input
                aria-label="Playhead time"
                max={cameraPathRecorder.durationSeconds}
                min="0"
                onChange={(event) =>
                  cameraPathRecorder.setPlayheadTimeSeconds(event.currentTarget.valueAsNumber)
                }
                step={1 / cameraPathRecorder.fps}
                type="number"
                value={round(cameraPathRecorder.playheadTimeSeconds)}
              />
            </label>
          </div>
          <div
            className="cinematic-editor__timeline-control"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              scrubTimeline(event);
            }}
            onPointerMove={(event) => {
              if (event.buttons === 1) scrubTimeline(event);
            }}
          >
            <input
              aria-label="Camera timeline"
              max={cameraPathRecorder.durationSeconds}
              min="0"
              onChange={(event) =>
                cameraPathRecorder.setPlayheadTimeSeconds(event.currentTarget.valueAsNumber)
              }
              step={1 / cameraPathRecorder.fps}
              type="range"
              value={cameraPathRecorder.playheadTimeSeconds}
            />
            <div aria-hidden="true" className="cinematic-editor__timeline-markers">
              {keyframes.map((keyframe) => (
                <span
                  className={
                    keyframe.id === selected?.id
                      ? "cinematic-editor__timeline-marker cinematic-editor__timeline-marker--selected"
                      : "cinematic-editor__timeline-marker"
                  }
                  key={keyframe.id}
                  style={{
                    left: `${toPercent(keyframe.timeSeconds, cameraPathRecorder.durationSeconds)}%`,
                  }}
                />
              ))}
            </div>
            <div className="cinematic-editor__timeline-labels">
              <span>0s</span>
              <output>{cameraPathRecorder.playheadTimeSeconds.toFixed(2)}s</output>
              <span>{cameraPathRecorder.durationSeconds.toFixed(1)}s</span>
            </div>
          </div>
          <div className="cinematic-editor__keyframe-list" aria-label="Camera keyframes">
            {keyframes.length === 0 ? (
              <p>Move the camera, choose a time, then add a keyframe.</p>
            ) : (
              keyframes.map((keyframe, index) => (
                <button
                  aria-pressed={keyframe.id === selected?.id}
                  key={keyframe.id}
                  onClick={() => cameraPathRecorder.setSelectedKeyframeId(keyframe.id)}
                  type="button"
                >
                  <strong>{index + 1}</strong>
                  <span>{keyframe.timeSeconds.toFixed(2)}s</span>
                </button>
              ))
            )}
          </div>
        </div>

        <aside className="cinematic-editor__inspector cinematic-editor__inspector--pose">
          <div className="cinematic-editor__inspector-title">
            <span>Camera Pose</span>
            <strong>
              {selected ? `${selected.timeSeconds.toFixed(2)}s` : "No keyframe selected"}
            </strong>
          </div>
          {selected ? (
            <KeyframeInspector cameraPathRecorder={cameraPathRecorder} keyframe={selected} />
          ) : (
            <p>Select a keyframe to edit its position, rotation, and lens.</p>
          )}
        </aside>
      </div>

      <footer className="cinematic-editor__footer">
        <span>{cameraPathRecorder.statusMessage}</span>
        <span>{keyframes.length} keyframes</span>
      </footer>
    </section>
  );
}

function KeyframeInspector({
  cameraPathRecorder,
  keyframe,
}: {
  readonly cameraPathRecorder: CameraPathRecorderState;
  readonly keyframe: CameraKeyframe;
}) {
  const setPosition = (axis: "x" | "y" | "z", value: number) =>
    cameraPathRecorder.setKeyframeValues(keyframe.id, {
      position: { ...keyframe.position, [axis]: value },
    });

  return (
    <div className="cinematic-editor__fields cinematic-editor__fields--pose">
      <NumberField
        label="Time"
        max={cameraPathRecorder.durationSeconds}
        min={0}
        onChange={(value) => cameraPathRecorder.setKeyframeTime(keyframe.id, value)}
        step={1 / cameraPathRecorder.fps}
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
        <span>Rotation</span>
        <NumberField
          label="Yaw"
          max={180}
          min={-180}
          onChange={(value) =>
            cameraPathRecorder.setKeyframeValues(keyframe.id, { yawDegrees: value })
          }
          value={keyframe.yawDegrees}
        />
        <NumberField
          label="Pitch"
          max={89}
          min={-89}
          onChange={(value) =>
            cameraPathRecorder.setKeyframeValues(keyframe.id, { pitchDegrees: value })
          }
          value={keyframe.pitchDegrees}
        />
        <NumberField
          label="Roll"
          max={180}
          min={-180}
          onChange={(value) =>
            cameraPathRecorder.setKeyframeValues(keyframe.id, { rollDegrees: value })
          }
          value={keyframe.rollDegrees}
        />
      </div>
      <div className="cinematic-editor__field-group cinematic-editor__field-group--lens">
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
          Capture Current View
        </button>
        <button onClick={() => cameraPathRecorder.removeKeyframe(keyframe.id)} type="button">
          Remove Keyframe
        </button>
      </div>
    </div>
  );
}

function NumberField({
  label,
  max,
  min,
  onChange,
  step = 0.01,
  value,
}: {
  readonly label: string;
  readonly max?: number;
  readonly min?: number;
  readonly onChange: (value: number) => void;
  readonly step?: number;
  readonly value: number;
}) {
  return (
    <label>
      <span>{label}</span>
      <input
        max={max}
        min={min}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        step={step}
        type="number"
        value={round(value)}
      />
    </label>
  );
}

function round(value: number): number {
  return Number.isFinite(value) ? Number(value.toFixed(3)) : 0;
}

function toPercent(timeSeconds: number, durationSeconds: number): number {
  return Math.min(100, Math.max(0, (timeSeconds / Math.max(0.001, durationSeconds)) * 100));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
