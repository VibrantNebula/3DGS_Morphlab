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

Required frame uniforms are:

```ts
interface PortableEffectUniforms {
  center: [number, number, number]; // world/object units, matching restCenter
  radius: number;                   // same units as center
  timeSeconds: number;
  progress: number;                 // clamped 0..1
  frequency: number;
  displacement: number;             // world/object units
  colorIntensity: number;           // 0 preserves source color
}
```

The current Spark integration runs a Dyno `GsplatModifier` before the splat is consumed by Spark.
Equivalent locations in another renderer are a compute preprocessing pass, a vertex-like Gaussian
attribute shader, or a CPU update followed by a buffer upload. CPU updates are useful for validation,
but expensive for large scenes.

## Coordinate Pipeline

### Single-scene displacement

For each Gaussian with original center `c0` and effect pivot `o`:

```text
p_world = c0 - o
r_safe = max(radius, 0.0001)
p = p_world / r_safe
falloff = 1 - smoothstep(0.45 * r_safe, r_safe, length(p_world))
phase = progress * TAU + timeSeconds * 0.35
field = fieldFunction(mode, p, phase, frequency)
weighted = field * falloff
center = c0 + displacementDirection(p_world, phase, frequency) * displacement * weighted
```

The field samples normalized local coordinates, while displacement and radius remain in scene units.
This separation is important. Multiplying both the input point and frequency by scene scale changes
pattern density twice. If a port uses centimeters, convert `center`, `radius`, and `displacement`
together; leave dimensionless density, symmetry, width, and phase unchanged.

The displacement direction in `morphLabTessellationOffset` is intentionally not a field gradient:

```glsl
direction = normalize(
  vec3(
    sin(p_world.y * frequency + phase),
    cos(p_world.z * frequency * 1.3 - phase),
    sin(p_world.x * frequency * 1.1 + phase * 0.7)
  ) + normalize(p_world + vec3(0.0001)) * 0.7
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

Displacement Reveals use one scene. A stable scalar threshold assigns each Gaussian a reveal time:

```text
field = fieldFunction(pattern, normalizedPoint, progress * 4.5, fieldScale)
spatialOrder = 0.5 + 0.5 * sin(dot(normalizedPoint, vec3(1.7, 2.3, 1.1)))
threshold = clamp(0.08 + 0.84 * mix(field, spatialOrder, 0.28), 0.04, 0.96)
coverage = smoothstep(threshold - frontWidth, threshold + frontWidth, progress)
front = 1 - smoothstep(frontWidth, 2 * frontWidth, abs(progress - threshold))
settle = 1 - smoothstep(0.78, 1.0, progress)
opacity = originalOpacity * coverage
center = restCenter + displacementOffset(restCenter, front * settle)
```

At exactly zero, force coverage to zero. At completion, force coverage to one and displacement to
zero. This endpoint handling avoids isolated visible points at startup and residual deformation at
completion. `readDisplacementRevealEnvelope` in `splatEffectMath.ts` is the CPU reference for the
coverage/front envelope.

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

`morphLabPalette` is a three-channel cosine palette. Each channel has the same amplitude/frequency
and a phase offset near one third of a cycle. The field, timeline progress, mode id, and optional
family `colorPhase` become the palette input. Color is then mixed with source color by
`colorIntensity * weightedField`. A zero intensity must preserve asset color exactly.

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
