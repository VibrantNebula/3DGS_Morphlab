import type { ThreeElements } from "@react-three/fiber";
import { type ReactNode, useMemo } from "react";
import { createRoundedPanelGeometry } from "./roundedPanelGeometry";
import { XR_UI_RENDER_ORDER } from "./xrUiRendering";

export interface XRPanelProps extends Omit<ThreeElements["group"], "children"> {
  readonly children?: ReactNode;
  readonly height: number;
  readonly width: number;
}

export function XRPanel({ children, height, width, ...groupProps }: XRPanelProps) {
  const panelGeometry = useMemo(
    () => createRoundedPanelGeometry(width, height, 0.08),
    [height, width],
  );
  const borderGeometry = useMemo(
    () => createRoundedPanelGeometry(width + 0.018, height + 0.018, 0.09),
    [height, width],
  );

  return (
    <group {...groupProps}>
      <mesh geometry={borderGeometry} position={[0, 0, -0.004]} renderOrder={XR_UI_RENDER_ORDER}>
        <meshBasicMaterial
          color="#8ca4ba"
          depthTest={false}
          depthWrite={false}
          opacity={0.24}
          transparent
        />
      </mesh>
      <mesh geometry={panelGeometry} renderOrder={XR_UI_RENDER_ORDER + 1}>
        <meshBasicMaterial
          color="#0b1016"
          depthTest={false}
          depthWrite={false}
          opacity={0.88}
          transparent
        />
      </mesh>
      {children}
    </group>
  );
}
