import { Text } from "@react-three/drei";
import type { ThreeElements } from "@react-three/fiber";
import { useMemo, useState } from "react";
import { createRoundedPanelGeometry } from "./roundedPanelGeometry";
import { XR_UI_RENDER_ORDER, XR_UI_TEXT_MATERIAL_PROPS } from "./xrUiRendering";

export interface XRButtonProps extends Omit<ThreeElements["group"], "children"> {
  readonly disabled?: boolean;
  readonly fontSize?: number;
  readonly height?: number;
  readonly label: string;
  readonly onActivate: () => void;
  readonly selected?: boolean;
  readonly width?: number;
}

export function XRButton({
  disabled = false,
  fontSize = 0.052,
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
  const textInset = Math.min(0.08, width * 0.18);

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
        renderOrder={XR_UI_RENDER_ORDER + 2}
      >
        <meshBasicMaterial
          color={fill}
          depthTest={false}
          depthWrite={false}
          opacity={0.98}
          transparent
        />
      </mesh>
      <Text
        anchorX="left"
        anchorY="middle"
        color={disabled ? "#75808c" : "#f3f5f7"}
        fontSize={fontSize}
        {...XR_UI_TEXT_MATERIAL_PROPS}
        maxWidth={width - textInset * 2}
        position={[-width / 2 + textInset, 0, 0.01]}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        {label}
      </Text>
    </group>
  );
}
