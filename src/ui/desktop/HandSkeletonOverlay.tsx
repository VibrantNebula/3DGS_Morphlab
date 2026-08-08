import type { WebcamHandLandmark } from "../../handTracking/handTrackingTypes";

const HAND_CONNECTIONS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
];

export function HandSkeletonOverlay({
  handIndex = 0,
  landmarks,
}: {
  readonly handIndex?: number;
  readonly landmarks: readonly WebcamHandLandmark[];
}) {
  return (
    <svg
      aria-hidden="true"
      className={`webcam-hand-debug__skeleton webcam-hand-debug__skeleton--${handIndex + 1}`}
      focusable="false"
      viewBox="0 0 100 100"
    >
      {HAND_CONNECTIONS.map(([fromIndex, toIndex]) => {
        const from = landmarks[fromIndex];
        const to = landmarks[toIndex];
        if (!from || !to) {
          return null;
        }

        return (
          <line
            key={`${fromIndex}-${toIndex}`}
            x1={toPreviewX(from.x)}
            x2={toPreviewX(to.x)}
            y1={from.y * 100}
            y2={to.y * 100}
          />
        );
      })}
      {landmarks.map((landmark, index) => (
        <circle
          cx={toPreviewX(landmark.x)}
          cy={landmark.y * 100}
          key={`${index}-${landmark.x.toFixed(3)}-${landmark.y.toFixed(3)}`}
          r={index === 0 ? 1.8 : 1.25}
        />
      ))}
    </svg>
  );
}

function toPreviewX(normalizedX: number) {
  return (1 - normalizedX) * 100;
}
