import { useEffect, useState } from "react";

const COMPACT_LAYOUT_MAX_WIDTH_PX = 900;

export function useTouchLayout(): boolean {
  const [isTouchLayout, setTouchLayout] = useState(readTouchLayout);

  useEffect(() => {
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    const visualViewport = window.visualViewport;
    const update = () => setTouchLayout(readTouchLayout());
    const updateSoon = window.setTimeout(update, 0);
    const updateAfterViewportSettles = window.setTimeout(update, 120);
    window.requestAnimationFrame(update);
    update();
    coarsePointer.addEventListener("change", update);
    visualViewport?.addEventListener("resize", update);
    window.addEventListener("resize", update);
    return () => {
      window.clearTimeout(updateSoon);
      window.clearTimeout(updateAfterViewportSettles);
      coarsePointer.removeEventListener("change", update);
      visualViewport?.removeEventListener("resize", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return isTouchLayout;
}

export function useTouchControlsAvailable(): boolean {
  const [available, setAvailable] = useState(readTouchControlsAvailable);

  useEffect(() => {
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    const update = () => setAvailable(readTouchControlsAvailable());
    update();
    coarsePointer.addEventListener("change", update);
    return () => coarsePointer.removeEventListener("change", update);
  }, []);

  return available;
}

export function readTouchLayoutState({
  width,
}: {
  readonly coarsePointer: boolean;
  readonly maxTouchPoints: number;
  readonly width: number;
}): boolean {
  return width <= COMPACT_LAYOUT_MAX_WIDTH_PX;
}

export function readTouchControlsAvailability({
  coarsePointer,
  maxTouchPoints,
}: {
  readonly coarsePointer: boolean;
  readonly maxTouchPoints: number;
}): boolean {
  return coarsePointer && maxTouchPoints > 0;
}

function readTouchLayout(): boolean {
  return readTouchLayoutState({
    coarsePointer: window.matchMedia("(pointer: coarse)").matches,
    maxTouchPoints: navigator.maxTouchPoints,
    width: window.innerWidth,
  });
}

function readTouchControlsAvailable(): boolean {
  return readTouchControlsAvailability({
    coarsePointer: window.matchMedia("(pointer: coarse)").matches,
    maxTouchPoints: navigator.maxTouchPoints,
  });
}
