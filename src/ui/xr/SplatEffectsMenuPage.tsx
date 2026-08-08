import { Text } from "@react-three/drei";
import {
  LOCAL_EFFECT_RADIUS_MAX_METERS,
  LOCAL_EFFECT_RADIUS_MIN_METERS,
} from "../../config/effectScale";
import type {
  SplatEffectAxis,
  SplatEffectMode,
  SplatEffectPlaybackMode,
  SplatEffectsState,
} from "../../splatEffects/splatEffectTypes";
import { XRButton } from "./XRButton";
import { XRSlider } from "./XRSlider";
import { XR_UI_RENDER_ORDER, XR_UI_TEXT_MATERIAL_PROPS } from "./xrUiRendering";

export function SplatEffectsMenuPage({
  onBack,
  splatEffects,
}: {
  readonly onBack: () => void;
  readonly splatEffects: SplatEffectsState;
}) {
  const settings = splatEffects.settings;
  const timeline = settings.timeline;
  const twist = settings.twist;
  const volumetric = settings.volumetricKaleidoscope;

  return (
    <>
      <MetricField label="Mode" position={[-0.38, 0.16, 0.03]} value={modeLabel(settings.mode)} />
      <MetricField
        compact
        label="Time"
        position={[0.08, 0.16, 0.03]}
        value={`${(timeline.progress * 100).toFixed(0)}% / ${timeline.durationSeconds.toFixed(1)}s`}
      />
      <XRButton
        fontSize={0.014}
        height={0.06}
        label="Off"
        onActivate={() => splatEffects.setMode("off")}
        position={[-0.34, 0.08, 0.025]}
        selected={settings.mode === "off"}
        width={0.13}
      />
      <XRButton
        fontSize={0.012}
        height={0.06}
        label="Fx"
        onActivate={() => splatEffects.setMode(nextFractalMode(settings.mode))}
        position={[-0.18, 0.08, 0.025]}
        selected={isFractalMode(settings.mode)}
        width={0.16}
      />
      <XRButton
        fontSize={0.014}
        height={0.06}
        label="Twist"
        onActivate={() => splatEffects.setMode("twist")}
        position={[0, 0.08, 0.025]}
        selected={settings.mode === "twist"}
        width={0.14}
      />
      <XRButton
        fontSize={0.011}
        height={0.06}
        label="3D"
        onActivate={() => splatEffects.setMode("volumetricKaleidoscope")}
        position={[0.17, 0.08, 0.025]}
        selected={settings.mode === "volumetricKaleidoscope"}
        width={0.13}
      />
      <XRButton
        disabled
        fontSize={0.011}
        height={0.06}
        label="2D"
        onActivate={() => splatEffects.setMode("screenKaleidoscope")}
        position={[0.33, 0.08, 0.025]}
        selected={settings.mode === "screenKaleidoscope"}
        width={0.13}
      />

      <XRButton
        fontSize={0.014}
        height={0.052}
        label={timeline.isPlaying ? "Pause" : "Play"}
        onActivate={timeline.isPlaying ? splatEffects.pause : splatEffects.play}
        position={[-0.25, 0.005, 0.025]}
        selected={timeline.isPlaying}
        width={0.18}
      />
      <XRButton
        fontSize={0.014}
        height={0.052}
        label="Restart"
        onActivate={splatEffects.restart}
        position={[-0.04, 0.005, 0.025]}
        width={0.18}
      />
      <XRButton
        fontSize={0.012}
        height={0.052}
        label={playbackModeLabel(timeline.playbackMode)}
        onActivate={() =>
          splatEffects.setTimelineValue("playbackMode", nextPlaybackMode(timeline.playbackMode))
        }
        position={[0.19, 0.005, 0.025]}
        selected={timeline.playbackMode !== "once"}
        width={0.22}
      />
      <XRSlider
        label="Timeline"
        max={1}
        min={0}
        onChange={splatEffects.seekProgress}
        position={[0, -0.065, 0.03]}
        step={0.01}
        value={timeline.progress}
        width={0.72}
      />
      <XRSlider
        label="Duration"
        max={60}
        min={0.25}
        onChange={(value) => splatEffects.setTimelineValue("durationSeconds", value)}
        position={[0, -0.125, 0.03]}
        step={0.25}
        value={timeline.durationSeconds}
        width={0.72}
      />

      <MetricField label="Twist" position={[-0.38, -0.19, 0.03]} value={twist.axis.toUpperCase()} />
      <AxisButtons
        activeAxis={twist.axis}
        includeXyz
        onSelect={(axis) => splatEffects.setTwistValue("axis", axis)}
        y={-0.245}
      />
      <XRSlider
        label="Ramp Start"
        max={0.12}
        min={-0.12}
        onChange={(value) => splatEffects.setTwistValue("strengthStart", value)}
        position={[0, -0.305, 0.03]}
        step={0.001}
        value={twist.strengthStart}
        width={0.72}
      />
      <XRSlider
        label="Ramp End"
        max={0.12}
        min={-0.12}
        onChange={(value) => splatEffects.setTwistValue("strengthEnd", value)}
        position={[0, -0.365, 0.03]}
        step={0.001}
        value={twist.strengthEnd}
        width={0.72}
      />
      <XRSlider
        label="Effect Scale"
        max={4}
        min={0.05}
        onChange={(value) => splatEffects.setTwistValue("effectScale", value)}
        position={[0, -0.425, 0.03]}
        step={0.05}
        value={twist.effectScale}
        width={0.72}
      />
      <XRSlider
        label="Emitters"
        max={6}
        min={1}
        onChange={(value) => splatEffects.setTwistValue("emitterCount", value)}
        position={[0, -0.485, 0.03]}
        step={1}
        value={twist.emitterCount}
        width={0.72}
      />
      <XRSlider
        label="Emitter Radius"
        max={LOCAL_EFFECT_RADIUS_MAX_METERS}
        min={0}
        onChange={(value) => splatEffects.setTwistValue("emitterRadius", value)}
        position={[0, -0.545, 0.03]}
        step={0.05}
        value={twist.emitterRadius}
        width={0.72}
      />
      <XRSlider
        label="Influence Radius"
        max={LOCAL_EFFECT_RADIUS_MAX_METERS}
        min={LOCAL_EFFECT_RADIUS_MIN_METERS}
        onChange={(value) => splatEffects.setTwistValue("influenceRadius", value)}
        position={[0, -0.605, 0.03]}
        step={0.05}
        value={twist.influenceRadius}
        width={0.72}
      />
      <XRSlider
        label="Falloff"
        max={8}
        min={0.25}
        onChange={(value) => splatEffects.setTwistValue("falloff", value)}
        position={[0, -0.665, 0.03]}
        step={0.25}
        value={twist.falloff}
        width={0.72}
      />
      <XRButton
        fontSize={0.014}
        height={0.055}
        label={twist.debugField ? "Field Debug On" : "Field Debug Off"}
        onActivate={() => splatEffects.setTwistValue("debugField", !twist.debugField)}
        position={[-0.24, -0.745, 0.025]}
        selected={twist.debugField}
        width={0.28}
      />
      <XRButton
        fontSize={0.014}
        height={0.055}
        label={twist.debugTint ? "Debug Tint On" : "Debug Tint Off"}
        onActivate={() => splatEffects.setTwistValue("debugTint", !twist.debugTint)}
        position={[0.1, -0.745, 0.025]}
        selected={twist.debugTint}
        width={0.28}
      />
      <MetricField
        compact
        label="3D Axis"
        position={[-0.38, -0.81, 0.03]}
        value={volumetric.axis.toUpperCase()}
      />
      <AxisButtons
        activeAxis={volumetric.axis}
        includeXyz
        onSelect={(axis) => splatEffects.setVolumetricKaleidoscopeValue("axis", axis)}
        preferYFirst
        y={-0.865}
      />
      <XRButton
        fontSize={0.012}
        height={0.055}
        label={volumetric.mirrorAlternateInstances ? "Mirror Alt On" : "Mirror Alt Off"}
        onActivate={() =>
          splatEffects.setVolumetricKaleidoscopeValue(
            "mirrorAlternateInstances",
            !volumetric.mirrorAlternateInstances,
          )
        }
        position={[0, -0.925, 0.025]}
        selected={volumetric.mirrorAlternateInstances}
        width={0.32}
      />
      <XRSlider
        label="3D Kaleido Instances"
        max={6}
        min={1}
        onChange={(value) => splatEffects.setVolumetricKaleidoscopeValue("instanceCount", value)}
        position={[0, -0.985, 0.03]}
        step={1}
        value={volumetric.instanceCount}
        width={0.72}
      />
      <XRButton
        fontSize={0.014}
        height={0.055}
        label={volumetric.debugField ? "3D Debug On" : "3D Debug Off"}
        onActivate={() =>
          splatEffects.setVolumetricKaleidoscopeValue("debugField", !volumetric.debugField)
        }
        position={[-0.24, -1.065, 0.025]}
        selected={volumetric.debugField}
        width={0.28}
      />
      <XRButton
        fontSize={0.016}
        height={0.055}
        label="Reset"
        onActivate={splatEffects.resetEffects}
        position={[0.1, -1.065, 0.025]}
        width={0.22}
      />
      <XRButton
        fontSize={0.019}
        height={0.055}
        label="Back"
        onActivate={onBack}
        position={[0.34, -1.065, 0.025]}
        width={0.22}
      />
    </>
  );
}

function AxisButtons({
  activeAxis,
  includeXyz = false,
  onSelect,
  preferYFirst = false,
  y,
}: {
  readonly activeAxis: SplatEffectAxis;
  readonly includeXyz?: boolean;
  readonly onSelect: (axis: SplatEffectAxis) => void;
  readonly preferYFirst?: boolean;
  readonly y: number;
}) {
  const primaryAxes = preferYFirst ? (["y", "x", "z"] as const) : (["x", "y", "z"] as const);
  const axes = includeXyz ? ([...primaryAxes, "xyz"] as const) : primaryAxes;
  return (
    <>
      {axes.map((axis, index) => (
        <XRButton
          fontSize={axis === "xyz" ? 0.012 : 0.016}
          height={0.052}
          key={axis}
          label={axis.toUpperCase()}
          onActivate={() => onSelect(axis)}
          position={[-0.18 + index * 0.12, y, 0.025]}
          selected={activeAxis === axis}
          width={0.09}
        />
      ))}
    </>
  );
}

function MetricField({
  color = "#f3f5f7",
  compact = false,
  label,
  position,
  value,
}: {
  readonly color?: string;
  readonly compact?: boolean;
  readonly label: string;
  readonly position: [number, number, number];
  readonly value: string;
}) {
  return (
    <group position={position}>
      <Text
        anchorX="left"
        anchorY="middle"
        color="#90a1b2"
        fontSize={compact ? 0.016 : 0.021}
        {...XR_UI_TEXT_MATERIAL_PROPS}
        maxWidth={compact ? 0.1 : 0.16}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        {label}
      </Text>
      <Text
        anchorX="left"
        anchorY="middle"
        color={color}
        fontSize={compact ? 0.018 : 0.025}
        {...XR_UI_TEXT_MATERIAL_PROPS}
        maxWidth={compact ? 0.28 : 0.5}
        position={[compact ? 0.105 : 0.18, 0, 0]}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        {value}
      </Text>
    </group>
  );
}

function modeLabel(mode: SplatEffectMode): string {
  switch (mode) {
    case "off":
      return "Off";
    case "fractalBreathing":
      return "Fractal Breathing";
    case "squareKaleidoscopicIfs":
      return "Square IFS";
    case "hexKaleidoscopicIfs":
      return "Hex IFS";
    case "fractalTruchetMaze":
      return "Truchet Maze";
    case "periodicDomainWarpedTessellation":
      return "Domain Warp";
    case "polarLogRadialTunnel":
      return "Radial Tunnel";
    case "flowerOfLifeLattice":
      return "Flower Lattice";
    case "sierpinskiMirrorMandala":
      return "Sierpinski";
    case "apollonianCirclePackingTessellation":
      return "Apollonian";
    case "kochSnowflakeHexTiling":
      return "Koch Hex";
    case "recursiveSquareTempleTessellation":
      return "Square Temple";
    case "apollonianFlowerOfLife":
      return "Apollo Flower";
    case "breathingOvalNet":
      return "Oval Net";
    case "radialBloomTunnel":
      return "Radial Bloom";
    case "flowingRibbonLattice":
      return "Ribbon";
    case "ornamentalCarpetWarp":
      return "Carpet";
    case "geometricGlyphCathedral":
      return "Glyph";
    case "radialRibbonCarpetHybrid":
      return "Hybrid";
    case "girihDecagon":
      return "Girih Dec";
    case "girihPentagon":
      return "Girih Pent";
    case "girihRhombus":
      return "Girih Rhomb";
    case "girihBowTie":
      return "Girih Bow";
    case "girihElongatedHexagon":
      return "Girih Hex";
    case "girihTileSet":
      return "Girih Set";
    case "wallpaperP4m":
      return "p4m";
    case "wallpaperP6m":
      return "p6m";
    case "wallpaperPmm":
      return "pmm";
    case "wallpaperCmm":
      return "cmm";
    case "wallpaperP4g":
      return "p4g";
    case "wallpaperP3m1":
      return "p3m1";
    case "wallpaperMosqueHybrid":
      return "Mosque";
    case "arabicStarEight":
      return "Star 8";
    case "arabicStarTen":
      return "Star 10";
    case "arabicStarTwelve":
      return "Star 12";
    case "arabicStarSixteen":
      return "Star 16";
    case "arabicRosetteCeiling":
      return "Rosette";
    case "fractalFireRing":
      return "Fire";
    case "passiveCurlNoise":
      return "Curl";
    case "matrixRain":
      return "Matrix";
    case "mandelbulbBloom":
      return "Mandelbulb";
    case "mengerTunnel":
      return "Menger";
    case "juliaOrbitWeb":
      return "Julia Web";
    case "kleinBottleFlow":
      return "Klein Flow";
    case "hypercubeLattice":
      return "Hypercube";
    case "strangeAttractorFog":
      return "Attractor";
    case "lyapunovGarden":
      return "Lyapunov";
    case "voronoiNebula":
      return "Voronoi";
    case "ridgedNoiseTemple":
      return "Ridged";
    case "curlStorm":
      return "Curl Storm";
    case "quaternionRose":
      return "Quat Rose";
    case "recursiveTorusKnots":
      return "Torus Knots";
    case "perlinMarbleVeins":
      return "Marble";
    case "cellularPulseField":
      return "Cell Pulse";
    case "interferenceMoire":
      return "Moire";
    case "phyllotaxisVortex":
      return "Phyllotaxis";
    case "cantorDustVeil":
      return "Cantor";
    case "dragonCurveLattice":
      return "Dragon";
    case "lissajousKnotField":
      return "Lissajous";
    case "reactionDiffusionSkin":
      return "Reaction";
    case "worleyCrackleShells":
      return "Worley";
    case "simplexAurora":
      return "Aurora";
    case "logarithmicShellCascade":
      return "Log Shell";
    case "kaleidoNoiseCathedral":
      return "Noise Cathedral";
    case "orbitTrapMandala":
      return "Orbit Trap";
    case "twist":
      return "Volumetric Twist";
    case "volumetricKaleidoscope":
      return "3DGS-Aware Kaleidoscope";
    case "screenKaleidoscope":
      return "2D Kaleidoscope Placeholder";
  }
}

function isFractalMode(mode: SplatEffectMode): boolean {
  return (
    mode === "fractalBreathing" ||
    mode === "squareKaleidoscopicIfs" ||
    mode === "hexKaleidoscopicIfs" ||
    mode === "fractalTruchetMaze" ||
    mode === "periodicDomainWarpedTessellation" ||
    mode === "polarLogRadialTunnel" ||
    mode === "flowerOfLifeLattice" ||
    mode === "sierpinskiMirrorMandala" ||
    mode === "apollonianCirclePackingTessellation" ||
    mode === "kochSnowflakeHexTiling" ||
    mode === "recursiveSquareTempleTessellation" ||
    mode === "apollonianFlowerOfLife" ||
    mode === "breathingOvalNet" ||
    mode === "radialBloomTunnel" ||
    mode === "flowingRibbonLattice" ||
    mode === "ornamentalCarpetWarp" ||
    mode === "geometricGlyphCathedral" ||
    mode === "radialRibbonCarpetHybrid" ||
    mode === "girihDecagon" ||
    mode === "girihPentagon" ||
    mode === "girihRhombus" ||
    mode === "girihBowTie" ||
    mode === "girihElongatedHexagon" ||
    mode === "girihTileSet" ||
    mode === "wallpaperP4m" ||
    mode === "wallpaperP6m" ||
    mode === "wallpaperPmm" ||
    mode === "wallpaperCmm" ||
    mode === "wallpaperP4g" ||
    mode === "wallpaperP3m1" ||
    mode === "wallpaperMosqueHybrid" ||
    mode === "arabicStarEight" ||
    mode === "arabicStarTen" ||
    mode === "arabicStarTwelve" ||
    mode === "arabicStarSixteen" ||
    mode === "arabicRosetteCeiling" ||
    mode === "fractalFireRing" ||
    mode === "passiveCurlNoise" ||
    mode === "matrixRain" ||
    isDeepFractalMode(mode)
  );
}

function isDeepFractalMode(mode: SplatEffectMode): boolean {
  return (
    mode === "mandelbulbBloom" ||
    mode === "mengerTunnel" ||
    mode === "juliaOrbitWeb" ||
    mode === "kleinBottleFlow" ||
    mode === "hypercubeLattice" ||
    mode === "strangeAttractorFog" ||
    mode === "lyapunovGarden" ||
    mode === "voronoiNebula" ||
    mode === "ridgedNoiseTemple" ||
    mode === "curlStorm" ||
    mode === "quaternionRose" ||
    mode === "recursiveTorusKnots" ||
    mode === "perlinMarbleVeins" ||
    mode === "cellularPulseField" ||
    mode === "interferenceMoire" ||
    mode === "phyllotaxisVortex" ||
    mode === "cantorDustVeil" ||
    mode === "dragonCurveLattice" ||
    mode === "lissajousKnotField" ||
    mode === "reactionDiffusionSkin" ||
    mode === "worleyCrackleShells" ||
    mode === "simplexAurora" ||
    mode === "logarithmicShellCascade" ||
    mode === "kaleidoNoiseCathedral" ||
    mode === "orbitTrapMandala"
  );
}

function nextFractalMode(mode: SplatEffectMode): SplatEffectMode {
  switch (mode) {
    case "fractalBreathing":
      return "squareKaleidoscopicIfs";
    case "squareKaleidoscopicIfs":
      return "hexKaleidoscopicIfs";
    case "hexKaleidoscopicIfs":
      return "fractalTruchetMaze";
    case "fractalTruchetMaze":
      return "periodicDomainWarpedTessellation";
    case "periodicDomainWarpedTessellation":
      return "polarLogRadialTunnel";
    case "polarLogRadialTunnel":
      return "flowerOfLifeLattice";
    case "flowerOfLifeLattice":
      return "sierpinskiMirrorMandala";
    case "sierpinskiMirrorMandala":
      return "apollonianCirclePackingTessellation";
    case "apollonianCirclePackingTessellation":
      return "kochSnowflakeHexTiling";
    case "kochSnowflakeHexTiling":
      return "recursiveSquareTempleTessellation";
    case "recursiveSquareTempleTessellation":
      return "apollonianFlowerOfLife";
    case "apollonianFlowerOfLife":
      return "breathingOvalNet";
    case "breathingOvalNet":
      return "radialBloomTunnel";
    case "radialBloomTunnel":
      return "flowingRibbonLattice";
    case "flowingRibbonLattice":
      return "ornamentalCarpetWarp";
    case "ornamentalCarpetWarp":
      return "geometricGlyphCathedral";
    case "geometricGlyphCathedral":
      return "radialRibbonCarpetHybrid";
    case "radialRibbonCarpetHybrid":
      return "girihDecagon";
    case "girihDecagon":
      return "girihPentagon";
    case "girihPentagon":
      return "girihRhombus";
    case "girihRhombus":
      return "girihBowTie";
    case "girihBowTie":
      return "girihElongatedHexagon";
    case "girihElongatedHexagon":
      return "girihTileSet";
    case "girihTileSet":
      return "wallpaperP4m";
    case "wallpaperP4m":
      return "wallpaperP6m";
    case "wallpaperP6m":
      return "wallpaperPmm";
    case "wallpaperPmm":
      return "wallpaperCmm";
    case "wallpaperCmm":
      return "wallpaperP4g";
    case "wallpaperP4g":
      return "wallpaperP3m1";
    case "wallpaperP3m1":
      return "wallpaperMosqueHybrid";
    case "wallpaperMosqueHybrid":
      return "arabicStarEight";
    case "arabicStarEight":
      return "arabicStarTen";
    case "arabicStarTen":
      return "arabicStarTwelve";
    case "arabicStarTwelve":
      return "arabicStarSixteen";
    case "arabicStarSixteen":
      return "arabicRosetteCeiling";
    case "arabicRosetteCeiling":
      return "fractalFireRing";
    case "fractalFireRing":
      return "passiveCurlNoise";
    case "passiveCurlNoise":
      return "matrixRain";
    case "matrixRain":
      return "mandelbulbBloom";
    case "mandelbulbBloom":
      return "mengerTunnel";
    case "mengerTunnel":
      return "juliaOrbitWeb";
    case "juliaOrbitWeb":
      return "kleinBottleFlow";
    case "kleinBottleFlow":
      return "hypercubeLattice";
    case "hypercubeLattice":
      return "strangeAttractorFog";
    case "strangeAttractorFog":
      return "lyapunovGarden";
    case "lyapunovGarden":
      return "voronoiNebula";
    case "voronoiNebula":
      return "ridgedNoiseTemple";
    case "ridgedNoiseTemple":
      return "curlStorm";
    case "curlStorm":
      return "quaternionRose";
    case "quaternionRose":
      return "recursiveTorusKnots";
    case "recursiveTorusKnots":
      return "perlinMarbleVeins";
    case "perlinMarbleVeins":
      return "cellularPulseField";
    case "cellularPulseField":
      return "interferenceMoire";
    case "interferenceMoire":
      return "phyllotaxisVortex";
    case "phyllotaxisVortex":
      return "cantorDustVeil";
    case "cantorDustVeil":
      return "dragonCurveLattice";
    case "dragonCurveLattice":
      return "lissajousKnotField";
    case "lissajousKnotField":
      return "reactionDiffusionSkin";
    case "reactionDiffusionSkin":
      return "worleyCrackleShells";
    case "worleyCrackleShells":
      return "simplexAurora";
    case "simplexAurora":
      return "logarithmicShellCascade";
    case "logarithmicShellCascade":
      return "kaleidoNoiseCathedral";
    case "kaleidoNoiseCathedral":
      return "orbitTrapMandala";
    case "orbitTrapMandala":
    case "off":
    case "screenKaleidoscope":
    case "twist":
    case "volumetricKaleidoscope":
      return "fractalBreathing";
  }
}

function nextPlaybackMode(mode: SplatEffectPlaybackMode): SplatEffectPlaybackMode {
  switch (mode) {
    case "cosineLoop":
      return "boomerang";
    case "boomerang":
      return "seamlessLoop";
    case "seamlessLoop":
      return "loop";
    case "loop":
      return "once";
    case "once":
      return "cosineLoop";
  }
}

function playbackModeLabel(mode: SplatEffectPlaybackMode): string {
  switch (mode) {
    case "cosineLoop":
      return "Cosine (WIP)";
    case "boomerang":
      return "Boomerang (WIP)";
    case "seamlessLoop":
      return "Seam (WIP)";
    case "loop":
      return "Loop (WIP)";
    case "once":
      return "Once (WIP)";
  }
}
