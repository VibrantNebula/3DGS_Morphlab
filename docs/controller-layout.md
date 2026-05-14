# Quest 3 Controller Layout

![Morph Lab Quest 3 controller layout](./assets/quest-controller-layout.svg)

## Current XR Controls

| Control | Action |
| --- | --- |
| Left thumbstick up/down | Move forward/back |
| Left thumbstick left/right | Strafe left/right |
| Left trigger | Move up |
| Left grip | Move down |
| Left `Y` | Toggle XR menu |
| Controller ray + trigger | Activate XR menu buttons/scene rows |
| Right thumbstick left/right | 15 degree snap turn |
| Right thumbstick up/down | Continuous world/player scale |
| Right `A` | Load previous reality |
| Right `B` | Load next reality |

## Not Assigned Yet

- Left `X`
- Left thumbstick click
- Right thumbstick click
- Meta/system buttons
- Grip-based grabbing/manipulation

## Notes

- The XR pawn/player rig is `XROrigin`.
- `Reset viewpoint / HMD` resets the `XROrigin` to the current scene's saved anchor.
- The headset menu is intentionally compact: use right `A`/`B` or the menu's
  Previous/Next buttons for scene switching, and use the desktop HUD for deeper
  diagnostics/calibration controls.
- The diagram should be updated whenever `src/rendering/XRLocomotionRig.tsx` changes.
