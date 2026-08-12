# Fractal Effects And Reveals

This document describes the implemented Morph Lab effect architecture. It is written for human contributors and LLM agents modifying the code. It is not a general fractal reference.

For a renderer-neutral implementation contract, executable CPU references, and a step-by-step porting
procedure, continue with [Porting Fractal Effects to a 3DGS Renderer](./porting-fractal-effects-to-3dgs.md).
Canonical shader integers live in `src/fractal/effectRegistry.ts`; do not infer them from catalog order.
Runtime parameter bounds and flagship field references live in `src/fractal/referenceMath.ts`.

## Product Taxonomy

- **Displacement Effects** live in `src/splatEffects`. They move and recolor existing splats in one loaded scene. The active catalog id is `SplatEffectSettings.mode`.
- **Fractal Reveals** are intentional zero-to-one reveals from black into a target scene. They reuse `MorphEffectSettings.sourceMode = "black"` and `progress` in `src/morphEffects`; they are a named creation workflow, not a duplicate renderer.
- **Morph Effects** remain scene-to-scene or volumetric/spatial transformations. They use the same morph shader infrastructure, but the product UI should describe them separately from Fractal Reveals.
- **Displacement Reveals** are a separate single-scene reveal ecosystem in `src/splatEffects`. A stable per-splat field threshold controls opacity while a narrow traveling front displaces geometry; the displacement envelope settles to zero as progress reaches one.
- XR UI still exists in code, but v1 product docs and visible entry points target desktop and mobile web.

Do not use the name "Magic Reveal" in UI or docs.

## Coordinate Pipeline

### Splat Displacement

The active path is `src/splatEffects/twistSplatModifier.ts`.

1. Spark passes each `gsplat` to a Dyno modifier.
2. The modifier copies the splat to `outputs.gsplat`.
3. For tessellation modes (`mode >= 5 && mode <= 67`), the shader computes:
   - `p = gsplat.center - fractalCenter`
   - `safeRadius = max(fractalRadius, 0.0001)`
   - `radialFalloff = 1.0 - smoothstep(safeRadius * 0.45, safeRadius, length(p))`
   - `phase = fractalProgress * TAU + fractalTime * 0.35`
   - `field = morphLabTessellationField(mode, p / safeRadius, phase, fractalFrequency)`
4. The field is multiplied by radial falloff and converted to an offset by `morphLabTessellationOffset`.
5. Color is mixed toward `morphLabPalette(...)` by `fractalColorIntensity * weightedField`.

Implication: most effect math operates in normalized local coordinates (`p / safeRadius`). `radiusMeters` controls the world-space region; `frequency` controls repeated structure inside that region.

### Fractal Reveals

The active path is `src/morphEffects/morphMaskModifier.ts`.

1. Morph mode temporarily mounts source and target splat trees. With `sourceMode = "black"`, only the target scene is visible over a black background.
2. `progress` is the reveal value from `0` to `1`.
3. For the radial mask, `morphLabSphereMask` grows a reveal radius from `-softness` to `radius`.
4. For non-radial masks, `morphLabExperimentalField(maskMode, center, pivot, time)` produces a scalar field and `progress` becomes a threshold through that field.
5. `morphLabFractalRevealMask` preserves the strong opening, then stages in a secondary detail pass after roughly 25% progress:
   - `morphLabRevealCoverage(progress)` keeps the first quarter close to the original reveal behavior, then slows the later threshold progression instead of exhausting the field too early.
   - `morphLabRevealPatternThreshold(progress)` maps that authored coverage curve into the field threshold used by the base mask.
   - A detail field starts from `pivot + p * (1.0 + detailStage * 0.86)`, then adds a radial XZ sine warp and a later time phase.
   - A filament term compares detail and base fields, adding evolving secondary strands in the middle and late timeline.
   - The base and detail masks are combined with `max(...)` and mixed by `detailStage`, so 0-25% remains close to the original opening while 25-100% keeps developing.
6. The shader applies:
   - `startBlend = smoothstep(0.0, 0.04, progress)` so progress near zero starts hidden.
   - `completionBlend` uses `smoothstep(0.96, 1.0, progress)` for Fractal Reveals so the target is not forced fully visible until the end; regular morphs keep the existing `0.9-1.0` completion range.
   - per-splat alpha is multiplied by source/target role visibility.

Implication: Fractal Reveals should manipulate `maskMode`, `progress`, `durationSeconds`, `radiusMeters`, `softnessMeters`, `center`, `reverseFractalDirection`, and optional shader edge style. Do not create a second black-fade renderer unless the morph architecture changes.

### Displacement Reveals

`SplatEffectSettings.mode = "displacementReveal"` selects the dedicated shader branch. The public family selector includes every compatible tessellation/deep-fractal field from the displacement catalog. The four leading aliases map Girih Tiles to the Girih decagon field, Radial Bloom to the radial bloom field, Domain Warp to periodic domain warping, and Ribbon Lattice to the ribbon lattice field. Spatial-only modes such as Twist and the 2D/3D kaleidoscopes are excluded because they do not return the scalar field required for a reveal threshold. These mappings reuse proven field math without exposing the reveal mode through the regular Displacement Effects deck.

For each splat, the field is sampled at constant phase `0.35` in radius-normalized coordinates. A stable ordering term, `0.5 + 0.5 * sin(p.y * 4.1 + p.x * 2.3 - p.z * 3.2)`, contributes 28% of the threshold. Coverage is `smoothstep(threshold - frontWidth, threshold + frontWidth, progress) * smoothstep(0, 0.02, progress)`, then forced to one at `progress >= 0.999`. A band around `abs(progress - threshold)` drives displacement from the unnormalized centered point, with offset phase `progress * 4.5`; `1 - smoothstep(0.78, 1.0, progress)` settles that displacement to zero at progress one. There is no radius falloff, and an early-threshold splat may be displaced while hidden at progress zero.

Safe controls are `displacementMeters` (0-4.5, default 0.85), `fieldScale` (0.5-8, default 2.4), and `frontWidth` (0.03-0.3, default 0.12). Very narrow fronts can look sparse on low-resolution assets; very high displacement can pull isolated splats away from recognizable surfaces. Family changes restart at zero by design.

### Fractal + Displacement Reveal

This optional combined mode stays in the morph modifier so the fractal opacity mask and geometry displacement share one field, timeline, and target mesh. A field sampled at the current progress creates the displacement band from the opening frame, while `1 - smoothstep(0.78, 1.0, progress)` settles geometry before completion. Source splats are never displaced. The isolated configuration, public label, defaults, and enable flag live in `src/experimental/fractalDisplacementReveal.ts`; setting its `enabled` flag to false removes the demo and detailed controls without changing the stable reveal systems.

`experimentalFractalDisplacementMeters` is clamped to 0-3m with a default of 0.72m. High values can separate the reveal edge into sparse fragments, especially on low-resolution assets. Adjust the Fractal Reveal pattern and softness first, then increase displacement.

## Field Concepts Used In Code

### Signed-Distance Style Strokes

Several fields are line or shell masks made from approximate distance-to-shape values and `smoothstep`.

- `morphLabCircleStroke(q, center, radius, width)` produces circular outlines.
- `morphLabBoxStroke(q, halfSize, width)` produces box outlines.
- `morphLabRegularPolygonStroke(q, sides, radius, width, rotation)` produces polygon outlines.
- Ribbon and tile effects use distances such as `abs(abs(q.x) + abs(q.y) - 0.42)` for diamond strokes.

Width values must stay positive and small. Too-small widths alias; too-large widths fill the whole cell and remove structure.

### Symmetry And Folding

Folding maps many input coordinates into a repeated fundamental region.

- `morphLabFoldSquare` repeatedly applies `fract`, `abs`, swaps axes, and offsets to create square kaleidoscopic repetition.
- `morphLabFoldHex` folds against hexagonal mirror planes.
- `morphLabKaleidoFold(p, symmetry, strength)` folds polar angle into a sector. `symmetry` is the sector count; `strength` scales the folded radius before mixing with hex folds.

High symmetry increases visual density without increasing mesh count, but extreme symmetry can produce noisy banding because many splats receive similar field values.

### Domain Warp

Domain warp effects perturb coordinates before evaluating a field.

- `morphLabDomainWarpField` iteratively adds sine offsets to `q`.
- Ribbon and Geary tile families call `morphLabTwist2`, rotating `p.xz` by a radius-dependent angle.
- Noise fields use `morphLabValueNoise` and `morphLabFbm2` for low-cost scalar variation.

Warp strength should be bounded. Large twist or warp values quickly turn structured tiling into high-frequency shimmer.

### Tiling And Reveal

- `morphLabTruchetField` floors `p.xz * frequency` into cells, uses a hash to flip cell orientation, and draws two possible quarter-circle arcs.
- `morphLabGearyTilesField` is the v1 "Geary Tiles Reveal" family mapped to catalog mode `fractalTruchetMaze`. It uses density, Truchet arcs, a diamond stroke, and a per-cell sinusoidal reveal gate based on `phase + hash(cell)`.
- `morphLabRibbonLatticeField` is the v1 Ribbon Lattice family mapped to catalog mode `flowingRibbonLattice`. It uses twist, kaleidoscope folding, hex folding, a petal/diamond ribbon distance, and secondary scale/vine strokes.

### Palette And Color Phase

`morphLabPalette(t)` returns the runtime-canonical cosine palette `0.5 + 0.5 * cos(TAU * (t + vec3(0.263, 0.416, 0.557)))`. `cosinePalette` in `src/fractal/referenceMath.ts` uses the same coefficients. Displacement effects mix toward this palette with `fractalColorIntensity * weightedField`.

The v1 families add `colorPhase` to the palette input only for their active mode. This shifts hue timing; it does not alter geometry. Keep `colorPhase` low for coherent families and avoid using it as a replacement for field variation.

## Exposed Parameters

Shared displacement settings from `fractalBreathing`:

| Parameter | Math Effect | Perceptual Effect | Safe Range |
| --- | --- | --- | --- |
| `centerX/Y/Z` | subtracts from splat center before field evaluation | moves the effect volume | `-10..10` |
| `radiusMeters` | normalizes `p / radius`, radial falloff boundary | effect size in scene space | scene min/max from `effectScale` |
| `displacementMeters` | scalar applied to field offset | movement intensity | `0..4.5` |
| `frequency` | repeated cell/field density | more/fewer motifs | `-1..16`, prefer positive for tiling |
| `colorIntensity` | palette mix amount | colorization strength | `0..1` |
| `debugField` | mixes debug tint by radial falloff | shows affected region | boolean |

Ribbon Lattice (`flowingRibbonLattice`) settings:

| Parameter | Default | Clamp | Effect |
| --- | ---: | ---: | --- |
| `symmetry` | `6` | `3..12` integer | petal/sector count in kaleidoscope fold |
| `cellDensity` | `2.7` | `0.8..8` | motif repetition inside effect volume |
| `ribbonWidth` | `0.08` | `0.015..0.2` | line thickness for ribbon/diamond strokes |
| `foldStrength` | `0.72` | `0..1.5` | how strongly the folded polar sector is emphasized |
| `twist` | `0.42` | `-1.5..1.5` | radial rotation before folding |
| `colorPhase` | `0.32` | `-2..2` | hue offset only |

Geary Tiles Reveal family (`fractalTruchetMaze`) settings:

| Parameter | Default | Clamp | Effect |
| --- | ---: | ---: | --- |
| `cellDensity` | `3.4` | `0.8..8` | tile count |
| `lineWidth` | `0.08` | `0.015..0.2` | Truchet and diamond stroke width |
| `revealSharpness` | `0.68` | `0.05..1` | per-cell gate contrast |
| `twist` | `0.35` | `-1.5..1.5` | psychedelic tile warp |
| `colorPhase` | `0.18` | `-2..2` | hue offset only |

## Known Failure Modes

- Excessive `frequency`, `cellDensity`, or `symmetry` creates high-frequency field changes that shimmer during camera movement.
- Very small widths produce aliasing; very large widths collapse fine structure into broad blobs.
- Large `displacementMeters` can tear scene readability because splats move far from their original density distribution.
- Large `radiusMeters` on dense scenes affects many splats and can increase update cost.
- Negative shared `frequency` is clamped as valid legacy behavior but should not be used for new tiled families unless the field is explicitly designed for sign changes.
- Morphing loads two scenes except black-source reveals. Fractal Reveals are cheaper than scene-to-scene morphs but still use morph modifier work on the target.
- The staged Fractal Reveals detail pass adds extra field evaluations only when `maskMode > 0.5`. Keep future reveal improvements in the same shader path and avoid CPU-side staging.
- WebGPU is not required. Keep effects compatible with the current WebGL/Spark/Dyno path.

## Variation Recipes

Use these before adding a new catalog id.

- **Ribbon petal variant:** keep mode `flowingRibbonLattice`; vary `symmetry`, `foldStrength`, and `ribbonWidth`. Avoid changing the shared offset function.
- **Dense lattice variant:** increase `cellDensity` modestly and lower `ribbonWidth` slightly. Verify on mobile because shimmer increases.
- **Soft ribbon veil:** lower `displacementMeters`, raise `colorIntensity`, use lower `foldStrength`.
- **Psychedelic tile reveal:** keep mode `fractalTruchetMaze`; vary `cellDensity`, `lineWidth`, `revealSharpness`, and `twist`.
- **Color-only variant:** adjust `colorPhase` and `colorIntensity`; do not fork the shader.
- **New Fractal Reveal pattern:** add or reuse a `MorphMaskMode` branch in `morphLabExperimentalField`; expose it under Fractal Reveals; keep `sourceMode = "black"` for the product workflow.

## Naming And Catalog Conventions

- Internal splat mode ids are camelCase strings in `SplatEffectMode`.
- User-facing labels can be clearer than internal ids. Example: `fractalTruchetMaze` is labeled as "Geary Tiles Reveal / Truchet Maze" for the v1 family.
- Preserve old ids when changing labels so saved settings and demo decks do not break.
- Put coherent variants under an existing family settings object before adding unrelated one-off modes.
- Keep "Fractal Reveals" for zero-to-one from-black creation workflows and "Morph Effects" for volumetric/spatial transformations.

## LLM Modification Checklist

1. Read `src/splatEffects/splatEffectTypes.ts`, `splatEffectDefaults.ts`, `splatEffectMath.ts`, `useSplatEffects.ts`, and `twistSplatModifier.ts`.
2. Identify whether the change is a displacement effect, a Fractal Reveal, or a Morph Effect. Do not mix product categories.
3. Reuse existing field helpers when possible: strokes, folds, Truchet cells, domain warp, palette.
4. Add typed settings only when a parameter maps directly to meaningful math.
5. Add defaults and clamps before UI.
6. Keep UI controls small and touch-compatible; avoid adding XR UI for v1.
7. Avoid per-frame React state, new scene reload dependencies, or CPU-side splat loops.
8. Run `npm run typecheck`, focused tests, full tests, and `npm run build`.
9. For browser QA, use visible UI and supported keyboard/touch controls. There is no public URL/debug command bridge.
