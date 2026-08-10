export interface JoystickVector {
  readonly x: number;
  readonly y: number;
}

export function mapTouchLookToCamera(look: JoystickVector): JoystickVector {
  return {
    x: -look.x,
    y: -look.y,
  };
}

export function normalizeJoystick(
  pointerX: number,
  pointerY: number,
  centerX: number,
  centerY: number,
  radius: number,
  deadzone = 0.08,
): JoystickVector {
  if (!Number.isFinite(radius) || radius <= 0) {
    return { x: 0, y: 0 };
  }

  const rawX = (pointerX - centerX) / radius;
  const rawY = (pointerY - centerY) / radius;
  const magnitude = Math.hypot(rawX, rawY);
  if (magnitude <= deadzone) {
    return { x: 0, y: 0 };
  }

  const clampedMagnitude = Math.min(1, magnitude);
  const scaledMagnitude = (clampedMagnitude - deadzone) / (1 - deadzone);
  return {
    x: (rawX / magnitude) * scaledMagnitude,
    y: (rawY / magnitude) * scaledMagnitude,
  };
}
