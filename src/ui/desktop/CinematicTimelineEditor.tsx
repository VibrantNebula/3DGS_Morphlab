import { type PointerEvent as ReactPointerEvent, useEffect, useRef } from "react";
import { shouldStartCinematicPreviewFromKeyboard } from "../../camera/cameraEditorShortcuts";
import {
  formatFrameTimeLabel,
  frameToTimeSeconds,
  readTimelineFrameCount,
  timeSecondsToFrame,
} from "../../camera/cameraPathTimeline";
import type {
  CameraKeyframe,
  CameraOutputAspectRatio,
  CameraOutputResolution,
} from "../../camera/cameraPathTypes";
import type { CameraPathRecorderState } from "../../camera/useCameraPathRecorder";

const ASPECT_RATIO_OPTIONS: readonly CameraOutputAspectRatio[] = [
  "16:9",
  "9:16",
  "1:1",
  "4:5",
  "5:4",
  "4:3",
];
const RESOLUTION_OPTIONS: readonly CameraOutputResolution[] = ["4k", "1080p", "720p", "480p"];

export function CinematicTimelineEditor({
  cameraPathRecorder,
}: {
  readonly cameraPathRecorder: CameraPathRecorderState;
}) {
  const pathInputRef = useRef<HTMLInputElement | null>(null);
  const keyframes = cameraPathRecorder.keyframes;
  const output = cameraPathRecorder.outputSettings;
  const playheadFrame = timeSecondsToFrame(
    cameraPathRecorder.playheadTimeSeconds,
    cameraPathRecorder.fps,
  );
  const timelineFrames = readTimelineFrameCount(
    cameraPathRecorder.durationSeconds,
    cameraPathRecorder.fps,
  );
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

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        !shouldStartCinematicPreviewFromKeyboard({
          canPreview: cameraPathRecorder.canPreview,
          code: event.code,
          target: readShortcutTarget(event.target),
        })
      ) {
        return;
      }
      event.preventDefault();
      cameraPathRecorder.preview();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cameraPathRecorder.canPreview, cameraPathRecorder.preview]);

  return (
    <section className="cinematic-editor" aria-label="Cinematic camera editor">
      <input
        accept=".json,application/json"
        aria-label="Load camera path JSON"
        hidden
        onChange={(event) => {
          cameraPathRecorder.loadCameraPathFile(event.currentTarget.files?.[0] ?? null);
          event.currentTarget.value = "";
        }}
        ref={pathInputRef}
        type="file"
      />
      <header className="cinematic-editor__header">
        <div>
          <span className="cinematic-editor__eyebrow">Camera Path</span>
          <h2>
            Cinematic Editor
            <small>
              {output.aspectRatio} · {output.width.toLocaleString()} x{" "}
              {output.height.toLocaleString()}
            </small>
          </h2>
        </div>
        <div className="cinematic-editor__transport">
          <button
            aria-pressed={cameraPathRecorder.editorViewMode === "firstPerson"}
            onClick={() => cameraPathRecorder.setEditorViewMode("firstPerson")}
            type="button"
          >
            First Person
          </button>
          <button
            aria-pressed={cameraPathRecorder.editorViewMode === "overview"}
            onClick={() => cameraPathRecorder.setEditorViewMode("overview")}
            type="button"
          >
            Third Person
          </button>
          <button onClick={cameraPathRecorder.addCurrentKeyframe} type="button">
            {selected ? "Update Keyframe" : "Add Keyframe"}
          </button>
          <button
            disabled={keyframes.length === 0 || cameraPathRecorder.isBusy}
            onClick={cameraPathRecorder.createLoopFromFirstKeyframe}
            type="button"
          >
            Create Loop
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
          <div className="cinematic-editor__settings-row">
            <SelectField
              label="Aspect"
              onChange={(value) =>
                cameraPathRecorder.setOutputAspectRatio(value as CameraOutputAspectRatio)
              }
              options={ASPECT_RATIO_OPTIONS}
              value={output.aspectRatio}
            />
            <SelectField
              label="Resolution"
              onChange={(value) =>
                cameraPathRecorder.setOutputResolution(value as CameraOutputResolution)
              }
              options={RESOLUTION_OPTIONS}
              value={output.resolution}
            />
            <NumberField
              label="Duration (S)"
              max={60}
              min={1}
              onChange={cameraPathRecorder.setDurationSeconds}
              step={0.5}
              value={cameraPathRecorder.durationSeconds}
            />
            <NumberField
              label="FPS"
              max={60}
              min={12}
              onChange={cameraPathRecorder.setFps}
              step={1}
              value={cameraPathRecorder.fps}
            />
            <label className="cinematic-editor__smoothness">
              <span>Path Smoothness {Math.round(cameraPathRecorder.pathSmoothness * 100)}%</span>
              <input
                aria-label="Path smoothness"
                max="1"
                min="0"
                onChange={(event) =>
                  cameraPathRecorder.setPathSmoothness(event.currentTarget.valueAsNumber)
                }
                step="0.01"
                type="range"
                value={cameraPathRecorder.pathSmoothness}
              />
            </label>
          </div>
          <div className="cinematic-editor__timeline-heading">
            <div>
              <strong>Camera Pose Track</strong>
              <span>Click or drag the rail. Space previews while this editor is open.</span>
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
            <label>
              <span>Frame</span>
              <input
                aria-label="Playhead frame"
                max={timelineFrames}
                min="0"
                onChange={(event) =>
                  cameraPathRecorder.setPlayheadTimeSeconds(
                    frameToTimeSeconds(event.currentTarget.valueAsNumber, cameraPathRecorder.fps),
                  )
                }
                step={1}
                type="number"
                value={playheadFrame}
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
              <span>0f/0s</span>
              <output>
                {formatFrameTimeLabel(
                  cameraPathRecorder.playheadTimeSeconds,
                  cameraPathRecorder.fps,
                )}
              </output>
              <span>
                {formatFrameTimeLabel(cameraPathRecorder.durationSeconds, cameraPathRecorder.fps)}
              </span>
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
                  <span>{formatFrameTimeLabel(keyframe.timeSeconds, cameraPathRecorder.fps)}</span>
                </button>
              ))
            )}
          </div>
        </div>

        <aside className="cinematic-editor__inspector cinematic-editor__inspector--pose">
          <div className="cinematic-editor__inspector-title">
            <span>Camera Pose</span>
            <strong>
              {selected
                ? formatFrameTimeLabel(selected.timeSeconds, cameraPathRecorder.fps)
                : "No keyframe selected"}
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
        <div className="cinematic-editor__file-actions">
          {cameraPathRecorder.exportResult ? (
            <a
              download={cameraPathRecorder.exportResult.fileName}
              href={cameraPathRecorder.exportResult.objectUrl}
            >
              Download ZIP
            </a>
          ) : null}
          <button
            disabled={keyframes.length === 0 || cameraPathRecorder.isBusy}
            onClick={cameraPathRecorder.downloadCameraPathJson}
            type="button"
          >
            Save JSON
          </button>
          <button
            disabled={cameraPathRecorder.isBusy}
            onClick={() => pathInputRef.current?.click()}
            type="button"
          >
            Load JSON
          </button>
          <button
            disabled={!cameraPathRecorder.canExport}
            onClick={cameraPathRecorder.exportVideo}
            type="button"
          >
            Export ZIP
          </button>
          <span>{keyframes.length} keyframes</span>
        </div>
      </footer>
    </section>
  );
}

function SelectField({
  label,
  onChange,
  options,
  value,
}: {
  readonly label: string;
  readonly onChange: (value: string) => void;
  readonly options: readonly string[];
  readonly value: string;
}) {
  return (
    <label>
      <span>{label}</span>
      <select onChange={(event) => onChange(event.currentTarget.value)} value={value}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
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
        label="Time (S)"
        max={cameraPathRecorder.durationSeconds}
        min={0}
        onChange={(value) => cameraPathRecorder.setKeyframeTime(keyframe.id, value)}
        step={1 / cameraPathRecorder.fps}
        value={keyframe.timeSeconds}
      />
      <NumberField
        label="Frame"
        max={readTimelineFrameCount(cameraPathRecorder.durationSeconds, cameraPathRecorder.fps)}
        min={0}
        onChange={(value) =>
          cameraPathRecorder.setKeyframeTime(
            keyframe.id,
            frameToTimeSeconds(value, cameraPathRecorder.fps),
          )
        }
        step={1}
        value={timeSecondsToFrame(keyframe.timeSeconds, cameraPathRecorder.fps)}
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

function readShortcutTarget(target: EventTarget | null): {
  readonly isContentEditable: boolean;
  readonly tagName: string;
} | null {
  if (!(target instanceof HTMLElement)) {
    return null;
  }
  return {
    isContentEditable: target.isContentEditable,
    tagName: target.tagName,
  };
}
