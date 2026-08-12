import { useEffect, useState } from "react";
import type { InputRouter } from "../../input/InputRouter";
import { type JoystickVector, mapTouchLookToCamera } from "../../input/joystickMath";
import { VirtualJoystick } from "./VirtualJoystick";

export function MobileTouchControls({
  hidden,
  router,
}: {
  readonly hidden: boolean;
  readonly router: InputRouter;
}) {
  const [elevate, setElevate] = useState(0);
  const [look, setLook] = useState<JoystickVector>({ x: 0, y: 0 });
  const [move, setMove] = useState<JoystickVector>({ x: 0, y: 0 });

  useEffect(() => {
    if (hidden) {
      router.clearSource("touch");
      return;
    }
    const cameraLook = mapTouchLookToCamera({ x: look.x, y: look.y });
    router.setMotion("touch", {
      elevate,
      lookX: cameraLook.x,
      lookY: cameraLook.y,
      moveX: move.x,
      moveZ: move.y,
    });
    if (Math.abs(move.x) > 0.001 || Math.abs(move.y) > 0.001) {
      router.recordDebugEvent({
        action: Math.abs(move.x) >= Math.abs(move.y) ? "moveX" : "moveZ",
        physicalInput: "move joystick",
        resolvedBinding: "touch locomotion",
        source: "touch",
        state: "held",
        value: Math.max(Math.abs(move.x), Math.abs(move.y)),
      });
    }
    if (Math.abs(look.x) > 0.001 || Math.abs(look.y) > 0.001) {
      router.recordDebugEvent({
        action: Math.abs(look.x) >= Math.abs(look.y) ? "lookX" : "lookY",
        physicalInput: "look joystick",
        resolvedBinding: "touch look",
        source: "touch",
        state: "held",
        value: Math.max(Math.abs(look.x), Math.abs(look.y)),
      });
    }
    if (Math.abs(elevate) > 0.001) {
      router.recordDebugEvent({
        action: "elevate",
        physicalInput: elevate > 0 ? "rise button" : "lower button",
        resolvedBinding: "touch elevation",
        source: "touch",
        state: "held",
        value: elevate,
      });
    }
  }, [elevate, hidden, look.x, look.y, move.x, move.y, router]);

  useEffect(() => () => router.clearSource("touch"), [router]);
  if (hidden) return null;

  return (
    <div className="mobile-controls" aria-label="Touch navigation controls">
      <div className="mobile-controls__cluster mobile-controls__cluster--move">
        <VirtualJoystick ariaLabel="Move" onChange={setMove} />
        <span>Move</span>
      </div>
      <div className="mobile-controls__elevation">
        <HoldButton label="Rise" onChange={setElevate} value={1} />
        <HoldButton label="Lower" onChange={setElevate} value={-1} />
      </div>
      <div className="mobile-controls__cluster mobile-controls__cluster--look">
        <VirtualJoystick ariaLabel="Look" onChange={setLook} />
        <span>Look</span>
      </div>
    </div>
  );
}

function HoldButton({
  label,
  onChange,
  value,
}: {
  readonly label: string;
  readonly onChange: (value: number) => void;
  readonly value: number;
}) {
  const isHoldKey = (key: string) => key === " " || key === "Enter";
  const releasePointer = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    onChange(0);
  };

  return (
    <button
      aria-label={label}
      onBlur={() => onChange(0)}
      onKeyDown={(event) => {
        if (!isHoldKey(event.key)) return;
        event.preventDefault();
        onChange(value);
      }}
      onKeyUp={(event) => {
        if (!isHoldKey(event.key)) return;
        event.preventDefault();
        onChange(0);
      }}
      onPointerCancel={releasePointer}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        onChange(value);
      }}
      onPointerUp={releasePointer}
      type="button"
    >
      {value > 0 ? "↑" : "↓"}
    </button>
  );
}
