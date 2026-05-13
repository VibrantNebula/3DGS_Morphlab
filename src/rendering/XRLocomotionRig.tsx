import { useFrame, useThree } from "@react-three/fiber";
import { XROrigin, useXRInputSourceState } from "@react-three/xr";
import { useRef } from "react";
import { type Group, Quaternion, Vector3 } from "three";
import { PlayerScaleController } from "../services/playerScaleController";
import { SnapTurnController } from "../services/snapTurnController";
import type { XRMenuState } from "../ui/xr/useXRMenu";

const MOVE_SPEED = 1.6;
const SNAP_TURN_RADIANS = Math.PI / 12;
const Y_TOGGLE_COMPONENT = "y-button";

const playerScaleController = new PlayerScaleController({
  deadzone: 0.25,
  maxScale: 10,
  minScale: 0.1,
  scaleRatePerSecond: 1.25,
});
const snapTurnController = new SnapTurnController({
  activationThreshold: 0.7,
  releaseThreshold: 0.35,
  turnAngleRadians: SNAP_TURN_RADIANS,
});

export interface XRLocomotionRigProps {
  readonly menu: XRMenuState;
}

export function XRLocomotionRig({ menu }: XRLocomotionRigProps) {
  const originRef = useRef<Group>(null);
  const leftController = useXRInputSourceState("controller", "left");
  const rightController = useXRInputSourceState("controller", "right");
  const { camera } = useThree();
  const leftYWasPressed = useRef(false);
  const sceneScale = useRef(1);

  useFrame((_, deltaSeconds) => {
    const origin = originRef.current;
    if (!origin) {
      return;
    }

    const leftGamepad = leftController?.gamepad;
    const rightGamepad = rightController?.gamepad;
    const leftThumbstick = leftGamepad?.["xr-standard-thumbstick"];
    const rightThumbstick = rightGamepad?.["xr-standard-thumbstick"];

    const leftYPressed = leftGamepad?.[Y_TOGGLE_COMPONENT]?.state === "pressed";
    if (leftYPressed && !leftYWasPressed.current) {
      menu.toggleOpen();
    }
    leftYWasPressed.current = leftYPressed;

    if (leftThumbstick) {
      const move = new Vector3(leftThumbstick.xAxis ?? 0, 0, leftThumbstick.yAxis ?? 0);
      const upTrigger = leftGamepad?.["xr-standard-trigger"]?.button ?? 0;
      const downGrip = leftGamepad?.["xr-standard-squeeze"]?.button ?? 0;
      move.y += upTrigger - downGrip;
      if (move.lengthSq() > 0.0001) {
        move.applyQuaternion(flattenCameraQuaternion(camera.quaternion));
        move.multiplyScalar(deltaSeconds * MOVE_SPEED);
        origin.position.add(move);
      }
    }

    const snapRadians = snapTurnController.consumeThumbstickAxis(rightThumbstick?.xAxis ?? 0);
    if (snapRadians !== null) {
      origin.quaternion.premultiply(
        new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), snapRadians),
      );
    }

    const nextScale = playerScaleController.updateScale(
      rightThumbstick?.yAxis ?? 0,
      sceneScale.current,
      deltaSeconds,
    );
    if (nextScale !== null) {
      sceneScale.current = nextScale;
      origin.scale.setScalar(nextScale);
    }
  });

  return <XROrigin ref={originRef} />;
}

function flattenCameraQuaternion(cameraQuaternion: Quaternion): Quaternion {
  const forward = new Vector3(0, 0, -1).applyQuaternion(cameraQuaternion);
  forward.y = 0;
  if (forward.lengthSq() < 0.0001) {
    return new Quaternion();
  }
  forward.normalize();
  return new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), forward);
}
