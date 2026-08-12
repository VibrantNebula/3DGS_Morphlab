import type { AudioCaptureSource } from "./audioReactiveTypes";

export function readAudioCaptureError(error: unknown, source: AudioCaptureSource): string {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError") {
      return source === "system"
        ? "Audio sharing was cancelled or blocked. Try again and choose a source with Share audio enabled."
        : "Microphone permission was denied. Allow microphone access and try again.";
    }
    if (error.name === "NotFoundError") {
      return source === "system"
        ? "No shareable audio source was available. Try a browser tab or window that is currently playing audio."
        : "No usable microphone was found.";
    }
    if (error.name === "NotReadableError" && source === "system") {
      return "The selected audio source could not be captured. Try sharing a browser tab with Share audio enabled.";
    }
  }
  return error instanceof Error ? error.message : "Audio capture failed.";
}
