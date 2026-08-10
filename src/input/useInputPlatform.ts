import { useEffect, useState } from "react";

const COMPACT_LAYOUT_MAX_WIDTH_PX = 900;

export function useTouchLayout(): boolean {
  const [isTouchLayout, setTouchLayout] = useState(readTouchLayout);

  useEffect(() => {
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    const update = () => setTouchLayout(readTouchLayout());
    coarsePointer.addEventListener("change", update);
    window.addEventListener("resize", update);
    return () => {
      coarsePointer.removeEventListener("change", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return isTouchLayout;
}

function readTouchLayout(): boolean {
  const touchDevice =
    window.matchMedia("(pointer: coarse)").matches && navigator.maxTouchPoints > 0;
  return touchDevice || window.innerWidth <= COMPACT_LAYOUT_MAX_WIDTH_PX;
}
