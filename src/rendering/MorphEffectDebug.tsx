import { useMemo } from "react";
import { Euler, Quaternion } from "three";
import type { MorphEffectsState } from "../morphEffects/morphEffectTypes";
import { useMorphEffectSettings } from "../morphEffects/useMorphEffects";
import { anchorOffsetToRadians } from "../sceneAnchor/sceneAnchorMath";
import type { SceneAnchorOffset } from "../sceneAnchor/sceneAnchorTypes";
import type { SceneDefinition } from "../types/scene";

export function MorphEffectDebug({
  anchorOffset,
  morphEffects,
  scene,
}: {
  readonly anchorOffset: SceneAnchorOffset;
  readonly morphEffects: MorphEffectsState;
  readonly scene: SceneDefinition | null;
}) {
  const settings = useMorphEffectSettings(morphEffects);
  const anchorRotation = anchorOffsetToRadians(anchorOffset);
  const anchorRotationEuler = useMemo(
    () =>
      new Euler(
        anchorRotation.pitchRadians,
        anchorRotation.yawRadians,
        anchorRotation.rollRadians,
        "YXZ",
      ),
    [anchorRotation.pitchRadians, anchorRotation.rollRadians, anchorRotation.yawRadians],
  );
  const sceneQuaternion = useMemo(() => {
    const [x, y, z, w] = scene?.transform.rotationQuaternion ?? [0, 0, 0, 1];
    return new Quaternion(x, y, z, w).normalize();
  }, [scene?.transform.rotationQuaternion]);

  if (!scene || !settings.enabled || !settings.debugField) {
    return null;
  }

  const revealRadius = Math.max(0.02, settings.radiusMeters * settings.progress);

  return (
    <group
      name="MorphLab.MorphEffectDebug"
      position={[anchorOffset.xMeters, anchorOffset.yMeters, anchorOffset.zMeters]}
      rotation={anchorRotationEuler}
      scale={anchorOffset.sceneScale}
    >
      <group
        position={scene.transform.position}
        quaternion={sceneQuaternion}
        scale={scene.transform.uniformScale}
      >
        <group position={[settings.centerX, settings.centerY, settings.centerZ]}>
          <mesh>
            <sphereGeometry args={[0.055, 12, 8]} />
            <meshBasicMaterial
              color="#ffffff"
              depthTest={false}
              depthWrite={false}
              opacity={0.92}
              transparent
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[revealRadius, 24, 12]} />
            <meshBasicMaterial
              color={settings.invert ? "#ff9a44" : "#4fc3ff"}
              depthTest={false}
              depthWrite={false}
              opacity={0.18}
              transparent
              wireframe
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}
