import { useFrame } from "@react-three/fiber";
import type { SplatEffectsState } from "../splatEffects/splatEffectTypes";

export interface SplatEffectTimelineDriverProps {
  readonly splatEffects: SplatEffectsState;
}

export function SplatEffectTimelineDriver({ splatEffects }: SplatEffectTimelineDriverProps) {
  useFrame((_, deltaSeconds) => {
    splatEffects.tick(deltaSeconds);
  });

  return null;
}
