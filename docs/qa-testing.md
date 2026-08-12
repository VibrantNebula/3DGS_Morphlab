# QA Testing

Morph Lab has a repeatable camera/timeline QA path for release checks. It combines fast Vitest
coverage with an opt-in browser bridge for exercising the live Three.js camera controller.

## Standard Local Checks

Run these before browser QA:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

For the camera authoring system, the focused test set is:

```bash
npm run qa:camera
```

That test set verifies:

- keyframes insert at the selected playhead time
- an occupied playhead updates the existing keyframe instead of creating a duplicate
- playback interpolation covers position, yaw, pitch, roll, and FOV
- camera path JSON schema migration and parsing remain valid
- third-person scene-editor transform math clamps and wraps values safely
- every supported aspect ratio and resolution pair resolves to even export dimensions

## Browser QA Bridge

Start the app normally, then open it with `?qa=1`:

```bash
npm run dev
```

Open the printed Vite URL with `?qa=1`, for example:

```text
http://127.0.0.1:5173/?qa=1
```

When this flag is present, the app exposes `window.__MORPH_LAB_QA__`. The bridge is intentionally
opt-in and is not attached during ordinary browsing.

Useful calls:

```js
await window.__MORPH_LAB_QA__.camera.runTimelineAuthoringQa(2026)
window.__MORPH_LAB_QA__.camera.readState()
window.__MORPH_LAB_QA__.readAspectRatioMatrix()
window.__MORPH_LAB_QA__.camera.setCinematicMode(true)
window.__MORPH_LAB_QA__.camera.setEditorViewMode("overview")
```

`runTimelineAuthoringQa` drives the live camera controller. It generates deterministic keyframes,
applies each pose to the scene camera, captures it, inserts it at the requested playhead, updates one
existing keyframe, samples playback through the real camera application path, and returns a structured
pass/fail report.

## Aspect-Ratio Contract

Supported output aspects are:

- `16:9`
- `9:16`
- `1:1`
- `4:5`
- `5:4`
- `4:3`

Supported resolutions are `4k`, `1080p`, `720p`, and `480p`. The long edge follows the selected
resolution, the short edge is derived from the aspect ratio, and both dimensions are rounded to even
pixels for video encoder compatibility.

Video export recording is still a manual QA item. The automated checks verify the export dimensions
and camera aspect metadata that the recording path consumes.
