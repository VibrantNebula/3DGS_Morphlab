import { describe, expect, it, vi } from "vitest";
import { InputRouter } from "../src/input/InputRouter";

describe("InputRouter", () => {
  it("clamps motion from device adapters", () => {
    const router = new InputRouter();
    router.setMotion("touch", { lookX: -3, moveX: 2, speedMultiplier: 0 });

    expect(router.readMotion()).toMatchObject({
      lookX: -1,
      moveX: 1,
      speedMultiplier: 0.1,
    });
  });

  it("consumes pointer look deltas exactly once", () => {
    const router = new InputRouter();
    router.pushLookDelta(0.25, -0.5);
    router.pushLookDelta(0.25, 0.1);

    expect(router.consumeLookDelta()).toEqual([0.5, -0.4]);
    expect(router.consumeLookDelta()).toEqual([0, 0]);
  });

  it("dispatches semantic commands without device knowledge", () => {
    const router = new InputRouter();
    const listener = vi.fn();
    const unsubscribe = router.subscribe("nextScene", listener);

    router.dispatch("nextScene");
    unsubscribe();
    router.dispatch("nextScene");

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("records debug input events for the monitor", () => {
    const router = new InputRouter();
    const listener = vi.fn();
    const unsubscribe = router.subscribeDebug(listener);

    router.dispatch("resetView", { physicalInput: "KeyR", source: "desktop" });
    router.recordDebugEvent({
      action: "moveX",
      physicalInput: "move joystick",
      resolvedBinding: "touch locomotion",
      source: "touch",
      state: "held",
      value: 0.5,
    });
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(2);
    expect(router.readDebugEvents()).toMatchObject([
      {
        action: "moveX",
        physicalInput: "move joystick",
        resolvedBinding: "touch locomotion",
        source: "touch",
        state: "held",
        value: 0.5,
      },
      {
        action: "resetView",
        physicalInput: "KeyR",
        resolvedBinding: "resetView",
        source: "desktop",
        state: "triggered",
        value: 1,
      },
    ]);
  });
});
