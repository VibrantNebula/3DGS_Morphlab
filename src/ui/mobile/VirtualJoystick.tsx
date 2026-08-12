import { useRef, useState } from "react";
import { type JoystickVector, normalizeJoystick } from "../../input/joystickMath";

const VIRTUAL_JOYSTICK_SEMANTICS = {
  "aria-roledescription": "virtual joystick",
  role: "group",
} as const;

export function VirtualJoystick({
  ariaLabel,
  onChange,
}: {
  readonly ariaLabel: string;
  readonly onChange: (value: JoystickVector) => void;
}) {
  const baseRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState<JoystickVector>({ x: 0, y: 0 });

  const update = (clientX: number, clientY: number) => {
    const bounds = baseRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const next = normalizeJoystick(
      clientX,
      clientY,
      bounds.left + bounds.width / 2,
      bounds.top + bounds.height / 2,
      bounds.width * 0.34,
    );
    setValue(next);
    onChange(next);
  };
  const release = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const idle = { x: 0, y: 0 };
    setValue(idle);
    onChange(idle);
  };

  return (
    <div
      {...VIRTUAL_JOYSTICK_SEMANTICS}
      aria-label={ariaLabel}
      className="mobile-stick"
      onPointerCancel={release}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        update(event.clientX, event.clientY);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          update(event.clientX, event.clientY);
        }
      }}
      onPointerUp={release}
      ref={baseRef}
    >
      <span
        className="mobile-stick__thumb"
        style={{ transform: `translate(${value.x * 72}%, ${value.y * 72}%)` }}
      />
    </div>
  );
}
