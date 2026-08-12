import type { AudioCaptureSource, AudioSignalStatus } from "./audioReactiveTypes";

export const SYSTEM_AUDIO_CAPTURE_GUIDANCE =
  "In the share picker, choose the tab or window playing audio and enable its Share audio option. Browser-tab audio is the most widely supported source; whole-device audio depends on browser and operating-system support.";

export function readAudioSignalLabel(status: AudioSignalStatus): string {
  if (status === "receiving") return "Signal detected";
  if (status === "silent") return "No audio signal";
  if (status === "waiting") return "Listening for audio";
  return "Not connected";
}

export function readAudioSignalWarning(
  source: AudioCaptureSource,
  status: AudioSignalStatus,
): string | null {
  if (source !== "system" || status !== "silent") return null;
  return SYSTEM_AUDIO_CAPTURE_GUIDANCE;
}
