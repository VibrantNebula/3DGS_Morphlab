import {
  DEMO_DISPLACEMENT_EFFECTS,
  DEMO_MORPH_EFFECTS,
  cycleDeckValue,
} from "../../demo/demoEffectDecks";
import type { MorphEffectsState } from "../../morphEffects/morphEffectTypes";
import { restartFractalReveal } from "../../morphEffects/restartFractalReveal";
import { useMorphEffectSettings } from "../../morphEffects/useMorphEffects";
import type { SplatEffectsState } from "../../splatEffects/splatEffectTypes";
import { useSplatEffectSettings } from "../../splatEffects/useSplatEffects";
import type { SceneDefinition } from "../../types/scene";
import { PRODUCT_TERMS, readFractalRevealToggleLabel } from "../productTerminology";
import { EffectTitle, MobileSlider } from "./MobileHudControls";

export function EffectsTab({ splatEffects }: { readonly splatEffects: SplatEffectsState }) {
  const settings = useSplatEffectSettings(splatEffects);
  const selected =
    settings.mode === "off" ? (DEMO_DISPLACEMENT_EFFECTS[0] ?? "girihDecagon") : settings.mode;
  const enabled = settings.mode !== "off";
  const selectMode = (direction: -1 | 1) => {
    splatEffects.setMode(cycleDeckValue(DEMO_DISPLACEMENT_EFFECTS, selected, direction));
  };

  return (
    <section className="mobile-hud__section">
      <label className={`mobile-hud__toggle mobile-hud__toggle--${enabled ? "on" : "off"}`}>
        <input
          checked={enabled}
          onChange={(event) => splatEffects.setMode(event.currentTarget.checked ? selected : "off")}
          type="checkbox"
        />
        Displacement {enabled ? "Enabled" : "Disabled"}
      </label>
      <EffectTitle mode={selected} />
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button onClick={() => selectMode(-1)} type="button" aria-label="Previous effect">
          ←
        </button>
        <button onClick={() => selectMode(1)} type="button" aria-label="Next effect">
          →
        </button>
      </div>
      <MobileSlider
        label={`Displacement ${settings.fractalBreathing.displacementMeters.toFixed(2)}m`}
        max={4.5}
        min={0}
        onChange={(value) => splatEffects.setFractalBreathingValue("displacementMeters", value)}
        step={0.01}
        value={settings.fractalBreathing.displacementMeters}
      />
      <MobileSlider
        label={`Speed ${settings.timeline.durationSeconds.toFixed(1)}s cycle`}
        max={30}
        min={1}
        onChange={(value) => splatEffects.setTimelineValue("durationSeconds", value)}
        step={0.5}
        value={settings.timeline.durationSeconds}
      />
      {selected === "flowingRibbonLattice" ? (
        <>
          <MobileSlider
            label={`Symmetry ${settings.ribbonLattice.symmetry}`}
            max={12}
            min={3}
            onChange={(value) => splatEffects.setRibbonLatticeValue("symmetry", value)}
            step={1}
            value={settings.ribbonLattice.symmetry}
          />
          <MobileSlider
            label={`Ribbon ${settings.ribbonLattice.ribbonWidth.toFixed(3)}`}
            max={0.2}
            min={0.015}
            onChange={(value) => splatEffects.setRibbonLatticeValue("ribbonWidth", value)}
            step={0.005}
            value={settings.ribbonLattice.ribbonWidth}
          />
          <MobileSlider
            label={`Twist ${settings.ribbonLattice.twist.toFixed(2)}`}
            max={1.5}
            min={-1.5}
            onChange={(value) => splatEffects.setRibbonLatticeValue("twist", value)}
            step={0.05}
            value={settings.ribbonLattice.twist}
          />
        </>
      ) : null}
      {selected === "fractalTruchetMaze" ? (
        <>
          <MobileSlider
            label={`Tiles ${settings.gearyTilesReveal.cellDensity.toFixed(2)}`}
            max={8}
            min={0.8}
            onChange={(value) => splatEffects.setGearyTilesRevealValue("cellDensity", value)}
            step={0.05}
            value={settings.gearyTilesReveal.cellDensity}
          />
          <MobileSlider
            label={`Reveal ${settings.gearyTilesReveal.revealSharpness.toFixed(2)}`}
            max={1}
            min={0.05}
            onChange={(value) => splatEffects.setGearyTilesRevealValue("revealSharpness", value)}
            step={0.05}
            value={settings.gearyTilesReveal.revealSharpness}
          />
          <MobileSlider
            label={`Twist ${settings.gearyTilesReveal.twist.toFixed(2)}`}
            max={1.5}
            min={-1.5}
            onChange={(value) => splatEffects.setGearyTilesRevealValue("twist", value)}
            step={0.05}
            value={settings.gearyTilesReveal.twist}
          />
        </>
      ) : null}
      <button
        className="mobile-hud__wide-button"
        onClick={settings.timeline.isPlaying ? splatEffects.pause : splatEffects.play}
        type="button"
      >
        {settings.timeline.isPlaying ? "Pause" : "Play"}
      </button>
    </section>
  );
}

export function MorphTab({
  currentScene,
  morphEffects,
  scenes,
}: {
  readonly currentScene: SceneDefinition | null;
  readonly morphEffects: MorphEffectsState;
  readonly scenes: readonly SceneDefinition[];
}) {
  const settings = useMorphEffectSettings(morphEffects);
  const cycle = (direction: -1 | 1) => {
    morphEffects.setValue(
      "maskMode",
      cycleDeckValue(DEMO_MORPH_EFFECTS, settings.maskMode, direction),
    );
  };
  return (
    <section className="mobile-hud__section">
      <label
        className={`mobile-hud__toggle mobile-hud__toggle--${settings.enabled ? "on" : "off"}`}
      >
        <input
          checked={settings.enabled}
          onChange={(event) => morphEffects.setValue("enabled", event.currentTarget.checked)}
          type="checkbox"
        />
        Morph {settings.enabled ? "Enabled" : "Disabled"}
      </label>
      <label>
        <span>Target reality</span>
        <select
          onChange={(event) =>
            morphEffects.setValue("targetSceneId", event.currentTarget.value || null)
          }
          value={settings.targetSceneId ?? ""}
        >
          <option value="">Select a target</option>
          {scenes
            .filter((scene) => scene.id !== currentScene?.id)
            .map((scene) => (
              <option key={scene.id} value={scene.id}>
                {scene.label}
              </option>
            ))}
        </select>
      </label>
      <EffectTitle mode={settings.maskMode} />
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button onClick={() => cycle(-1)} type="button" aria-label="Previous morph">
          ←
        </button>
        <button onClick={() => cycle(1)} type="button" aria-label="Next morph">
          →
        </button>
      </div>
      <MobileSlider
        label={`Blend ${(settings.progress * 100).toFixed(0)}%`}
        max={1}
        min={0}
        onChange={morphEffects.seekProgress}
        step={0.01}
        value={settings.progress}
      />
      <MobileSlider
        label={`Motion ${settings.idleAnimationAmount.toFixed(2)}x`}
        max={3}
        min={0}
        onChange={(value) => morphEffects.setValue("idleAnimationAmount", value)}
        step={0.05}
        value={settings.idleAnimationAmount}
      />
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button
          disabled={!settings.targetSceneId}
          onClick={settings.playbackMode === "play" ? morphEffects.pause : morphEffects.play}
          type="button"
        >
          {settings.playbackMode === "play" ? "Pause" : "Play"}
        </button>
        <button onClick={() => morphEffects.seekProgress(0)} type="button">
          Reset
        </button>
      </div>
    </section>
  );
}

export function FractalRevealsTab({
  morphEffects,
  scenes,
}: {
  readonly morphEffects: MorphEffectsState;
  readonly scenes: readonly SceneDefinition[];
}) {
  const settings = useMorphEffectSettings(morphEffects);
  const cycle = (direction: -1 | 1) => {
    restartFractalReveal(
      morphEffects,
      cycleDeckValue(DEMO_MORPH_EFFECTS, settings.maskMode, direction),
    );
  };
  const enable = (enabled: boolean) => {
    morphEffects.setValue("sourceMode", "black");
    morphEffects.setValue("enabled", enabled);
  };
  return (
    <section className="mobile-hud__section">
      <label
        className={`mobile-hud__toggle mobile-hud__toggle--${settings.enabled && settings.sourceMode === "black" ? "on" : "off"}`}
      >
        <input
          checked={settings.enabled && settings.sourceMode === "black"}
          onChange={(event) => enable(event.currentTarget.checked)}
          type="checkbox"
        />
        {readFractalRevealToggleLabel(settings.enabled && settings.sourceMode === "black")}
      </label>
      <label>
        <span>Target reality</span>
        <select
          onChange={(event) => {
            morphEffects.setValue("targetSceneId", event.currentTarget.value || null);
            morphEffects.setValue("sourceMode", "black");
          }}
          value={settings.targetSceneId ?? ""}
        >
          <option value="">Select a target</option>
          {scenes.map((scene) => (
            <option key={scene.id} value={scene.id}>
              {scene.label}
            </option>
          ))}
        </select>
      </label>
      <EffectTitle mode={settings.maskMode} />
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button onClick={() => cycle(-1)} type="button" aria-label="Previous reveal">
          ←
        </button>
        <button onClick={() => cycle(1)} type="button" aria-label="Next reveal">
          →
        </button>
      </div>
      <MobileSlider
        label={`Reveal ${(settings.progress * 100).toFixed(0)}%`}
        max={1}
        min={0}
        onChange={(value) => {
          morphEffects.setValue("sourceMode", "black");
          morphEffects.seekProgress(value);
        }}
        step={0.01}
        value={settings.progress}
      />
      <MobileSlider
        label={`Duration ${settings.durationSeconds.toFixed(1)}s`}
        max={30}
        min={0.25}
        onChange={(value) => morphEffects.setValue("durationSeconds", value)}
        step={0.25}
        value={settings.durationSeconds}
      />
      <div className="mobile-hud__button-row mobile-hud__button-row--two">
        <button
          disabled={!settings.targetSceneId}
          onClick={
            settings.playbackMode === "play"
              ? morphEffects.pause
              : () => {
                  morphEffects.setValue("sourceMode", "black");
                  morphEffects.play();
                }
          }
          type="button"
        >
          {settings.playbackMode === "play" ? "Pause" : "Play"}
        </button>
        <button onClick={() => morphEffects.seekProgress(0)} type="button">
          Reset
        </button>
      </div>
      <p className="mobile-hud__note">
        {PRODUCT_TERMS.fractalReveals} animate from black to the target using the selected fractal
        mask.
      </p>
    </section>
  );
}
