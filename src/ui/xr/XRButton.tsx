import { Text } from "@react-three/drei";
import type { ThreeElements } from "@react-three/fiber";
import { useMemo, useState } from "react";
import { createRoundedPanelGeometry } from "./roundedPanelGeometry";

export interface XRButtonProps extends Omit<ThreeElements["group"], "children"> {
  readonly disabled?: boolean;
  readonly height?: number;
  readonly label: string;
  readonly onActivate: () => void;
  readonly selected?: boolean;
  readonly width?: number;
}

export function XRButton({
  disabled = false,
  height = 0.16,
  label,
  onActivate,
  selected = false,
  width = 1.82,
  ...groupProps
}: XRButtonProps) {
  const [hovered, setHovered] = useState(false);
  const geometry = useMemo(() => createRoundedPanelGeometry(width, height, 0.045), [height, width]);
  const fill = disabled ? "#141920" : selected ? "#173249" : hovered ? "#19242e" : "#111820";

  return (
    <group {...groupProps}>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: XR controller rays and R3F pointer events activate this Three.js mesh, not DOM keyboard events. */}
      <mesh
        geometry={geometry}
        onClick={(event) => {
          event.stopPropagation();
          if (!disabled) {
            onActivate();
          }
        }}
        onPointerEnter={(event) => {
          event.stopPropagation();
          setHovered(true);
        }}
        onPointerLeave={() => setHovered(false)}
      >
        <meshBasicMaterial color={fill} opacity={0.98} transparent />
      </mesh>
      <Text
        anchorX="left"
        anchorY="middle"
        color={disabled ? "#75808c" : "#f3f5f7"}
        fontSize={0.052}
        maxWidth={width - 0.16}
        position={[-width / 2 + 0.08, 0, 0.01]}
      >
        {label}
      </Text>
    </group>
  );
}
