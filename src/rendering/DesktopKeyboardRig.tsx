import { useFrame, useThree } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { type MutableRefObject, useEffect, useRef } from "react";
import { Euler, MathUtils, Quaternion, Vector3 } from "three";

const MOVE_SPEED_METERS_PER_SECOND = 1.8;
const FAST_MOVE_MULTIPLIER = 3;
const MOUSE_LOOK_RADIANS_PER_PIXEL = 0.0025;
const MAX_LOOK_PITCH_RADIANS = MathUtils.degToRad(86);
const WORLD_FORWARD = new Vector3(0, 0, -1);

const MOVEMENT_KEYS = new Set<string>([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "KeyQ",
  "KeyE",
  "ShiftLeft",
  "ShiftRight",
]);

export interface DesktopKeyboardRigProps {
  readonly onControlsUpdateMeasured: (durationMs: number) => void;
}

export function DesktopKeyboardRig({ onControlsUpdateMeasured }: DesktopKeyboardRigProps) {
  const { camera, gl } = useThree();
  const session = useXR((state) => state.session);
  const isPointerDragging = useRef(false);
  const flattenedCameraQuaternionRef = useRef(new Quaternion());
  const forwardRef = useRef(new Vector3());
  const lookEulerRef = useRef(new Euler());
  const movementRef = useRef(new Vector3());
  const pitchRadians = useRef(camera.rotation.x);
  const pressedKeys = useRef<Set<string>>(new Set());
  const yawRadians = useRef(camera.rotation.y);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const movementKey = readMovementKey(event);
      if (shouldIgnoreKeyboardEvent(event) || movementKey === null) {
        return;
      }
      event.preventDefault();
      pressedKeys.current.add(movementKey);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const movementKey = readMovementKey(event);
      if (movementKey === null) {
        return;
      }
      event.preventDefault();
      pressedKeys.current.delete(movementKey);
    };

    const clearPressedKeys = () => pressedKeys.current.clear();

    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("keyup", handleKeyUp, true);
    window.addEventListener("blur", clearPressedKeys);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("keyup", handleKeyUp, true);
      window.removeEventListener("blur", clearPressedKeys);
    };
  }, []);

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.tabIndex = 0;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || session) {
        return;
      }

      event.preventDefault();
      canvas.focus({ preventScroll: true });
      syncLookAnglesFromCamera(camera.quaternion, yawRadians, pitchRadians, lookEulerRef.current);
      isPointerDragging.current = true;
      canvas.setPointerCapture(event.pointerId);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!isPointerDragging.current || session) {
        return;
      }

      event.preventDefault();
      yawRadians.current -= event.movementX * MOUSE_LOOK_RADIANS_PER_PIXEL;
      pitchRadians.current = MathUtils.clamp(
        pitchRadians.current - event.movementY * MOUSE_LOOK_RADIANS_PER_PIXEL,
        -MAX_LOOK_PITCH_RADIANS,
        MAX_LOOK_PITCH_RADIANS,
      );
      camera.quaternion.setFromEuler(
        lookEulerRef.current.set(pitchRadians.current, yawRadians.current, 0, "YXZ"),
      );
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!isPointerDragging.current) {
        return;
      }

      isPointerDragging.current = false;
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    };

    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [camera, gl.domElement, session]);

  useFrame((_, deltaSeconds) => {
    if (session) {
      isPointerDragging.current = false;
      pressedKeys.current.clear();
      return;
    }

    const updateStartedAtMs = performance.now();
    const move = readMovementVector(pressedKeys.current, movementRef.current);
    if (move.lengthSq() > 0) {
      const speed = readMoveSpeed(pressedKeys.current);
      move.normalize();
      move.applyQuaternion(
        flattenCameraQuaternion(
          camera.quaternion,
          flattenedCameraQuaternionRef.current,
          forwardRef.current,
        ),
      );
      move.multiplyScalar(deltaSeconds * speed);
      camera.position.add(move);
    }

    onControlsUpdateMeasured(performance.now() - updateStartedAtMs);
  });

  return null;
}

function readMovementVector(pressedKeys: ReadonlySet<string>, target: Vector3): Vector3 {
  return target.set(
    Number(pressedKeys.has("KeyD")) - Number(pressedKeys.has("KeyA")),
    Number(pressedKeys.has("KeyE")) - Number(pressedKeys.has("KeyQ")),
    Number(pressedKeys.has("KeyS")) - Number(pressedKeys.has("KeyW")),
  );
}

function readMoveSpeed(pressedKeys: ReadonlySet<string>): number {
  return pressedKeys.has("ShiftLeft") || pressedKeys.has("ShiftRight")
    ? MOVE_SPEED_METERS_PER_SECOND * FAST_MOVE_MULTIPLIER
    : MOVE_SPEED_METERS_PER_SECOND;
}

function flattenCameraQuaternion(
  cameraQuaternion: Quaternion,
  target: Quaternion,
  forward: Vector3,
): Quaternion {
  forward.copy(WORLD_FORWARD).applyQuaternion(cameraQuaternion);
  forward.y = 0;
  if (forward.lengthSq() < 0.0001) {
    return target.identity();
  }
  forward.normalize();
  return target.setFromUnitVectors(WORLD_FORWARD, forward);
}

function syncLookAnglesFromCamera(
  cameraQuaternion: Quaternion,
  yawRadians: MutableRefObject<number>,
  pitchRadians: MutableRefObject<number>,
  rotation: Euler,
) {
  rotation.setFromQuaternion(cameraQuaternion, "YXZ");
  yawRadians.current = rotation.y;
  pitchRadians.current = rotation.x;
}

function readMovementKey(event: KeyboardEvent): string | null {
  const code = event.code || readCodeFromKey(event.key);
  return MOVEMENT_KEYS.has(code) ? code : null;
}

function readCodeFromKey(key: string): string {
  switch (key.toLowerCase()) {
    case "w":
      return "KeyW";
    case "a":
      return "KeyA";
    case "s":
      return "KeyS";
    case "d":
      return "KeyD";
    case "q":
      return "KeyQ";
    case "e":
      return "KeyE";
    case "shift":
      return "ShiftLeft";
    default:
      return "";
  }
}

function shouldIgnoreKeyboardEvent(event: KeyboardEvent): boolean {
  if (event.metaKey || event.ctrlKey || event.altKey) {
    return true;
  }

  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.isContentEditable || ["BUTTON", "INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)
  );
}
