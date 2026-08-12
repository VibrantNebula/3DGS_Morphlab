import { useFrame, useThree } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { useRef } from "react";
import { Euler, MathUtils, Quaternion, Vector3 } from "three";
import type { InputRouter } from "../input/InputRouter";

const MOVE_SPEED_METERS_PER_SECOND = 1.8;
const TOUCH_LOOK_RADIANS_PER_SECOND = 1.85;
const MAX_LOOK_PITCH_RADIANS = MathUtils.degToRad(86);
const WORLD_FORWARD = new Vector3(0, 0, -1);

export function NonXrLocomotionRig({
  enabled = true,
  onControlsUpdateMeasured,
  preserveRoll = false,
  router,
}: {
  readonly enabled?: boolean;
  readonly onControlsUpdateMeasured: (durationMs: number) => void;
  readonly preserveRoll?: boolean;
  readonly router: InputRouter;
}) {
  const { camera } = useThree();
  const session = useXR((state) => state.session);
  const flattenedQuaternion = useRef(new Quaternion());
  const forward = useRef(new Vector3());
  const movement = useRef(new Vector3());
  const rotation = useRef(new Euler(0, 0, 0, "YXZ"));

  useFrame((_, deltaSeconds) => {
    if (session || !enabled) return;
    const startedAt = performance.now();
    const motion = router.readMotion();
    const [deltaLookX, deltaLookY] = router.consumeLookDelta();
    rotation.current.setFromQuaternion(camera.quaternion, "YXZ");
    rotation.current.y += deltaLookX + motion.lookX * TOUCH_LOOK_RADIANS_PER_SECOND * deltaSeconds;
    rotation.current.x = MathUtils.clamp(
      rotation.current.x + deltaLookY + motion.lookY * TOUCH_LOOK_RADIANS_PER_SECOND * deltaSeconds,
      -MAX_LOOK_PITCH_RADIANS,
      MAX_LOOK_PITCH_RADIANS,
    );
    if (!preserveRoll) {
      rotation.current.z = 0;
    }
    camera.quaternion.setFromEuler(rotation.current);

    movement.current.set(motion.moveX, motion.elevate, motion.moveZ);
    if (movement.current.lengthSq() > 0.0001) {
      movement.current.normalize();
      movement.current.applyQuaternion(
        flattenCameraQuaternion(camera.quaternion, flattenedQuaternion.current, forward.current),
      );
      movement.current.multiplyScalar(
        deltaSeconds * MOVE_SPEED_METERS_PER_SECOND * motion.speedMultiplier,
      );
      camera.position.add(movement.current);
    }
    onControlsUpdateMeasured(performance.now() - startedAt);
  });

  return null;
}

function flattenCameraQuaternion(
  cameraQuaternion: Quaternion,
  target: Quaternion,
  forward: Vector3,
): Quaternion {
  forward.copy(WORLD_FORWARD).applyQuaternion(cameraQuaternion);
  forward.y = 0;
  if (forward.lengthSq() < 0.0001) return target.identity();
  forward.normalize();
  return target.setFromUnitVectors(WORLD_FORWARD, forward);
}
