import { describe, expect, it } from "vitest";
import { createSystemAudioCaptureOptions } from "../src/audio/AudioAnalysisEngine";
import { readAudioCaptureError } from "../src/audio/audioCaptureErrors";
import { readAudioSignalWarning } from "../src/audio/audioCaptureUi";

describe("system audio capture", () => {
  it("requests shared-source audio without muting local playback", () => {
    const options = createSystemAudioCaptureOptions();

    expect(options).toMatchObject({
      systemAudio: "include",
      video: true,
    });
    expect(options.audio).toMatchObject({ suppressLocalAudioPlayback: false });
  });

  it("reports missing system and microphone sources accurately", () => {
    const error = new DOMException("Requested device not found", "NotFoundError");

    expect(readAudioCaptureError(error, "system")).toContain("shareable audio source");
    expect(readAudioCaptureError(error, "microphone")).toContain("microphone");
  });

  it("only shows share-picker guidance for a silent system stream", () => {
    expect(readAudioSignalWarning("system", "silent")).toContain("Share audio");
    expect(readAudioSignalWarning("system", "receiving")).toBeNull();
    expect(readAudioSignalWarning("microphone", "silent")).toBeNull();
  });
});
