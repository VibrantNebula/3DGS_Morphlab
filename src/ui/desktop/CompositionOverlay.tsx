import { useEffect, useMemo, useState } from "react";
import type { CameraOutputSettings } from "../../camera/cameraPathTypes";

interface ViewportSize {
  readonly height: number;
  readonly width: number;
}

interface FrameRect {
  readonly height: number;
  readonly left: number;
  readonly top: number;
  readonly width: number;
}

export function CompositionOverlay({
  cinematicMode = false,
  output,
}: {
  readonly cinematicMode?: boolean;
  readonly output: CameraOutputSettings;
}) {
  const [viewportSize, setViewportSize] = useState<ViewportSize>(readViewportSize);

  useEffect(() => {
    const handleResize = () => setViewportSize(readViewportSize());
    const canvas = document.querySelector("canvas");
    const resizeObserver = canvas ? new ResizeObserver(handleResize) : null;
    if (canvas) resizeObserver?.observe(canvas);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const frame = useMemo(() => readFrameRect(viewportSize, output), [output, viewportSize]);
  const guides = output.guides;
  if (!cinematicMode && !guides.enabled) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`composition-overlay ${cinematicMode ? "composition-overlay--cinematic" : ""}`}
    >
      {cinematicMode || guides.dimOutsideFrame ? (
        <CompositionMasks frame={frame} viewport={viewportSize} />
      ) : null}
      <div
        className="composition-overlay__frame"
        style={{
          height: frame.height,
          left: frame.left,
          top: frame.top,
          width: frame.width,
        }}
      >
        {guides.enabled && guides.thirdsEnabled ? <RuleOfThirds /> : null}
        {guides.enabled && guides.centerCrossEnabled ? <CenterGuide /> : null}
      </div>
    </div>
  );
}

function CompositionMasks({
  frame,
  viewport,
}: {
  readonly frame: FrameRect;
  readonly viewport: ViewportSize;
}) {
  return (
    <>
      <div
        className="composition-overlay__mask"
        style={{ height: frame.top, left: 0, top: 0, width: viewport.width }}
      />
      <div
        className="composition-overlay__mask"
        style={{
          height: viewport.height - frame.top - frame.height,
          left: 0,
          top: frame.top + frame.height,
          width: viewport.width,
        }}
      />
      <div
        className="composition-overlay__mask"
        style={{ height: frame.height, left: 0, top: frame.top, width: frame.left }}
      />
      <div
        className="composition-overlay__mask"
        style={{
          height: frame.height,
          left: frame.left + frame.width,
          top: frame.top,
          width: viewport.width - frame.left - frame.width,
        }}
      />
    </>
  );
}

function RuleOfThirds() {
  return (
    <>
      <span className="composition-overlay__third composition-overlay__third--x-one" />
      <span className="composition-overlay__third composition-overlay__third--x-two" />
      <span className="composition-overlay__third composition-overlay__third--y-one" />
      <span className="composition-overlay__third composition-overlay__third--y-two" />
    </>
  );
}

function CenterGuide() {
  return (
    <div className="composition-overlay__center">
      <span className="composition-overlay__center-line composition-overlay__center-line--a" />
      <span className="composition-overlay__center-line composition-overlay__center-line--b" />
      <span className="composition-overlay__center-dot" />
    </div>
  );
}

function readFrameRect(viewport: ViewportSize, output: CameraOutputSettings): FrameRect {
  const targetAspect = output.width / output.height;
  const viewportAspect = viewport.width / viewport.height;
  const width = viewportAspect > targetAspect ? viewport.height * targetAspect : viewport.width;
  const height = viewportAspect > targetAspect ? viewport.height : viewport.width / targetAspect;

  return {
    height,
    left: (viewport.width - width) / 2,
    top: (viewport.height - height) / 2,
    width,
  };
}

function readViewportSize(): ViewportSize {
  if (typeof window === "undefined") {
    return { height: 1, width: 1 };
  }

  const canvas = document.querySelector("canvas");
  const bounds = canvas?.getBoundingClientRect();
  return {
    height: Math.max(1, bounds?.height ?? window.innerHeight),
    width: Math.max(1, bounds?.width ?? window.innerWidth),
  };
}
