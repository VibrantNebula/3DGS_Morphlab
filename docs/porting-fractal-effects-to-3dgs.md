# Porting Morph Lab Fractal Effects To A 3DGS Renderer

This guide describes how to reproduce Morph Lab's implemented effects in another Gaussian Splatting
renderer. It is a code map and integration contract, not a claim that every renderer exposes the
hooks required by every effect.

Start with these sources:

- `src/fractal/effectRegistry.ts`: canonical effect id to shader integer mapping and field family.
- `src/fractal/referenceMath.ts`: executable CPU translations of the flagship field functions and
  the authored Fractal Reveal progression.
- `src/splatEffects/twistSplatModifier.ts`: Spark/Dyno GPU implementation for single-scene effects.
- `src/morphEffects/morphMaskModifier.ts`: Spark/Dyno GPU implementation for two-scene morphs and
  reveals from black.
- `src/splatEffects/splatEffectMath.ts`: input clamping and timeline envelopes.

## Minimum Renderer Contract

A renderer can port the core field, reveal, and displacement behavior if it can read, and before
rasterization modify, these per-Gaussian attributes:

```ts
interface PortableGaussian {
  restCenter: [number, number, number];
  center: [number, number, number];
  color: [number, number, number];
  opacity: number;
}
```

`restCenter` means the immutable center loaded from the asset. It may be a separate buffer or the
original input to a non-destructive shader stage. Always derive the frame's output center from this
value. Adding each frame's offset to the prior output causes drift and permanently deforms the scene.

Morph Lab does not change covariance, quaternion, or scale for the fractal fields described here.
Renderers may preserve those attributes. A renderer that only exposes a screen-space fragment hook
can reproduce color masks, but cannot reproduce splat-space displacement or spatially stable reveals.

Spark evaluates these shaders in the coordinate space of the `gsplat.center` supplied to the Dyno
modifier. This guide calls that **modifier space**. In the current integration, pivots, radii, and
displacement distances are supplied in that same space; setting names use `Meters` because authored
assets are expected to use a meter-scale scene. The shader does not apply or inspect a node's world
matrix. A port that evaluates after a model/world transform must transform both centers and pivots,
and must scale radii and displacement distances consistently.

The actual single-scene displacement inputs are:

```ts
interface PortableSingleSceneUniforms {
  mode: number; // SPLAT_EFFECT_SHADER_MODES
  fractalCenter: [number, number, number]; // modifier-space pivot
  fractalRadius: number;                    // modifier-space distance
  fractalProgress: number;                  // timeline value
  fractalTime: number;                      // elapsed effect seconds
  fractalFrequency: number;                 // dimensionless field density
  fractalDisplacement: number;              // modifier-space distance
  fractalColorIntensity: number;            // 0 preserves source RGB
  fractalDebugField: 0 | 1;
}
```

Modes `7` and `18` additionally consume the Geary and Ribbon parameters in
`FRACTAL_PARAMETER_CONTRACTS`: `gearyTilesCellDensity`, `gearyTilesColorPhase`,
`gearyTilesLineWidth`, `gearyTilesRevealSharpness`, `gearyTilesTwist`, `ribbonCellDensity`,
`ribbonColorPhase`, `ribbonFoldStrength`, `ribbonSymmetry`, `ribbonTwist`, and `ribbonWidth`. The
dedicated mode-`68` Displacement Reveal branch consumes the shared `fractalCenter`,
`fractalRadius`, and `fractalProgress` values plus:

```ts
interface PortableDisplacementRevealUniforms {
  displacementRevealFieldMode: number;  // a field mode in 5..39 or 43..67
  displacementRevealFieldScale: number; // dimensionless frequency, clamped 0.5..8
  displacementRevealFrontWidth: number; // threshold width, clamped 0.03..0.3
  displacementRevealAmount: number;     // modifier-space distance, clamped 0..4.5
}
```

It does not use `fractalTime`, `fractalFrequency`, `fractalDisplacement`, color intensity, or the
normal displacement branch's radial falloff. `fractalRadius` only normalizes the point used by the
field and stable ordering term; it does not spatially limit mode `68`.

The morph/reveal shader has a separate input contract:

```ts
interface PortableMorphRevealUniforms {
  center: [number, number, number]; // modifier-space pivot
  radius: number;                   // modifier-space distance
  softness: number;                 // distance in radial mode; numeric density width in fractal modes
  progress: number;
  time: number;
  maskMode: number;                 // MORPH_MASK_SHADER_MODES
  role: 0 | 1;                      // source = 0, target = 1
  invert: 0 | 1;
  shaderStyle: 0 | 1 | 2;           // clean, fire, plasma
  debugField: 0 | 1;
  experimentalDisplacementEnabled: 0 | 1;
  experimentalDisplacement: number; // modifier-space distance, target role only
}
```

Audio is a later stage of the single-scene modifier and receives these shader inputs:

```ts
interface PortableAudioShaderUniforms {
  audioEnabled: 0 | 1;
  audioMode: 0 | 1 | 2 | 3; // cymaticsRipple, displacementPulse, frequencyGate, splatMelt
  audioBand: 0 | 1 | 2 | 3; // bass, mid, treble, full
  audioCenter: [number, number, number]; // modifier-space pivot
  audioRadius: number;                   // modifier-space distance
  audioLevels: [number, number, number, number]; // bass, mid, treble, full; normalized 0..1
  audioSpectrum0: [number, number, number, number]; // bins 0..3
  audioSpectrum1: [number, number, number, number]; // bins 4..7
  audioSpectrum2: [number, number, number, number]; // bins 8..11
  audioSpectrum3: [number, number, number, number]; // bins 12..15
  audioTransient: number;                       // normalized 0..1 onset signal
  audioTime: number;                            // monotonically increasing runtime seconds
  audioDisplacement: number;             // modifier-space distance
  audioRippleFrequency: number;
  audioRippleSpeed: number;
  audioGateThreshold: number;
  audioGateSoftness: number;
  audioMeltDistance: number;             // modifier-space Y distance
  audioMeltThreshold: number;
  audioColorIntensity: number;
  audioDebugField: 0 | 1;
}
```

The GPU receives the 16 spectrum values as four `vec4` uniforms. Analyzer settings such as
`inputGain`, `attack`, `release`, `punch`, and `smoothing` are not shader uniforms; they shape the
four levels, transient, and spectrum before upload. The frame's `peak` value is not consumed by this
shader.

The non-radial morph branch reuses the numeric `softness` value as a dimensionless field-threshold
width even though the setting is named `softnessMeters`; do not apply a scene-unit conversion to
that use independently of the runtime value. The same value still has modifier-space distance
semantics in the radial mask and radius boundary.

The current Spark integration runs a Dyno `GsplatModifier` before the splat is consumed by Spark.
Equivalent locations in another renderer are a compute preprocessing pass, a vertex-like Gaussian
attribute shader, or a CPU update followed by a buffer upload. CPU updates are useful for validation,
but expensive for large scenes.

## Coordinate Pipeline

### Single-scene displacement

For each Gaussian with original center `c0` and effect pivot `o`:

```text
p_modifier = c0 - o
r_safe = max(radius, 0.0001)
p_normalized = p_modifier / r_safe
falloff = 1 - smoothstep(0.45 * r_safe, r_safe, length(p_modifier))
phase = progress * TAU + timeSeconds * 0.35
field = fieldFunction(mode, p_normalized, phase, frequency)
weighted = field * falloff
center = c0 + displacementDirection(p_modifier, phase, frequency) * displacement * weighted
```

The field samples normalized local coordinates, while displacement and radius remain in modifier
units.
This separation is important. Multiplying both the input point and frequency by scene scale changes
pattern density twice. If a port uses centimeters, convert `center`, `radius`, and `displacement`
together; leave dimensionless density, symmetry, width, and phase unchanged.

The displacement direction in `morphLabTessellationOffset` is intentionally not a field gradient:

```glsl
direction = normalize(
  vec3(
    sin(p_modifier.y * frequency + phase),
    cos(p_modifier.z * frequency * 1.3 - phase),
    sin(p_modifier.x * frequency * 1.1 + phase * 0.7)
  ) + normalize(p_modifier + vec3(0.0001)) * 0.7
);
offset = direction * displacement * weighted;
```

The trigonometric vector supplies moving directional variation. The radial term keeps motion coherent
around the pivot. The epsilon prevents an undefined normalization at the center.

### Fractal Reveal and scene morph

The morph path evaluates fields in centered object coordinates:

```text
p = restCenter - pivot
field = experimentalField(mode, restCenter, pivot, timeSeconds)
targetMask = stagedReveal(field, p, progress, softness)
targetMask *= radiusInfluence
sourceVisibility = 1 - targetMask
targetVisibility = targetMask
outputOpacity = inputOpacity * visibilityForRole
```

For a Fractal Reveal, only a target scene is presented over black (`sourceMode = "black"`). For a
scene morph, source and target Gaussian trees coexist and receive complementary visibility. The two
trees do not require corresponding Gaussian counts or point indices because the transition is a mask
crossfade, not point-to-point interpolation.

The authored progress stages are available as `readFractalRevealProgress`:

```text
opening  = smoothstep(0.00, 0.25, p) * 0.28
middle   = smoothstep(0.25, 0.72, p) * 0.42
late     = smoothstep(0.72, 1.00, p) * 0.30
coverage = clamp(opening + middle + late, 0, 1)
threshold = mix(0.98, -0.05, coverage)
fillStage = smoothstep(0.34, 0.94, p)
```

The GPU then samples three related structures:

1. A base field at the original point.
2. A detail field at a radially expanded and sinusoidally warped point, phased later in time.
3. A low-frequency FBM fill field that becomes influential through `fillStage`.

This staged composition matters more than the slider mapping alone. The base field creates the strong
0-25% opening; detail and fill prevent the scene from becoming visually complete too early. Finally,
the shader forces the mask toward complete visibility only over progress `0.96..1.0`.

### Displacement Reveal

Displacement Reveals use one scene. The following is a direct translation of the mode-`68` shader
branch; unlike the normal displacement branch, the field phase is the constant `0.35`:

```text
progress = clamp(fractalProgress, 0, 1)
p_modifier = restCenter - fractalCenter
safeRadius = max(fractalRadius, 0.0001)
p_normalized = p_modifier / safeRadius

field = fieldFunction(displacementRevealFieldMode, p_normalized, 0.35, fieldScale)
spatialOrder = 0.5 + 0.5 * sin(
  p_normalized.y * 4.1 + p_normalized.x * 2.3 - p_normalized.z * 3.2
)
threshold = clamp(0.08 + 0.84 * mix(field, spatialOrder, 0.28), 0.04, 0.96)
frontWidth = max(displacementRevealFrontWidth, 0.001)
coverage = smoothstep(threshold - frontWidth, threshold + frontWidth, progress)
coverage *= smoothstep(0.0, 0.02, progress)
if progress >= 0.999: coverage = 1

front = 1 - smoothstep(frontWidth, 2 * frontWidth, abs(progress - threshold))
settle = 1 - smoothstep(0.78, 1.0, progress)
offsetPhase = progress * 4.5
direction = normalize(
  vec3(
    sin(p_modifier.y * fieldScale + offsetPhase),
    cos(p_modifier.z * fieldScale * 1.3 - offsetPhase),
    sin(p_modifier.x * fieldScale * 1.1 + offsetPhase * 0.7)
  ) + normalize(p_modifier + vec3(0.0001)) * 0.7
)

opacity = originalOpacity * coverage
center = restCenter + direction * displacementRevealAmount * settle * front
```

The startup smoothstep makes coverage exactly zero at progress `0`; the explicit `>= 0.999` branch
forces full opacity slightly before the timeline endpoint. There is no corresponding startup override
for displacement: a Gaussian with an early threshold can be displaced while still hidden at progress
`0`. Displacement reaches zero at progress `1` through `settle`, although opacity may already have
completed. The shader derives both outputs from immutable input attributes, so paused frames do not
accumulate offsets. `DISPLACEMENT_REVEAL_SHADER_CONSTANTS`,
`readDisplacementRevealThreshold`, and `readDisplacementRevealEnvelope` in
`splatEffectMath.ts` are the CPU conformance references.

No radius falloff is applied in this branch. Splats outside `fractalRadius` still participate; the
radius changes their normalized field coordinates and therefore their thresholds.

### Audio stage ordering and portability

Audio runs after the selected base effect (including Displacement Reveal) and after primary and
secondary hand fields. It computes `audioP = outputCenter - audioCenter`, not
`restCenter - audioCenter`. Consequently, audio falloff, radial spectrum lookup, direction, and melt
texture sample the center produced by earlier stages. Preserve this order for visual conformance.

The normalized radius `audioDistance / max(audioRadius, 0.0001)` addresses the 16-bin spectrum with
linear interpolation from bin `0` at the center to bin `15` at and beyond the radius. Spatial falloff
is `1 - smoothstep(0.72 * audioRadius, audioRadius, audioDistance)`. The selected band is mixed with
the radial spectrum as `mix(selectedBand, radialSpectrum, 0.4)`, multiplied by
`1 + 0.75 * transient`, clamped, and shaped through `smoothstep(0.015, 0.62, ...)`.

Mode behavior is intentionally different:

- `0` Cymatics Ripple adds a two-sine radial offset.
- `1` Displacement Pulse blends radial and curl-noise directions, with transient amplification.
- `2` Frequency Gate multiplies the current opacity; it composes with reveal opacity rather than
  replacing it.
- `3` Splat Melt subtracts only modifier-space Y and uses bass plus transient as its trigger.

All modes may then mix palette color and debug color. A port without audio capture can still conform
by accepting precomputed normalized levels, transient, and 16 spectrum bins. To match Morph Lab's
analyzer, use 20-250 Hz bass, 250-2000 Hz mid, 2000-12000 Hz treble, and 20-12000 Hz full levels;
the spectrum uses 16 logarithmic bands from 40 Hz to `min(12000, sampleRate / 2)`.

## Naming Crosswalk

Morph, displacement, and reveal catalogs have independent selectors. Never move an integer from one
shader to the other because two product labels sound similar.

| Product/documentation name | Saved setting | GPU selector and implementation |
| --- | --- | --- |
| Fractal Reveal | `MorphEffectSettings.maskMode` with black source | `MORPH_MASK_SHADER_MODES`; `morphLabExperimentalField` in `morphMaskModifier.ts` |
| Morph Effect | same mask setting with source and target trees | same morph selector; role `0` gets `1 - targetMask`, role `1` gets `targetMask` |
| Displacement Effect | `SplatEffectSettings.mode` | `SPLAT_EFFECT_SHADER_MODES` `4..67`; `morphLabTessellationField` in `twistSplatModifier.ts` |
| Displacement Reveal | `mode = "displacementReveal"`, plus `displacementReveal.pattern` | outer mode `68`; pattern is translated by `readDisplacementRevealShaderMode` and passed to `morphLabTessellationField` |
| Geary Tiles Reveal | `mode = "fractalTruchetMaze"` | splat mode `7`; the normal displacement branch overrides the generic mode-7 field with adjustable `morphLabGearyTilesField` |
| Displacement Reveal: Girih Tiles | `pattern = "girihTiles"` | alias to `girihDecagon`, splat field mode `22`; this is not Geary/Truchet mode `7` |
| Ribbon Lattice | `mode = "flowingRibbonLattice"` | splat mode `18`; normal displacement uses adjustable `morphLabRibbonLatticeField` |
| Displacement Reveal: Ribbon Lattice | `pattern = "ribbonLattice"` | alias to mode `18`; reveal dispatch uses `morphLabTessellationField` with its built-in Ribbon defaults |

The complete integers live only in `effectRegistry.ts`. Product labels may change without changing
serialized ids; shader integers may not be renumbered without a preset migration.

## Scalar Field Semantics

Most functions named `Field` return an artistic density in `[0, 1]`. They are not signed-distance
functions even when they use distance-like primitives. Treating them as exact SDFs for ray marching,
normals, or Boolean operations will produce incorrect results.

The common construction is:

```text
coordinate transform -> repeated/folded domain -> distance-like feature -> smooth threshold -> mix
```

Examples:

- `abs(length(q - center) - radius)` measures distance to a circular stroke.
- `1 - smoothstep(width, width * k, distance)` converts distance to a soft line density.
- `fract(p * density) - 0.5` repeats a centered unit cell.
- `abs(fract(...)-0.5)` mirrors every cell and creates fold symmetry.
- `max(a, b)` unions bright structures; multiplication intersects or gates them.
- `clamp(..., 0, 1)` establishes the field contract before composition.

### Domain warping

Domain warping changes the sample coordinate before evaluating the visible primitive. The periodic
warp iteratively adds phase-shifted sine vectors to `q = p * frequency`. It looks fluid because the
next iteration samples the already warped coordinate. More iterations and larger amplitudes increase
curvature, but also create high spatial frequencies and unstable aliasing.

### Symmetry and folds

`morphLabKaleidoFold` converts a planar point to polar coordinates, wraps angle into one sector, and
mirrors around the sector center. `symmetry` is therefore a sector count, not simply a visual petal
count: later line equations may create several marks inside each sector.

`morphLabFoldHex` repeatedly wraps into a cell, mirrors, and reflects against a 60-degree plane. It
introduces hexagonal structure without constructing an explicit tile mesh. Ribbon Lattice blends the
kaleidoscopic fold with this hex fold, controlled by `foldStrength`.

### Tiling and stochastic orientation

Geary Tiles uses `floor(warped * density)` as a stable integer cell id and
`fract(warped * density)-0.5` as local cell coordinates. A deterministic sine hash flips the local X
axis in half of the cells. Two opposite quarter-circle distances form Truchet arcs. A Manhattan
distance contour adds the diamond structure. The cell hash also offsets the reveal phase so tiles do
not pulse in lockstep.

Do not replace the hash constants casually when matching an existing render. A different hash can be
visually valid but changes every tile orientation and phase.

### Palette and color phase

The runtime shader is canonical for `morphLabPalette`:

```text
palette(t) = 0.5 + 0.5 * cos(TAU * (t + [0.263, 0.416, 0.557]))
```

`COSINE_PALETTE_SHADER_CONSTANTS` and `cosinePalette` in `referenceMath.ts` mirror those exact
coefficients. The field, timeline progress, mode id, and optional family `colorPhase` become the
palette input. Color is then mixed with source color by `colorIntensity * weightedField`. A zero
intensity must preserve asset color exactly.

## Flagship Fields

### Ribbon Lattice

Runtime function: `morphLabRibbonLatticeField`. CPU reference: `sampleRibbonLatticeField`.

1. Project the 3D local point to XZ and multiply by `cellDensity`.
2. Add slow phase translation and radial twist.
3. Fold the angle into `symmetry` mirrored sectors.
4. Blend in a repeated hex fold according to `foldStrength`.
5. Evaluate a sinusoidal petal line, a diamond contour, fine scales, and a winding vine.
6. Soft-union the structures with `max` and clamp.

The output resembles repeating petals/diamonds because the same few line equations are mirrored into
every angular sector and repeatedly folded into local cells. It is not a mesh lattice.

### Geary Tiles Reveal

The product label maps to internal mode `fractalTruchetMaze`. Runtime function:
`morphLabGearyTilesField`. CPU reference: `sampleGearyTilesField`.

1. Radially twist the XZ point.
2. Split it into integer cell id and centered local coordinate.
3. Hash the cell id to mirror alternate tile orientation.
4. Measure two quarter-circle arcs and one diamond contour.
5. Gate each cell with a hash-offset sinusoidal reveal.
6. Add a small Y-axis wave so the field is not a flat planar decal.

“Geary” is a product/catalog name. The construction is Truchet-like tiled arc math; preserve the
internal id unless a migration updates saved settings, shader ids, demos, labels, and tests together.

## Parameter Contract

Runtime bounds and defaults are exported by `FRACTAL_PARAMETER_CONTRACTS`; the table below explains
their perceptual meaning.

| Parameter | Runtime range | Default | Mathematical effect | Perceptual effect / failure mode |
| --- | ---: | ---: | --- | --- |
| Geary cell density | `0.8..8` | `3.4` | Multiplies XZ before `floor/fract` | More/smaller cells; high values alias on sparse splats |
| Ribbon cell density | `0.8..8` | `2.7` | Multiplies XZ before twist/folds | Denser repeated ribbons; too high becomes noisy |
| Ribbon symmetry | integer `3..12` | `6` | Angular sector count | More radial repetition; high count compresses lines |
| Ribbon width | `0.015..0.2` | `0.08` | Smoothstep distance threshold | Thin lace to broad bands; near zero can disappear |
| Fold strength | `0..1.5` | `0.72` | Angular stretch and hex-fold blend | Geometric faceting; values above 1 exaggerate distortion |
| Twist | `-1.5..1.5` | Geary `0.35`, Ribbon `0.42` | Angle grows with distance | Opposite spiral handedness; extremes shear local cells |
| Geary line width | `0.015..0.2` | `0.08` | Arc/diamond smooth threshold | Fine to bold tile marks |
| Reveal sharpness | `0.05..1` | `0.68` | Width of per-cell phase gate | Low values stagger sparsely; 1 keeps most cells active |
| Color phase | `-2..2` | Geary `0.18`, Ribbon `0.32` | Offset into cosine palette | Rotates hue without changing geometry |

The UI and `clampSplatEffectSettings` use these bounds. If a port exposes wider experimental ranges,
keep the interoperable preset format within this contract or version the preset schema.

## Safe Variation Recipes

### Related ribbon family

1. Keep `ribbonWidth >= 0.03` while exploring symmetry and density.
2. Change symmetry by whole integers.
3. Increase fold strength before increasing density; this adds structure with less aliasing.
4. Animate twist slowly, roughly less than one unit per second.
5. Add one bounded line primitive at a time and clamp the union.

### Related tile reveal

1. Preserve stable integer cell ids; animate local coordinates or phase, not the hash seed.
2. Replace arc distance with another bounded distance-like primitive.
3. Use the existing cell hash for orientation and a second decorrelated hash only if needed.
4. Keep the Y contribution below roughly `0.2` so it enriches rather than erases the planar pattern.
5. Test at low splat density before raising cell density.

### New deep field

1. Write a pure function `(p, phase, frequency) -> [0,1]`.
2. Use fixed loop bounds; WebGL shader compilers need statically bounded work.
3. Add the id and integer to `effectRegistry.ts` without renumbering existing modes.
4. Dispatch it in the correct shader family function.
5. Add it to the catalog only after direct shader QA.
6. Verify finite output at the pivot and at large coordinates.

## Integration Hazards

- **Accumulation:** always offset `restCenter`, never the previous frame's output center.
- **Coordinate mismatch:** scene transforms must be applied consistently to points and effect pivot.
- **Zero normalization:** add an epsilon before normalizing a zero-length vector.
- **Opacity semantics:** some renderers use logit opacity or premultiplied alpha. Convert before applying
  Morph Lab's multiplicative visibility.
- **Sorting:** opacity zero does not necessarily remove a Gaussian from sort/binning work. The current
  effects are visual culls, not guaranteed performance culls.
- **Bounds/culling:** large displacement can leave stale scene bounds. Expand or recompute bounds if
  the target renderer culls by a static AABB.
- **Precision:** mediump fragment precision is insufficient for large world coordinates plus `fract`.
  Evaluate in centered local space and prefer highp where available.
- **Aliasing:** field widths smaller than projected Gaussian spacing flicker. Reduce density, widen
  strokes, or use derivative-aware filtering if the renderer exposes derivatives.
- **Mode ids:** serialized values and shader branches depend on stable integers. Append; do not reorder.
  Splat field ids `40..42` are intentionally unused and must not be compacted.
- **Resource ownership:** scene morphs temporarily require two Gaussian trees. Dispose the old tree only
  after completion promotes the target.
- **Compatibility:** Morph Lab targets WebGL-compatible Dyno shader code. Avoid unbounded loops,
  recursion, dynamic arrays, and WebGPU-only features in the shared implementation.

## Conformance Procedure

1. Use normalized sample points from `src/fractal/referenceMath.ts` and compare CPU/GPU field outputs.
2. Check progress exactly at `0`, `0.1`, `0.25`, `0.5`, `0.75`, and `1`.
3. Confirm opacity is zero at reveal start and original opacity at completion.
4. Confirm displacement is zero at completion and does not accumulate over paused frames.
5. Set color intensity to zero and compare source RGB bit-for-bit where the pipeline allows it.
6. Test a pivot sample, a sample inside falloff, and a sample outside radius.
7. Test sparse and dense assets; visual frequency depends on Gaussian sampling density.
8. Profile one and two simultaneous scene trees separately.

## LLM Modification Checklist

Give an LLM the registry, reference math, relevant shader function, settings type/default/clamp, and
one focused test. Ask it to state:

- the coordinate domain and units;
- whether the function returns density, distance-like value, mask, offset, or color;
- bounded output and endpoint behavior;
- fixed loop count and expected extra samples per Gaussian;
- parameter defaults, bounds, and perceptual consequences;
- exact registry/catalog changes without renumbering existing modes;
- how source color, opacity, and rest position are preserved;
- desktop/mobile controls affected;
- the conformance samples it will test.

Reject changes that introduce a second source of mode ids, describe a density field as an exact SDF,
accumulate output positions, rely on WebGPU for baseline behavior, or add a catalog entry without a
shader dispatch and test.
