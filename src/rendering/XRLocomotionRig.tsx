import { useFrame, useThree } from "@react-three/fiber";
import { XROrigin, useXRInputSourceState } from "@react-three/xr";
import { useEffect, useRef } from "react";
import { type Group, type Matrix4, type Object3D, Quaternion, Vector3 } from "three";
import type { InputRouter } from "../input/InputRouter";
import type { SceneAnchorState, SceneViewAnchor } from "../sceneAnchor/sceneAnchorTypes";
import { PlayerScaleController } from "../services/playerScaleController";
import { SnapTurnController } from "../services/snapTurnController";
import type { XRMenuState } from "../ui/xr/useXRMenu";

const MOVE_SPEED = 1.6;
const SNAP_TURN_RADIANS = Math.PI / 12;
const INPUT_DEADZONE = 0.12;
const Y_TOGGLE_COMPONENT = "y-button";
const RIGHT_A_COMPONENT = "a-button";
const RIGHT_B_COMPONENT = "b-button";
const WORLD_FORWARD = new Vector3(0, 0, -1);
const WORLD_UP = new Vector3(0, 1, 0);

interface LocomotionScratch {
  readonly forward: Vector3;
  readonly move: Vector3;
  readonly rayQuaternion: Quaternion;
  readonly snapQuaternion: Quaternion;
}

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
  readonly inputRouter: InputRouter;
  readonly menu: XRMenuState;
  readonly onControlsUpdateMeasured: (durationMs: number) => void;
  readonly sceneAnchor: SceneAnchorState;
}

export function XRLocomotionRig({
  inputRouter,
  menu,
  onControlsUpdateMeasured,
  sceneAnchor,
}: XRLocomotionRigProps) {
  const resetSignal = menu.resetSignal;
  const preserveViewSignal = menu.preserveViewSignal;
  const originRef = useRef<Group>(null);
  const leftController = useXRInputSourceState("controller", "left");
  const rightController = useXRInputSourceState("controller", "right");
  const { camera } = useThree();
  const leftYWasPressed = useRef(false);
  const rightAWasPressed = useRef(false);
  const rightBWasPressed = useRef(false);
  const previousResetViewRequestId = useRef(sceneAnchor.resetViewRequestId);
  const previousPreserveViewSignal = useRef(preserveViewSignal);
  const previousSceneId = useRef(sceneAnchor.activeSceneId);
  const sceneScale = useRef(1);
  const scratchRef = useRef<LocomotionScratch>({
    forward: new Vector3(),
    move: new Vector3(),
    rayQuaternion: new Quaternion(),
    snapQuaternion: new Quaternion(),
  });

  useEffect(() => {
    void resetSignal;
    const origin = originRef.current;
    if (!origin) {
      return;
    }

    origin.scale.setScalar(1);
    sceneScale.current = 1;
    applyOriginViewAnchor(origin, camera.matrixWorld, sceneAnchor.viewAnchor);
  }, [camera, resetSignal, sceneAnchor.viewAnchor]);

  useEffect(() => {
    if (sceneAnchor.activeSceneId === previousSceneId.current) {
      return;
    }
    previousSceneId.current = sceneAnchor.activeSceneId;
    if (preserveViewSignal !== previousPreserveViewSignal.current) {
      previousPreserveViewSignal.current = preserveViewSignal;
      return;
    }
    applyOriginViewAnchor(originRef.current, camera.matrixWorld, sceneAnchor.viewAnchor);
  }, [camera, preserveViewSignal, sceneAnchor.activeSceneId, sceneAnchor.viewAnchor]);

  useEffect(() => {
    if (sceneAnchor.resetViewRequestId === previousResetViewRequestId.current) {
      return;
    }
    previousResetViewRequestId.current = sceneAnchor.resetViewRequestId;
    applyOriginViewAnchor(originRef.current, camera.matrixWorld, sceneAnchor.viewAnchor);
  }, [camera, sceneAnchor.resetViewRequestId, sceneAnchor.viewAnchor]);

  useEffect(() => {
    const origin = originRef.current;
    if (!origin || sceneAnchor.viewAnchor) {
      return;
    }

    origin.position.set(0, 0, 0);
    origin.quaternion.identity();
  }, [sceneAnchor.viewAnchor]);

  useFrame((_, deltaSeconds) => {
    const updateStartedAtMs = performance.now();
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
      inputRouter.dispatch("toggleMenu", { physicalInput: "left Y", source: "xr" });
    }
    leftYWasPressed.current = leftYPressed;

    const rightAPressed = rightGamepad?.[RIGHT_A_COMPONENT]?.state === "pressed";
    if (rightAPressed && !rightAWasPressed.current) {
      inputRouter.dispatch("previousScene", { physicalInput: "right A", source: "xr" });
    }
    rightAWasPressed.current = rightAPressed;

    const rightBPressed = rightGamepad?.[RIGHT_B_COMPONENT]?.state === "pressed";
    if (rightBPressed && !rightBWasPressed.current) {
      inputRouter.dispatch("nextScene", { physicalInput: "right B", source: "xr" });
    }
    rightBWasPressed.current = rightBPressed;

    if (leftThumbstick && !menu.isOpen) {
      const move = readControllerRayMoveVector(
        leftController?.object,
        camera.quaternion,
        leftThumbstick.yAxis ?? 0,
        scratchRef.current,
      );
      if (move.lengthSq() > 0.0001) {
        move.multiplyScalar(deltaSeconds * MOVE_SPEED);
        origin.position.add(move);
      }
    }

    const snapRadians = menu.isOpen
      ? null
      : snapTurnController.consumeThumbstickAxis(leftThumbstick?.xAxis ?? 0);
    if (snapRadians !== null) {
      origin.quaternion.premultiply(
        scratchRef.current.snapQuaternion.setFromAxisAngle(WORLD_UP, snapRadians),
      );
    }

    const nextScale = playerScaleController.updateScale(
      menu.isOpen ? 0 : (rightThumbstick?.yAxis ?? 0),
      sceneScale.current,
      deltaSeconds,
    );
    if (nextScale !== null) {
      sceneScale.current = nextScale;
      origin.scale.setScalar(nextScale);
    }

    onControlsUpdateMeasured(performance.now() - updateStartedAtMs);
  });

  return <XROrigin ref={originRef} />;
}

function readControllerRayMoveVector(
  controllerObject: Object3D | undefined,
  fallbackCameraQuaternion: Quaternion,
  rawYAxis: number,
  scratch: LocomotionScratch,
): Vector3 {
  const yAxis = applyDeadzone(rawYAxis);
  if (yAxis === 0) {
    return scratch.move.set(0, 0, 0);
  }

  const rayQuaternion = readControllerRayQuaternion(
    controllerObject,
    fallbackCameraQuaternion,
    scratch,
  );
  return scratch.move
    .copy(WORLD_FORWARD)
    .applyQuaternion(rayQuaternion)
    .normalize()
    .multiplyScalar(-yAxis);
}

function readControllerRayQuaternion(
  controllerObject: Object3D | undefined,
  fallbackCameraQuaternion: Quaternion,
  scratch: LocomotionScratch,
): Quaternion {
  if (!controllerObject) {
    return flattenQuaternion(fallbackCameraQuaternion, scratch.rayQuaternion, scratch.forward);
  }

  controllerObject.updateWorldMatrix(true, false);
  return controllerObject.getWorldQuaternion(scratch.rayQuaternion);
}

function applyDeadzone(value: number): number {
  return Math.abs(value) < INPUT_DEADZONE ? 0 : value;
}

function flattenQuaternion(
  quaternion: Quaternion,
  target: Quaternion,
  forward: Vector3,
): Quaternion {
  forward.copy(WORLD_FORWARD).applyQuaternion(quaternion);
  forward.y = 0;
  if (forward.lengthSq() < 0.0001) {
    return target.identity();
  }
  forward.normalize();
  return target.setFromUnitVectors(WORLD_FORWARD, forward);
}

function applyOriginViewAnchor(
  origin: Group | null,
  cameraMatrixWorld: Matrix4,
  viewAnchor: SceneViewAnchor | null,
) {
  if (!origin) {
    return;
  }
  if (!viewAnchor) {
    origin.position.set(0, 0, 0);
    origin.quaternion.identity();
    return;
  }

  const cameraLocalMatrix = origin.matrixWorld.clone().invert().multiply(cameraMatrixWorld);
  const localPosition = new Vector3();
  const localQuaternion = new Quaternion();
  const localScale = new Vector3();
  cameraLocalMatrix.decompose(localPosition, localQuaternion, localScale);

  const targetYawRadians = degreesToRadians(viewAnchor.yawDegrees);
  const originYawRadians = targetYawRadians - yawRadiansFromQuaternion(localQuaternion);
  const originQuaternion = new Quaternion().setFromAxisAngle(
    new Vector3(0, 1, 0),
    originYawRadians,
  );
  const targetPosition = new Vector3().fromArray(viewAnchor.position);
  const localOffset = localPosition.applyQuaternion(originQuaternion);

  origin.position.copy(targetPosition.sub(localOffset));
  origin.quaternion.copy(originQuaternion);
}

function degreesToRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function yawRadiansFromQuaternion(quaternion: Quaternion): number {
  const forward = new Vector3(0, 0, -1).applyQuaternion(quaternion);
  forward.y = 0;
  if (forward.lengthSq() < 0.0001) {
    return 0;
  }
  forward.normalize();
  return Math.atan2(-forward.x, -forward.z);
}
