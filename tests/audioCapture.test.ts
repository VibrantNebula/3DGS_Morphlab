import { describe, expect, it } from "vitest";
import { createSystemAudioCaptureOptions } from "../src/audio/AudioAnalysisEngine";
import { readAudioSignalWarning } from "../src/audio/audioCaptureUi";

describe("system audio capture", () => {
  it("requests shared-source audio without muting local playback", () => {
    const options = createSystemAudioCaptureOptions();

    expect(options).toMatchObject({
      preferCurrentTab: false,
      surfaceSwitching: "include",
      systemAudio: "include",
      video: { displaySurface: "browser" },
      windowAudio: "system",
    });
    expect(options.audio).toMatchObject({ suppressLocalAudioPlayback: false });
  });

  it("only shows share-picker guidance for a silent system stream", () => {
    expect(readAudioSignalWarning("system", "silent")).toContain("Share audio");
    expect(readAudioSignalWarning("system", "receiving")).toBeNull();
    expect(readAudioSignalWarning("microphone", "silent")).toBeNull();
  });
});
