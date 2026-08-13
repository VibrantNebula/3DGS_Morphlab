import { describe, expect, it } from "vitest";
import type { CinematicEffectClip, CinematicEffectKeyframe } from "../src/camera/cameraPathTypes";
import {
  interpolateEffectSnapshot,
  readCinematicEffectFrame,
} from "../src/camera/cinematicEffectTimeline";
import { cloneDefaultMorphEffectSettings } from "../src/morphEffects/morphEffectMath";

function keyframe(id: string, timeSeconds: number, progress: number): CinematicEffectKeyframe {
  return {
    id,
    snapshot: {
      morph: { ...cloneDefaultMorphEffectSettings(), enabled: true, progress },
      sceneAId: "scene-a",
      sceneBId: "scene-b",
      splat: null,
    },
    timeSeconds,
  };
}

describe("cinematicEffectTimeline", () => {
  it("interpolates numeric parameters and holds discrete values between keyframes", () => {
    const left = keyframe("left", 2, 0);
    const right = {
      ...keyframe("right", 6, 1),
      snapshot: { ...keyframe("right", 6, 1).snapshot, sceneBId: "scene-c" },
    };

    const halfway = interpolateEffectSnapshot([left, right], 4);

    expect(halfway.morph?.progress).toBeCloseTo(0.5);
    expect(halfway.sceneBId).toBe("scene-b");
    expect(interpolateEffectSnapshot([left, right], 6).sceneBId).toBe("scene-c");
  });

  it("selects the later clip when two clips meet at the same frame", () => {
    const first: CinematicEffectClip = {
      endTimeSeconds: 3,
      id: "first",
      keyframes: [keyframe("first-key", 0, 0)],
      kind: "fractalReveal",
      startTimeSeconds: 0,
    };
    const second: CinematicEffectClip = {
      endTimeSeconds: 6,
      id: "second",
      keyframes: [keyframe("second-key", 3, 0.4)],
      kind: "sceneMorph",
      startTimeSeconds: 3,
    };

    expect(readCinematicEffectFrame([first, second], 3)?.clipId).toBe("second");
  });
});
