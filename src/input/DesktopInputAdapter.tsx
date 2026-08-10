import { useThree } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { useEffect, useRef } from "react";
import type { InputCommand, InputRouter, MotionInput } from "./InputRouter";

const MOUSE_LOOK_RADIANS_PER_PIXEL = 0.0025;
const TEXT_ENTRY_INPUT_TYPES = new Set(["email", "password", "search", "tel", "text", "url"]);
const MOVEMENT_KEYS = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "KeyQ",
  "KeyE",
  "ShiftLeft",
  "ShiftRight",
]);
const COMMAND_KEYS: ReadonlyMap<string, InputCommand> = new Map([
  ["BracketRight", "nextScene"],
  ["BracketLeft", "previousScene"],
  ["KeyR", "resetView"],
  ["KeyM", "toggleMenu"],
]);
const MOVEMENT_BINDINGS: ReadonlyMap<string, keyof MotionInput> = new Map([
  ["KeyW", "moveZ"],
  ["KeyA", "moveX"],
  ["KeyS", "moveZ"],
  ["KeyD", "moveX"],
  ["KeyQ", "elevate"],
  ["KeyE", "elevate"],
  ["ShiftLeft", "speedMultiplier"],
  ["ShiftRight", "speedMultiplier"],
]);

export function DesktopInputAdapter({ router }: { readonly router: InputRouter }) {
  const { gl } = useThree();
  const session = useXR((state) => state.session);
  const dragging = useRef(false);
  const pressedKeys = useRef(new Set<string>());

  useEffect(() => {
    const publishKeys = () => {
      const keys = pressedKeys.current;
      router.setMotion("desktop", {
        elevate: Number(keys.has("KeyE")) - Number(keys.has("KeyQ")),
        moveX: Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
        moveZ: Number(keys.has("KeyS")) - Number(keys.has("KeyW")),
        speedMultiplier: keys.has("ShiftLeft") || keys.has("ShiftRight") ? 3 : 1,
      });
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnoreKeyboardEvent(event)) return;
      const command = COMMAND_KEYS.get(event.code);
      if (command) {
        event.preventDefault();
        router.dispatch(command, { physicalInput: event.code, source: "desktop" });
        return;
      }
      if (!MOVEMENT_KEYS.has(event.code)) return;
      event.preventDefault();
      pressedKeys.current.add(event.code);
      publishKeys();
      recordKeyDebug(router, event.code, "held");
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (!MOVEMENT_KEYS.has(event.code)) return;
      pressedKeys.current.delete(event.code);
      publishKeys();
      recordKeyDebug(router, event.code, "released");
    };
    const clear = () => {
      pressedKeys.current.clear();
      router.clearSource("desktop");
    };
    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("keyup", handleKeyUp, true);
    window.addEventListener("blur", clear);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("keyup", handleKeyUp, true);
      window.removeEventListener("blur", clear);
      clear();
    };
  }, [router]);

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.tabIndex = 0;
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || session || event.pointerType === "touch") return;
      canvas.focus({ preventScroll: true });
      event.preventDefault();
      dragging.current = true;
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!dragging.current || session) return;
      const deltaX = -event.movementX * MOUSE_LOOK_RADIANS_PER_PIXEL;
      const deltaY = -event.movementY * MOUSE_LOOK_RADIANS_PER_PIXEL;
      router.pushLookDelta(deltaX, deltaY);
      router.recordDebugEvent({
        action: "lookDelta",
        physicalInput: "mouse drag",
        resolvedBinding: "look",
        source: "desktop",
        state: "held",
        value: Math.hypot(deltaX, deltaY),
      });
    };
    const up = (event: PointerEvent) => {
      dragging.current = false;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [gl.domElement, router, session]);

  return null;
}

function recordKeyDebug(router: InputRouter, code: string, state: "held" | "released") {
  const action = MOVEMENT_BINDINGS.get(code);
  if (!action) return;
  router.recordDebugEvent({
    action,
    physicalInput: code,
    resolvedBinding: action,
    source: "desktop",
    state,
    value: state === "held" ? readKeyValue(code) : 0,
  });
}

function readKeyValue(code: string): number {
  switch (code) {
    case "KeyA":
    case "KeyQ":
    case "KeyW":
      return -1;
    case "ShiftLeft":
    case "ShiftRight":
      return 3;
    default:
      return 1;
  }
}

function shouldIgnoreKeyboardEvent(event: KeyboardEvent): boolean {
  if (event.metaKey || event.ctrlKey || event.altKey) return true;
  const target = event.target;
  if (!(target instanceof HTMLElement)) return false;
  return shouldIgnoreKeyboardTarget({
    inputType: target instanceof HTMLInputElement ? target.type : "",
    isContentEditable: target.isContentEditable,
    tagName: target.tagName,
  });
}

export function shouldIgnoreKeyboardTarget({
  inputType,
  isContentEditable,
  tagName,
}: {
  readonly inputType: string;
  readonly isContentEditable: boolean;
  readonly tagName: string;
}): boolean {
  if (isContentEditable || tagName === "TEXTAREA") return true;
  return tagName === "INPUT" && TEXT_ENTRY_INPUT_TYPES.has(inputType);
}
