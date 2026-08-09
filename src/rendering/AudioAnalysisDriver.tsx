import { useFrame } from "@react-three/fiber";
import type { AudioReactivityState } from "../audio/audioReactiveTypes";

export function AudioAnalysisDriver({ audio }: { readonly audio: AudioReactivityState }) {
  useFrame(() => {
    if (audio.status === "active") {
      audio.sampleFrame(performance.now());
    }
  });
  return null;
}
