import { useFrame } from "@react-three/fiber";
import type { MorphEffectsState } from "../morphEffects/morphEffectTypes";

export function MorphEffectTimelineDriver({
  morphEffects,
}: {
  readonly morphEffects: MorphEffectsState;
}) {
  useFrame((_, deltaSeconds) => {
    morphEffects.tick(deltaSeconds);
  });

  return null;
}
