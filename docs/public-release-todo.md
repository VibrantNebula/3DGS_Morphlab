# Public Release TODO

- Review Scene to Scene Morph demo prewarm: current flow briefly advances morph progress under fade to hide Spark mount/loading flash. Keep if it remains visually clean; replace with a proper preload/ready signal before public release.
- Keep v1 public UI focused on desktop and mobile web. XR code may remain, but visible Launch XR entry points and public setup copy should stay hidden until the experimental XR release.
- Use [Fractal Effects and Reveals](./fractal-effects.md) when modifying displacement effects, Fractal Reveals, or Morph Effects.
- Maintain [Release Readiness](./release-readiness.md) with the current `npm run typecheck`, `npm test`, `npm run build`, and live desktop/mobile browser QA baseline.
