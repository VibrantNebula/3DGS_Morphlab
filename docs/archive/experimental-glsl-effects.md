# Experimental GLSL Effects Archive

Removed from the live app in `v0.5.79` to keep experimental render paths out of the shared splat modifier.

Recover the older experimental code from `v0.5.78-effect-radius-scale`:

```sh
git show v0.5.78-effect-radius-scale:src/ui/desktop/ExperimentalGlslPanel.tsx
git show v0.5.78-effect-radius-scale:src/rendering/MatrixRainGlyphField.tsx
git show v0.5.78-effect-radius-scale:src/splatEffects/twistSplatModifier.ts
```

If revived, keep the experiment behind an isolated renderer/effect boundary instead of adding bespoke state or uniforms to core scene loading.
