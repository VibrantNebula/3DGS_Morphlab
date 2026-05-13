import type { ThreeElements } from "@react-three/fiber";
import { type ReactNode, useMemo } from "react";
import { createRoundedPanelGeometry } from "./roundedPanelGeometry";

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
      <mesh geometry={borderGeometry} position={[0, 0, -0.004]}>
        <meshBasicMaterial color="#8ca4ba" opacity={0.24} transparent />
      </mesh>
      <mesh geometry={panelGeometry}>
        <meshBasicMaterial color="#0b1016" opacity={0.88} transparent />
      </mesh>
      {children}
    </group>
  );
}
