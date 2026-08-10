export type InputCommand = "nextScene" | "previousScene" | "resetView" | "toggleMenu";

export type InputSource = "desktop" | "touch" | "xr";

export type InputDebugState = "held" | "released" | "triggered";

export interface MotionInput {
  readonly elevate: number;
  readonly lookX: number;
  readonly lookY: number;
  readonly moveX: number;
  readonly moveZ: number;
  readonly speedMultiplier: number;
}

export interface InputDebugEvent {
  readonly action: InputCommand | keyof MotionInput | "lookDelta";
  readonly source: InputSource;
  readonly physicalInput: string;
  readonly resolvedBinding: string;
  readonly state: InputDebugState;
  readonly timestampMs: number;
  readonly value: number;
}

const IDLE_MOTION: MotionInput = {
  elevate: 0,
  lookX: 0,
  lookY: 0,
  moveX: 0,
  moveZ: 0,
  speedMultiplier: 1,
};

type CommandListener = () => void;
type DebugListener = () => void;

const MAX_DEBUG_EVENTS = 24;

/** Device adapters publish intent here; rendering code decides how that intent moves a camera. */
export class InputRouter {
  readonly #commandListeners = new Map<InputCommand, Set<CommandListener>>();
  readonly #debugListeners = new Set<DebugListener>();
  readonly #debugEvents: InputDebugEvent[] = [];
  readonly #motionBySource = new Map<InputSource, MotionInput>();
  #lookDeltaX = 0;
  #lookDeltaY = 0;

  clearSource(source: InputSource) {
    this.#motionBySource.delete(source);
    this.recordDebugEvent({
      action: "moveX",
      physicalInput: `${source} input`,
      resolvedBinding: "source cleared",
      source,
      state: "released",
      value: 0,
    });
  }

  consumeLookDelta(): readonly [number, number] {
    const delta: readonly [number, number] = [this.#lookDeltaX, this.#lookDeltaY];
    this.#lookDeltaX = 0;
    this.#lookDeltaY = 0;
    return delta;
  }

  dispatch(
    command: InputCommand,
    debug?: Partial<Pick<InputDebugEvent, "physicalInput" | "source">>,
  ) {
    this.recordDebugEvent({
      action: command,
      physicalInput: debug?.physicalInput ?? "semantic dispatch",
      resolvedBinding: command,
      source: debug?.source ?? "desktop",
      state: "triggered",
      value: 1,
    });
    for (const listener of this.#commandListeners.get(command) ?? []) {
      listener();
    }
  }

  pushLookDelta(deltaX: number, deltaY: number) {
    this.#lookDeltaX += Number.isFinite(deltaX) ? deltaX : 0;
    this.#lookDeltaY += Number.isFinite(deltaY) ? deltaY : 0;
  }

  readDebugEvents(): readonly InputDebugEvent[] {
    return this.#debugEvents;
  }

  readMotion(): MotionInput {
    let active = IDLE_MOTION;
    for (const motion of this.#motionBySource.values()) {
      if (hasInput(motion)) {
        active = motion;
      }
    }
    return active;
  }

  setMotion(source: InputSource, motion: Partial<MotionInput>) {
    this.#motionBySource.set(source, {
      ...IDLE_MOTION,
      ...motion,
      elevate: clampAxis(motion.elevate ?? 0),
      lookX: clampAxis(motion.lookX ?? 0),
      lookY: clampAxis(motion.lookY ?? 0),
      moveX: clampAxis(motion.moveX ?? 0),
      moveZ: clampAxis(motion.moveZ ?? 0),
      speedMultiplier: Math.max(0.1, motion.speedMultiplier ?? 1),
    });
  }

  recordDebugEvent(event: Omit<InputDebugEvent, "timestampMs">) {
    if (this.#debugListeners.size === 0) return;
    this.#debugEvents.unshift({
      ...event,
      timestampMs: performance.now(),
    });
    this.#debugEvents.splice(MAX_DEBUG_EVENTS);
    for (const listener of this.#debugListeners) {
      listener();
    }
  }

  subscribe(command: InputCommand, listener: CommandListener): () => void {
    const listeners = this.#commandListeners.get(command) ?? new Set<CommandListener>();
    listeners.add(listener);
    this.#commandListeners.set(command, listeners);
    return () => listeners.delete(listener);
  }

  subscribeDebug(listener: DebugListener): () => void {
    this.#debugListeners.add(listener);
    return () => this.#debugListeners.delete(listener);
  }
}

function clampAxis(value: number): number {
  return Math.max(-1, Math.min(1, Number.isFinite(value) ? value : 0));
}

function hasInput(input: MotionInput): boolean {
  return (
    Math.abs(input.elevate) > 0.001 ||
    Math.abs(input.lookX) > 0.001 ||
    Math.abs(input.lookY) > 0.001 ||
    Math.abs(input.moveX) > 0.001 ||
    Math.abs(input.moveZ) > 0.001
  );
}
