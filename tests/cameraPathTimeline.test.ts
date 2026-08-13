import { describe, expect, it } from "vitest";
import {
  formatFrameTimeLabel,
  frameToTimeSeconds,
  readTimelineFrameCount,
  timeSecondsToFrame,
} from "../src/camera/cameraPathTimeline";

describe("camera path timeline frame helpers", () => {
  it("locks seconds to hard frames at the active FPS", () => {
    expect(timeSecondsToFrame(1, 30)).toBe(30);
    expect(timeSecondsToFrame(1 / 24, 24)).toBe(1);
    expect(frameToTimeSeconds(30, 30)).toBe(1);
    expect(readTimelineFrameCount(6, 30)).toBe(180);
  });

  it("formats frame and human time together", () => {
    expect(formatFrameTimeLabel(1, 30)).toBe("30f/1s");
    expect(formatFrameTimeLabel(0.5, 30)).toBe("15f/0.5s");
    expect(formatFrameTimeLabel(2.25, 24)).toBe("54f/2.25s");
  });
});
