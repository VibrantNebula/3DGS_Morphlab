import { Text } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { type Mesh, PlaneGeometry } from "three";
import { createRoundedPanelGeometry } from "./roundedPanelGeometry";
import { XR_UI_RENDER_ORDER, XR_UI_TEXT_MATERIAL_PROPS } from "./xrUiRendering";

export interface XRSliderProps {
  readonly label: string;
  readonly max: number;
  readonly min: number;
  readonly onChange: (value: number) => void;
  readonly position: [number, number, number];
  readonly step: number;
  readonly value: number;
  readonly width?: number;
}

const TRACK_HEIGHT = 0.028;
const HIT_HEIGHT = 0.075;
const KNOB_SIZE = 0.044;

export function XRSlider({
  label,
  max,
  min,
  onChange,
  position,
  step,
  value,
  width = 0.68,
}: XRSliderProps) {
  const hitTargetRef = useRef<Mesh<PlaneGeometry> | null>(null);
  const [hovered, setHovered] = useState(false);
  const trackGeometry = useMemo(
    () => createRoundedPanelGeometry(width, TRACK_HEIGHT, 0.014),
    [width],
  );
  const hitGeometry = useMemo(() => new PlaneGeometry(width, HIT_HEIGHT), [width]);
  const knobGeometry = useMemo(
    () => createRoundedPanelGeometry(KNOB_SIZE, KNOB_SIZE, KNOB_SIZE * 0.5),
    [],
  );
  const normalizedValue = (value - min) / (max - min);
  const knobX = -width / 2 + Math.min(1, Math.max(0, normalizedValue)) * width;
  const labelX = -width / 2;
  const valueX = width / 2;
  const activeWidth = Math.max(0.001, knobX + width / 2);
  const activeGeometry = useMemo(
    () => createRoundedPanelGeometry(activeWidth, TRACK_HEIGHT, 0.014),
    [activeWidth],
  );

  function updateFromPointer(event: ThreeEvent<PointerEvent>) {
    const hitTarget = hitTargetRef.current;
    if (!hitTarget) {
      return;
    }

    event.stopPropagation();
    const localPoint = hitTarget.worldToLocal(event.point.clone());
    const normalized = Math.min(1, Math.max(0, (localPoint.x + width / 2) / width));
    const rawValue = min + normalized * (max - min);
    const steppedValue = Math.round(rawValue / step) * step;
    onChange(Number(steppedValue.toFixed(readStepPrecision(step))));
  }

  return (
    <group position={position}>
      <Text
        anchorX="left"
        anchorY="middle"
        color="#90a1b2"
        fontSize={0.017}
        {...XR_UI_TEXT_MATERIAL_PROPS}
        position={[labelX, 0.02, 0]}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        {label}
      </Text>
      <Text
        anchorX="right"
        anchorY="middle"
        color="#f3f5f7"
        fontSize={0.018}
        {...XR_UI_TEXT_MATERIAL_PROPS}
        position={[valueX, 0.02, 0]}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        {value.toFixed(2)}
      </Text>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: XR controller rays and R3F pointer events activate this Three.js slider, not DOM keyboard events. */}
      <mesh
        geometry={hitGeometry}
        position={[0, -0.02, 0]}
        onClick={updateFromPointer}
        onPointerDown={updateFromPointer}
        onPointerEnter={(event) => {
          event.stopPropagation();
          setHovered(true);
        }}
        onPointerLeave={() => setHovered(false)}
        onPointerMove={(event) => {
          if (event.buttons > 0) {
            updateFromPointer(event);
          }
        }}
        ref={hitTargetRef}
        renderOrder={XR_UI_RENDER_ORDER + 2}
      >
        <meshBasicMaterial depthTest={false} depthWrite={false} opacity={0} transparent />
      </mesh>
      <mesh
        geometry={trackGeometry}
        position={[0, -0.02, 0.002]}
        renderOrder={XR_UI_RENDER_ORDER + 2}
      >
        <meshBasicMaterial
          color={hovered ? "#233341" : "#121a22"}
          depthTest={false}
          depthWrite={false}
          opacity={0.98}
          transparent
        />
      </mesh>
      <mesh
        geometry={activeGeometry}
        position={[-width / 2 + activeWidth / 2, -0.02, 0.004]}
        renderOrder={XR_UI_RENDER_ORDER + 3}
      >
        <meshBasicMaterial
          color="#1f75bb"
          depthTest={false}
          depthWrite={false}
          opacity={0.94}
          transparent
        />
      </mesh>
      <mesh
        geometry={knobGeometry}
        position={[knobX, -0.02, 0.01]}
        renderOrder={XR_UI_RENDER_ORDER + 4}
      >
        <meshBasicMaterial
          color={hovered ? "#f4f7fa" : "#b8c5d1"}
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function readStepPrecision(step: number): number {
  const [, decimals = ""] = step.toString().split(".");
  return decimals.length;
}
