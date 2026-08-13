import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from "react";
import { shouldStartCinematicPreviewFromKeyboard } from "../../camera/cameraEditorShortcuts";
import { readScrubbedNumber } from "../../camera/cameraPathSceneEditorMath";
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
  CinematicEffectClip,
  CinematicEffectKeyframe,
  CinematicEffectKind,
  CinematicEffectSnapshot,
} from "../../camera/cameraPathTypes";
import type { CameraPathRecorderState } from "../../camera/useCameraPathRecorder";
import { readDemoEffectLabel } from "../../demo/demoEffectDecks";
import { FRACTAL_MORPH_EFFECT_OPTIONS } from "../../morphEffects/morphEffectCatalog";
import type {
  MorphEffectSettings,
  MorphEffectsState,
  MorphMaskMode,
} from "../../morphEffects/morphEffectTypes";
import type {
  SplatEffectMode,
  SplatEffectSettings,
  SplatEffectsState,
} from "../../splatEffects/splatEffectTypes";
import type { SceneDefinition } from "../../types/scene";
import { SPLAT_EFFECT_MODE_OPTIONS } from "./SplatEffectsPanel";

const ASPECT_RATIO_OPTIONS: readonly CameraOutputAspectRatio[] = [
  "16:9",
  "9:16",
  "1:1",
  "4:5",
  "5:4",
  "4:3",
];
const RESOLUTION_OPTIONS: readonly CameraOutputResolution[] = ["4k", "1080p", "720p", "480p"];
const EFFECT_KIND_OPTIONS: readonly CinematicEffectKind[] = [
  "fractalReveal",
  "idleFractals",
  "sceneMorph",
  "displacement",
];
const CINEMATIC_DISPLACEMENT_MODES = SPLAT_EFFECT_MODE_OPTIONS.map(({ value }) => value).filter(
  (value) => value !== "displacementReveal" && value !== "screenKaleidoscope" && value !== "off",
);

export function CinematicTimelineEditor({
  cameraPathRecorder,
  morphEffects,
  scenes,
  splatEffects,
}: {
  readonly cameraPathRecorder: CameraPathRecorderState;
  readonly morphEffects: MorphEffectsState;
  readonly scenes: readonly SceneDefinition[];
  readonly splatEffects: SplatEffectsState;
}) {
  const pathInputRef = useRef<HTMLInputElement | null>(null);
  const [effectKindToAdd, setEffectKindToAdd] = useState<CinematicEffectKind>("fractalReveal");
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
  const selectedEffectClip =
    cameraPathRecorder.effectClips.find(
      (effectClip) => effectClip.id === cameraPathRecorder.selectedEffectClipId,
    ) ?? null;
  const selectedEffectKeyframe =
    selectedEffectClip?.keyframes.find(
      (keyframe) => keyframe.id === cameraPathRecorder.selectedEffectKeyframeId,
    ) ?? null;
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
    <section className="cinematic-editor" aria-label="Cinematic Editor">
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
          <label className="cinematic-editor__guide-toggle">
            <input
              checked={output.guides.enabled}
              onChange={(event) =>
                cameraPathRecorder.setCompositionGuide("enabled", event.currentTarget.checked)
              }
              type="checkbox"
            />
            <span>Show Guides</span>
          </label>
          <button
            aria-pressed={cameraPathRecorder.editorViewMode === "overview"}
            onClick={() => cameraPathRecorder.setEditorViewMode("overview")}
            type="button"
          >
            Third Person
          </button>
          <button
            className={
              selected && cameraPathRecorder.selectedKeyframeViewDirty
                ? "cinematic-editor__update-keyframe cinematic-editor__update-keyframe--dirty"
                : "cinematic-editor__update-keyframe"
            }
            onClick={cameraPathRecorder.addCurrentKeyframe}
            type="button"
          >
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
            {cameraPathRecorder.isPreviewing ? "Restart Preview" : "Preview"}
          </button>
          <button onClick={cameraPathRecorder.clearKeyframes} type="button">
            Clear Cameras
          </button>
          <button
            disabled={
              (keyframes.length === 0 && cameraPathRecorder.effectClips.length === 0) ||
              cameraPathRecorder.isBusy
            }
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
          {cameraPathRecorder.exportResult ? (
            <a
              className="cinematic-editor__download"
              download={cameraPathRecorder.exportResult.fileName}
              href={cameraPathRecorder.exportResult.objectUrl}
            >
              Download ZIP
            </a>
          ) : null}
          <button onClick={() => cameraPathRecorder.setCinematicMode(false)} type="button">
            Exit Cinematics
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
          <div className="cinematic-editor__effect-toolbar">
            <div>
              <strong>Effect Tracks</strong>
              <span>Sequence looks and keyframe their parameters.</span>
            </div>
            <select
              aria-label="Effect track type"
              onChange={(event) =>
                setEffectKindToAdd(event.currentTarget.value as CinematicEffectKind)
              }
              value={effectKindToAdd}
            >
              {EFFECT_KIND_OPTIONS.map((kind) => (
                <option key={kind} value={kind}>
                  {readEffectKindLabel(kind)}
                </option>
              ))}
            </select>
            <button onClick={() => cameraPathRecorder.addEffectClip(effectKindToAdd)} type="button">
              Add Effect
            </button>
          </div>
          <div className="cinematic-editor__effect-lanes" aria-label="Effect timeline tracks">
            {cameraPathRecorder.effectClips.length === 0 ? (
              <p>Add an effect at the playhead to build a cinematic sequence.</p>
            ) : (
              cameraPathRecorder.effectClips.map((effectClip) => (
                <EffectTimelineLane
                  cameraPathRecorder={cameraPathRecorder}
                  durationSeconds={cameraPathRecorder.durationSeconds}
                  effectClip={effectClip}
                  key={effectClip.id}
                />
              ))
            )}
          </div>
        </div>

        <aside className="cinematic-editor__inspector cinematic-editor__inspector--pose">
          <div className="cinematic-editor__inspector-title">
            <span>{selectedEffectClip ? "Effect Clip" : "Camera Pose"}</span>
            <strong>
              {selectedEffectClip
                ? readEffectKindLabel(selectedEffectClip.kind)
                : selected
                  ? formatFrameTimeLabel(selected.timeSeconds, cameraPathRecorder.fps)
                  : "No keyframe selected"}
            </strong>
          </div>
          {selectedEffectClip ? (
            <EffectInspector
              cameraPathRecorder={cameraPathRecorder}
              effectClip={selectedEffectClip}
              effectKeyframe={selectedEffectKeyframe}
              morphEffects={morphEffects}
              scenes={scenes}
              splatEffects={splatEffects}
            />
          ) : selected ? (
            <KeyframeInspector cameraPathRecorder={cameraPathRecorder} keyframe={selected} />
          ) : (
            <p>Select a camera keyframe or effect clip to edit it.</p>
          )}
        </aside>
      </div>

      <footer className="cinematic-editor__footer">
        <span>{cameraPathRecorder.statusMessage}</span>
        <span>
          {keyframes.length} camera keyframes · {cameraPathRecorder.effectClips.length} effect clips
        </span>
      </footer>
    </section>
  );
}

function EffectTimelineLane({
  cameraPathRecorder,
  durationSeconds,
  effectClip,
}: {
  readonly cameraPathRecorder: CameraPathRecorderState;
  readonly durationSeconds: number;
  readonly effectClip: CinematicEffectClip;
}) {
  const selected = cameraPathRecorder.selectedEffectClipId === effectClip.id;
  const left = toPercent(effectClip.startTimeSeconds, durationSeconds);
  const width = Math.max(
    1.5,
    toPercent(effectClip.endTimeSeconds - effectClip.startTimeSeconds, durationSeconds),
  );
  return (
    <div className="cinematic-editor__effect-lane">
      <span>{readEffectKindLabel(effectClip.kind)}</span>
      <div>
        <button
          aria-pressed={selected}
          className="cinematic-editor__effect-clip"
          onClick={() => cameraPathRecorder.setSelectedEffectClipId(effectClip.id)}
          style={{ left: `${left}%`, width: `${width}%` }}
          type="button"
        >
          {readEffectKindLabel(effectClip.kind)}
        </button>
        {effectClip.keyframes.map((keyframe) => (
          <button
            aria-label={`Select ${readEffectKindLabel(effectClip.kind)} keyframe`}
            aria-pressed={cameraPathRecorder.selectedEffectKeyframeId === keyframe.id}
            className="cinematic-editor__effect-key"
            key={keyframe.id}
            onClick={() => cameraPathRecorder.setSelectedEffectKeyframeId(keyframe.id)}
            style={{ left: `${toPercent(keyframe.timeSeconds, durationSeconds)}%` }}
            type="button"
          />
        ))}
      </div>
    </div>
  );
}

function EffectInspector({
  cameraPathRecorder,
  effectClip,
  effectKeyframe,
  morphEffects,
  scenes,
  splatEffects,
}: {
  readonly cameraPathRecorder: CameraPathRecorderState;
  readonly effectClip: CinematicEffectClip;
  readonly effectKeyframe: CinematicEffectKeyframe | null;
  readonly morphEffects: MorphEffectsState;
  readonly scenes: readonly SceneDefinition[];
  readonly splatEffects: SplatEffectsState;
}) {
  const setSnapshot = (snapshot: CinematicEffectSnapshot) => {
    if (effectKeyframe) cameraPathRecorder.setEffectKeyframeSnapshot(effectKeyframe.id, snapshot);
  };
  const setMorph = (values: Partial<MorphEffectSettings>) => {
    if (!effectKeyframe?.snapshot.morph) return;
    setSnapshot({
      ...effectKeyframe.snapshot,
      morph: { ...effectKeyframe.snapshot.morph, ...values },
    });
  };
  const setSplat = (values: Partial<SplatEffectSettings>) => {
    if (!effectKeyframe?.snapshot.splat) return;
    setSnapshot({
      ...effectKeyframe.snapshot,
      splat: { ...effectKeyframe.snapshot.splat, ...values },
    });
  };

  return (
    <div className="cinematic-editor__fields cinematic-editor__effect-inspector">
      <div className="cinematic-editor__effect-range">
        <NumberField
          label="Clip Start (S)"
          max={cameraPathRecorder.durationSeconds}
          min={0}
          onChange={(value) =>
            cameraPathRecorder.setEffectClipRange(effectClip.id, value, effectClip.endTimeSeconds)
          }
          value={effectClip.startTimeSeconds}
        />
        <NumberField
          label="Clip End (S)"
          max={cameraPathRecorder.durationSeconds}
          min={0}
          onChange={(value) =>
            cameraPathRecorder.setEffectClipRange(effectClip.id, effectClip.startTimeSeconds, value)
          }
          value={effectClip.endTimeSeconds}
        />
      </div>
      <div className="cinematic-editor__effect-actions">
        <button onClick={cameraPathRecorder.addOrUpdateEffectKeyframe} type="button">
          Capture Current Settings
        </button>
        <button onClick={() => cameraPathRecorder.removeEffectClip(effectClip.id)} type="button">
          Remove Clip
        </button>
      </div>
      {effectKeyframe ? (
        <>
          <NumberField
            label="Keyframe Time (S)"
            max={effectClip.endTimeSeconds}
            min={effectClip.startTimeSeconds}
            onChange={(value) => cameraPathRecorder.setEffectKeyframeTime(effectKeyframe.id, value)}
            step={1 / cameraPathRecorder.fps}
            value={effectKeyframe.timeSeconds}
          />
          {effectKeyframe.snapshot.morph ? (
            <MorphEffectKeyframeFields
              kind={effectClip.kind}
              scenes={scenes}
              setMorph={setMorph}
              setSnapshot={setSnapshot}
              snapshot={effectKeyframe.snapshot}
            />
          ) : null}
          {effectKeyframe.snapshot.splat ? (
            <DisplacementEffectKeyframeFields
              setSplat={setSplat}
              settings={effectKeyframe.snapshot.splat}
            />
          ) : null}
          <div className="cinematic-editor__effect-actions">
            <button
              onClick={() => cameraPathRecorder.removeEffectKeyframe(effectKeyframe.id)}
              type="button"
            >
              Remove Keyframe
            </button>
            <button
              onClick={() => {
                const snapshot =
                  effectClip.kind === "displacement"
                    ? {
                        ...effectKeyframe.snapshot,
                        splat: structuredClone(splatEffects.getSettings()),
                      }
                    : {
                        ...effectKeyframe.snapshot,
                        morph: structuredClone(morphEffects.getSettings()),
                      };
                setSnapshot(snapshot);
              }}
              type="button"
            >
              Refresh From Live Effect
            </button>
          </div>
        </>
      ) : (
        <p>Select a diamond keyframe or capture the current effect settings at the playhead.</p>
      )}
    </div>
  );
}

function MorphEffectKeyframeFields({
  kind,
  scenes,
  setMorph,
  setSnapshot,
  snapshot,
}: {
  readonly kind: CinematicEffectKind;
  readonly scenes: readonly SceneDefinition[];
  readonly setMorph: (values: Partial<MorphEffectSettings>) => void;
  readonly setSnapshot: (snapshot: CinematicEffectSnapshot) => void;
  readonly snapshot: CinematicEffectSnapshot;
}) {
  const settings = snapshot.morph;
  if (!settings) return null;
  return (
    <>
      <label>
        <span>Fractal Pattern</span>
        <select
          onChange={(event) => setMorph({ maskMode: event.currentTarget.value as MorphMaskMode })}
          value={settings.maskMode}
        >
          {FRACTAL_MORPH_EFFECT_OPTIONS.map(({ value }) => (
            <option key={value} value={value}>
              {kind === "fractalReveal"
                ? `${readDemoEffectLabel(value)} Reveal`
                : readDemoEffectLabel(value)}
            </option>
          ))}
        </select>
      </label>
      <SceneFields kind={kind} scenes={scenes} setSnapshot={setSnapshot} snapshot={snapshot} />
      <div className="cinematic-editor__effect-parameter-grid">
        <NumberField
          label="Progress %"
          max={100}
          min={0}
          onChange={(value) => setMorph({ progress: value / 100 })}
          step={1}
          value={settings.progress * 100}
        />
        <NumberField
          label="Radius (M)"
          min={0.1}
          onChange={(value) => setMorph({ radiusMeters: value })}
          value={settings.radiusMeters}
        />
        <NumberField
          label="Softness (M)"
          min={0.01}
          onChange={(value) => setMorph({ softnessMeters: value })}
          value={settings.softnessMeters}
        />
        <NumberField
          label="Idle Motion"
          max={2}
          min={0}
          onChange={(value) => setMorph({ idleAnimationAmount: value })}
          value={settings.idleAnimationAmount}
        />
        <NumberField
          label="Center X"
          onChange={(value) => setMorph({ centerX: value })}
          value={settings.centerX}
        />
        <NumberField
          label="Center Y"
          onChange={(value) => setMorph({ centerY: value })}
          value={settings.centerY}
        />
        <NumberField
          label="Center Z"
          onChange={(value) => setMorph({ centerZ: value })}
          value={settings.centerZ}
        />
      </div>
      <div className="cinematic-editor__effect-parameter-grid">
        <ToggleField
          checked={settings.invert}
          label="Invert Mask"
          onChange={(invert) => setMorph({ invert })}
        />
        <ToggleField
          checked={settings.reverseFractalDirection}
          label="Reverse Direction"
          onChange={(reverseFractalDirection) => setMorph({ reverseFractalDirection })}
        />
        <ToggleField
          checked={settings.experimentalFractalDisplacementEnabled}
          label="Fractal Displacement"
          onChange={(experimentalFractalDisplacementEnabled) =>
            setMorph({ experimentalFractalDisplacementEnabled })
          }
        />
        <ToggleField
          checked={settings.debugField}
          label="Debug Field"
          onChange={(debugField) => setMorph({ debugField })}
        />
        <NumberField
          label="Fractal Displace (M)"
          min={0}
          onChange={(experimentalFractalDisplacementMeters) =>
            setMorph({ experimentalFractalDisplacementMeters })
          }
          value={settings.experimentalFractalDisplacementMeters}
        />
        <label>
          <span>Color Style</span>
          <select
            onChange={(event) =>
              setMorph({
                shaderStyle: event.currentTarget.value as MorphEffectSettings["shaderStyle"],
              })
            }
            value={settings.shaderStyle}
          >
            <option value="clean">Clean</option>
            <option value="fire">Fire</option>
            <option value="plasma">Plasma</option>
          </select>
        </label>
        <label>
          <span>Asset Quality</span>
          <select
            onChange={(event) =>
              setMorph({ assetMode: event.currentTarget.value as MorphEffectSettings["assetMode"] })
            }
            value={settings.assetMode}
          >
            <option value="forceLR">Performance</option>
            <option value="performance">Automatic</option>
          </select>
        </label>
      </div>
    </>
  );
}

function SceneFields({
  kind,
  scenes,
  setSnapshot,
  snapshot,
}: {
  readonly kind: CinematicEffectKind;
  readonly scenes: readonly SceneDefinition[];
  readonly setSnapshot: (snapshot: CinematicEffectSnapshot) => void;
  readonly snapshot: CinematicEffectSnapshot;
}) {
  return (
    <div className="cinematic-editor__scene-fields">
      <label>
        <span>{kind === "sceneMorph" ? "Scene A" : "Reality"}</span>
        <select
          onChange={(event) => setSnapshot({ ...snapshot, sceneAId: event.currentTarget.value })}
          value={snapshot.sceneAId ?? ""}
        >
          {scenes.map((scene) => (
            <option key={scene.id} value={scene.id}>
              {scene.label}
            </option>
          ))}
        </select>
      </label>
      {kind === "sceneMorph" ? (
        <label>
          <span>Scene B</span>
          <select
            onChange={(event) =>
              setSnapshot({
                ...snapshot,
                morph: snapshot.morph
                  ? { ...snapshot.morph, targetSceneId: event.currentTarget.value }
                  : null,
                sceneBId: event.currentTarget.value,
              })
            }
            value={snapshot.sceneBId ?? ""}
          >
            {scenes.map((scene) => (
              <option key={scene.id} value={scene.id}>
                {scene.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}

function DisplacementEffectKeyframeFields({
  setSplat,
  settings,
}: {
  readonly setSplat: (values: Partial<SplatEffectSettings>) => void;
  readonly settings: SplatEffectSettings;
}) {
  const setFractal = (values: Partial<SplatEffectSettings["fractalBreathing"]>) =>
    setSplat({ fractalBreathing: { ...settings.fractalBreathing, ...values } });
  const setRibbon = (values: Partial<SplatEffectSettings["ribbonLattice"]>) =>
    setSplat({ ribbonLattice: { ...settings.ribbonLattice, ...values } });
  const setGeary = (values: Partial<SplatEffectSettings["gearyTilesReveal"]>) =>
    setSplat({ gearyTilesReveal: { ...settings.gearyTilesReveal, ...values } });
  const setTwist = (values: Partial<SplatEffectSettings["twist"]>) =>
    setSplat({ twist: { ...settings.twist, ...values } });
  const setVolumetric = (values: Partial<SplatEffectSettings["volumetricKaleidoscope"]>) =>
    setSplat({ volumetricKaleidoscope: { ...settings.volumetricKaleidoscope, ...values } });
  return (
    <>
      <label>
        <span>Displacement Mode</span>
        <select
          onChange={(event) => setSplat({ mode: event.currentTarget.value as SplatEffectMode })}
          value={settings.mode}
        >
          {CINEMATIC_DISPLACEMENT_MODES.map((value) => (
            <option key={value} value={value}>
              {readDemoEffectLabel(value)}
            </option>
          ))}
        </select>
      </label>
      <div className="cinematic-editor__effect-parameter-grid">
        <NumberField
          label="Progress %"
          max={100}
          min={0}
          onChange={(value) =>
            setSplat({ timeline: { ...settings.timeline, progress: value / 100 } })
          }
          step={1}
          value={settings.timeline.progress * 100}
        />
      </div>
      {settings.mode !== "twist" && settings.mode !== "volumetricKaleidoscope" ? (
        <div className="cinematic-editor__effect-parameter-grid">
          <NumberField
            label="Displace (M)"
            min={0}
            onChange={(displacementMeters) => setFractal({ displacementMeters })}
            value={settings.fractalBreathing.displacementMeters}
          />
          <NumberField
            label="Radius (M)"
            min={0.1}
            onChange={(radiusMeters) => setFractal({ radiusMeters })}
            value={settings.fractalBreathing.radiusMeters}
          />
          <NumberField
            label="Frequency"
            min={0.01}
            onChange={(frequency) => setFractal({ frequency })}
            value={settings.fractalBreathing.frequency}
          />
          <NumberField
            label="Color Amount"
            min={0}
            max={1}
            onChange={(colorIntensity) => setFractal({ colorIntensity })}
            value={settings.fractalBreathing.colorIntensity}
          />
          <NumberField
            label="Center X"
            onChange={(centerX) => setFractal({ centerX })}
            value={settings.fractalBreathing.centerX}
          />
          <NumberField
            label="Center Y"
            onChange={(centerY) => setFractal({ centerY })}
            value={settings.fractalBreathing.centerY}
          />
          <NumberField
            label="Center Z"
            onChange={(centerZ) => setFractal({ centerZ })}
            value={settings.fractalBreathing.centerZ}
          />
          <ToggleField
            checked={settings.fractalBreathing.debugField}
            label="Debug Field"
            onChange={(debugField) => setFractal({ debugField })}
          />
        </div>
      ) : null}
      {settings.mode === "flowingRibbonLattice" ? (
        <div className="cinematic-editor__effect-parameter-grid">
          <NumberField
            label="Symmetry"
            min={2}
            max={12}
            step={1}
            onChange={(symmetry) => setRibbon({ symmetry })}
            value={settings.ribbonLattice.symmetry}
          />
          <NumberField
            label="Cell Density"
            min={0.1}
            onChange={(cellDensity) => setRibbon({ cellDensity })}
            value={settings.ribbonLattice.cellDensity}
          />
          <NumberField
            label="Ribbon Width"
            min={0.01}
            onChange={(ribbonWidth) => setRibbon({ ribbonWidth })}
            value={settings.ribbonLattice.ribbonWidth}
          />
          <NumberField
            label="Fold Strength"
            min={0}
            onChange={(foldStrength) => setRibbon({ foldStrength })}
            value={settings.ribbonLattice.foldStrength}
          />
          <NumberField
            label="Twist"
            onChange={(twist) => setRibbon({ twist })}
            value={settings.ribbonLattice.twist}
          />
          <NumberField
            label="Color Phase"
            onChange={(colorPhase) => setRibbon({ colorPhase })}
            value={settings.ribbonLattice.colorPhase}
          />
        </div>
      ) : null}
      {settings.mode === "fractalTruchetMaze" ? (
        <div className="cinematic-editor__effect-parameter-grid">
          <NumberField
            label="Cell Density"
            min={0.1}
            onChange={(cellDensity) => setGeary({ cellDensity })}
            value={settings.gearyTilesReveal.cellDensity}
          />
          <NumberField
            label="Line Width"
            min={0.01}
            onChange={(lineWidth) => setGeary({ lineWidth })}
            value={settings.gearyTilesReveal.lineWidth}
          />
          <NumberField
            label="Reveal Sharpness"
            min={0.01}
            onChange={(revealSharpness) => setGeary({ revealSharpness })}
            value={settings.gearyTilesReveal.revealSharpness}
          />
          <NumberField
            label="Twist"
            onChange={(twist) => setGeary({ twist })}
            value={settings.gearyTilesReveal.twist}
          />
          <NumberField
            label="Color Phase"
            onChange={(colorPhase) => setGeary({ colorPhase })}
            value={settings.gearyTilesReveal.colorPhase}
          />
        </div>
      ) : null}
      {settings.mode === "twist" ? (
        <div className="cinematic-editor__effect-parameter-grid">
          <NumberField
            label="Start Strength"
            onChange={(strengthStart) => setTwist({ strengthStart })}
            value={settings.twist.strengthStart}
          />
          <NumberField
            label="End Strength"
            onChange={(strengthEnd) => setTwist({ strengthEnd })}
            value={settings.twist.strengthEnd}
          />
          <NumberField
            label="Radius (M)"
            min={0.1}
            onChange={(influenceRadius) => setTwist({ influenceRadius })}
            value={settings.twist.influenceRadius}
          />
          <NumberField
            label="Falloff"
            min={0.1}
            onChange={(falloff) => setTwist({ falloff })}
            value={settings.twist.falloff}
          />
          <NumberField
            label="Center X"
            onChange={(centerX) => setTwist({ centerX })}
            value={settings.twist.centerX}
          />
          <NumberField
            label="Center Y"
            onChange={(centerY) => setTwist({ centerY })}
            value={settings.twist.centerY}
          />
          <NumberField
            label="Center Z"
            onChange={(centerZ) => setTwist({ centerZ })}
            value={settings.twist.centerZ}
          />
          <NumberField
            label="Effect Scale"
            min={0.01}
            onChange={(effectScale) => setTwist({ effectScale })}
            value={settings.twist.effectScale}
          />
          <ToggleField
            checked={settings.twist.debugField}
            label="Debug Field"
            onChange={(debugField) => setTwist({ debugField })}
          />
          <ToggleField
            checked={settings.twist.debugTint}
            label="Debug Tint"
            onChange={(debugTint) => setTwist({ debugTint })}
          />
        </div>
      ) : null}
      {settings.mode === "volumetricKaleidoscope" ? (
        <div className="cinematic-editor__effect-parameter-grid">
          <NumberField
            label="Instances"
            min={1}
            max={6}
            step={1}
            onChange={(instanceCount) => setVolumetric({ instanceCount })}
            value={settings.volumetricKaleidoscope.instanceCount}
          />
          <NumberField
            label="Phase"
            onChange={(phaseDegrees) => setVolumetric({ phaseDegrees })}
            value={settings.volumetricKaleidoscope.phaseDegrees}
          />
          <NumberField
            label="Center X"
            onChange={(centerX) => setVolumetric({ centerX })}
            value={settings.volumetricKaleidoscope.centerX}
          />
          <NumberField
            label="Center Y"
            onChange={(centerY) => setVolumetric({ centerY })}
            value={settings.volumetricKaleidoscope.centerY}
          />
          <NumberField
            label="Center Z"
            onChange={(centerZ) => setVolumetric({ centerZ })}
            value={settings.volumetricKaleidoscope.centerZ}
          />
          <ToggleField
            checked={settings.volumetricKaleidoscope.mirrorAlternateInstances}
            label="Mirror Alternates"
            onChange={(mirrorAlternateInstances) => setVolumetric({ mirrorAlternateInstances })}
          />
          <ToggleField
            checked={settings.volumetricKaleidoscope.debugField}
            label="Debug Field"
            onChange={(debugField) => setVolumetric({ debugField })}
          />
        </div>
      ) : null}
      <p className="cinematic-editor__effect-note">
        Every exposed displacement setting is stored in each keyframe. Use Control Studio for the
        full mode-specific controls, then capture or refresh this keyframe.
      </p>
    </>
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
          scrubSensitivity={0.02}
          value={keyframe.position.x}
        />
        <NumberField
          label="Y"
          onChange={(value) => setPosition("y", value)}
          scrubSensitivity={0.02}
          value={keyframe.position.y}
        />
        <NumberField
          label="Z"
          onChange={(value) => setPosition("z", value)}
          scrubSensitivity={0.02}
          value={keyframe.position.z}
        />
      </div>
      <div className="cinematic-editor__field-group cinematic-editor__field-group--rotation">
        <span>Rotation</span>
        <NumberField
          label="Yaw"
          max={180}
          min={-180}
          onChange={(value) =>
            cameraPathRecorder.setKeyframeValues(keyframe.id, { yawDegrees: value })
          }
          scrubSensitivity={0.25}
          value={keyframe.yawDegrees}
        />
        <NumberField
          label="Pitch"
          max={89}
          min={-89}
          onChange={(value) =>
            cameraPathRecorder.setKeyframeValues(keyframe.id, { pitchDegrees: value })
          }
          scrubSensitivity={0.25}
          value={keyframe.pitchDegrees}
        />
        <NumberField
          label="Roll"
          max={180}
          min={-180}
          onChange={(value) =>
            cameraPathRecorder.setKeyframeValues(keyframe.id, { rollDegrees: value })
          }
          scrubSensitivity={0.25}
          value={keyframe.rollDegrees}
        />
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
  scrubSensitivity,
  step = 0.01,
  value,
}: {
  readonly label: string;
  readonly max?: number;
  readonly min?: number;
  readonly onChange: (value: number) => void;
  readonly scrubSensitivity?: number;
  readonly step?: number;
  readonly value: number;
}) {
  const [isScrubbing, setIsScrubbing] = useState(false);
  const scrubRef = useRef<{
    pointerId: number;
    startValue: number;
    startX: number;
    startY: number;
  } | null>(null);
  const stopScrubbing = (event: ReactPointerEvent<HTMLSpanElement>) => {
    if (scrubRef.current?.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    scrubRef.current = null;
    setIsScrubbing(false);
  };

  return (
    <label>
      <span
        className={
          scrubSensitivity === undefined
            ? undefined
            : isScrubbing
              ? "cinematic-editor__scrub-label cinematic-editor__scrub-label--active"
              : "cinematic-editor__scrub-label"
        }
        onPointerCancel={scrubSensitivity === undefined ? undefined : stopScrubbing}
        onPointerDown={
          scrubSensitivity === undefined
            ? undefined
            : (event) => {
                if (event.button !== 0) return;
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                scrubRef.current = {
                  pointerId: event.pointerId,
                  startValue: value,
                  startX: event.clientX,
                  startY: event.clientY,
                };
                setIsScrubbing(true);
              }
        }
        onPointerMove={
          scrubSensitivity === undefined
            ? undefined
            : (event) => {
                const scrub = scrubRef.current;
                if (!scrub || scrub.pointerId !== event.pointerId) return;
                onChange(
                  readScrubbedNumber({
                    deltaX: event.clientX - scrub.startX,
                    deltaY: event.clientY - scrub.startY,
                    max: max ?? Number.POSITIVE_INFINITY,
                    min: min ?? Number.NEGATIVE_INFINITY,
                    sensitivity: scrubSensitivity * (event.shiftKey ? 0.2 : 1),
                    startValue: scrub.startValue,
                    step,
                  }),
                );
              }
        }
        onPointerUp={scrubSensitivity === undefined ? undefined : stopScrubbing}
        title={scrubSensitivity === undefined ? undefined : `Drag to adjust ${label}`}
      >
        {label}
      </span>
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

function ToggleField({
  checked,
  label,
  onChange,
}: {
  readonly checked: boolean;
  readonly label: string;
  readonly onChange: (checked: boolean) => void;
}) {
  return (
    <label className="cinematic-editor__parameter-toggle">
      <input
        checked={checked}
        onChange={(event) => onChange(event.currentTarget.checked)}
        type="checkbox"
      />
      <span>{label}</span>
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

function readEffectKindLabel(kind: CinematicEffectKind): string {
  if (kind === "fractalReveal") return "Fractal Reveal";
  if (kind === "idleFractals") return "Idle Fractals";
  if (kind === "sceneMorph") return "Scene to Scene Morph";
  return "Displacement";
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
