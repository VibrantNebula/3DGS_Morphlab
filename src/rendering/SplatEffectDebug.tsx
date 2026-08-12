import type { ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Euler, Quaternion, Vector3 } from "three";
import type { AudioReactivityState } from "../audio/audioReactiveTypes";
import { anchorOffsetToRadians } from "../sceneAnchor/sceneAnchorMath";
import type { SceneAnchorOffset } from "../sceneAnchor/sceneAnchorTypes";
import type {
  SplatEffectAxis,
  SplatEffectMode,
  SplatEffectsState,
} from "../splatEffects/splatEffectTypes";
import type { SceneDefinition } from "../types/scene";

export interface SplatEffectDebugProps {
  readonly anchorOffset: SceneAnchorOffset;
  readonly audioReactivity: AudioReactivityState;
  readonly scene: SceneDefinition | null;
  readonly splatEffects: SplatEffectsState;
}

const AXIS_LENGTH_METERS = 1.4;
const CENTER_RADIUS_METERS = 0.05;
const ROD_RADIUS_METERS = 0.006;

export function SplatEffectDebug({
  anchorOffset,
  audioReactivity,
  scene,
  splatEffects,
}: SplatEffectDebugProps) {
  const settings = splatEffects.settings;
  const twist = settings.twist;
  const fractal = settings.fractalBreathing;
  const volumetric = settings.volumetricKaleidoscope;
  const audio = audioReactivity.settings;
  const anchorRotation = anchorOffsetToRadians(anchorOffset);
  const anchorRotationEuler = useMemo(
    () =>
      new Euler(
        anchorRotation.pitchRadians,
        anchorRotation.yawRadians,
        anchorRotation.rollRadians,
        "YXZ",
      ),
    [anchorRotation.pitchRadians, anchorRotation.rollRadians, anchorRotation.yawRadians],
  );
  const sceneQuaternion = useMemo(() => {
    const [x, y, z, w] = scene?.transform.rotationQuaternion ?? [0, 0, 0, 1];
    return new Quaternion(x, y, z, w).normalize();
  }, [scene?.transform.rotationQuaternion]);
  const ringRotation = readRingRotation(twist.axis);
  const updateCenterAxis = (axis: Exclude<SplatEffectAxis, "xyz">, value: number) => {
    if (isFractalTessellationMode(settings.mode)) {
      splatEffects.setFractalBreathingValue(readCenterField(axis), value);
      return;
    }
    if (settings.mode === "twist") {
      splatEffects.setTwistValue(readCenterField(axis), value);
      return;
    }
    if (settings.mode === "volumetricKaleidoscope") {
      splatEffects.setVolumetricKaleidoscopeValue(readCenterField(axis), value);
    }
  };

  if (
    !scene ||
    !(
      (isFractalTessellationMode(settings.mode) && fractal.debugField) ||
      (settings.mode === "twist" && twist.debugField) ||
      (settings.mode === "volumetricKaleidoscope" && volumetric.debugField) ||
      audio.debugField
    )
  ) {
    return null;
  }

  return (
    <group
      name="MorphLab.SplatEffectDebug"
      position={[anchorOffset.xMeters, anchorOffset.yMeters, anchorOffset.zMeters]}
      rotation={anchorRotationEuler}
      scale={anchorOffset.sceneScale}
    >
      <group
        position={scene.transform.position}
        quaternion={sceneQuaternion}
        scale={scene.transform.uniformScale}
      >
        {isFractalTessellationMode(settings.mode) && fractal.debugField ? (
          <group position={[fractal.centerX, fractal.centerY, fractal.centerZ]}>
            <EffectCenterGizmo
              centerValues={[fractal.centerX, fractal.centerY, fractal.centerZ]}
              color="#8cff9b"
              onAxisDrag={updateCenterAxis}
              radius={fractal.radiusMeters}
            />
          </group>
        ) : null}
        {audio.debugField ? (
          <group position={[audio.centerX, audio.centerY, audio.centerZ]}>
            <EffectCenterGizmo
              centerValues={[audio.centerX, audio.centerY, audio.centerZ]}
              color="#5dc7ff"
              onAxisDrag={(axis, value) => audioReactivity.setSetting(readCenterField(axis), value)}
              radius={audio.radiusMeters}
            />
          </group>
        ) : null}
        {settings.mode === "twist" && twist.debugField ? (
          <group position={[twist.centerX, twist.centerY, twist.centerZ]}>
            <EffectCenterGizmo
              centerValues={[twist.centerX, twist.centerY, twist.centerZ]}
              color="#6df7ff"
              onAxisDrag={updateCenterAxis}
              radius={twist.influenceRadius}
            />
          </group>
        ) : null}
        {settings.mode === "twist"
          ? readEmitterOffsets(twist.axis, twist.emitterCount, twist.emitterRadius).map(
              (offset, index) => (
                <group
                  key={`${offset[0]}:${offset[1]}:${offset[2]}`}
                  position={[
                    twist.centerX + offset[0],
                    twist.centerY + offset[1],
                    twist.centerZ + offset[2],
                  ]}
                >
                  <TwistEmitterGizmo
                    axis={twist.axis}
                    influenceRadius={twist.influenceRadius}
                    primary={index === 0}
                    ringRotation={ringRotation}
                  />
                </group>
              ),
            )
          : null}
        {settings.mode === "volumetricKaleidoscope" ? (
          <group position={[volumetric.centerX, volumetric.centerY, volumetric.centerZ]}>
            <KaleidoscopeGizmo
              axis={volumetric.axis}
              centerValues={[volumetric.centerX, volumetric.centerY, volumetric.centerZ]}
              instanceCount={volumetric.instanceCount}
              onAxisDrag={updateCenterAxis}
              phaseDegrees={volumetric.phaseDegrees}
            />
          </group>
        ) : null}
      </group>
    </group>
  );
}

function EffectCenterGizmo({
  centerValues,
  color,
  onAxisDrag,
  radius,
}: {
  readonly centerValues: readonly [number, number, number];
  readonly color: string;
  readonly onAxisDrag: (axis: Exclude<SplatEffectAxis, "xyz">, value: number) => void;
  readonly radius: number;
}) {
  return (
    <>
      <DraggableAxisArrow
        axis="x"
        color="#ff5d73"
        onAxisDrag={onAxisDrag}
        startValue={centerValues[0]}
      />
      <DraggableAxisArrow
        axis="y"
        color="#8cff9b"
        onAxisDrag={onAxisDrag}
        startValue={centerValues[1]}
      />
      <DraggableAxisArrow
        axis="z"
        color="#5da8ff"
        onAxisDrag={onAxisDrag}
        startValue={centerValues[2]}
      />
      <mesh>
        <sphereGeometry args={[CENTER_RADIUS_METERS * 1.25, 12, 8]} />
        <meshBasicMaterial color="#ffffff" depthTest={false} depthWrite={false} transparent />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[Math.min(Math.max(radius * 0.05, 0.35), 1.2), 0.005, 8, 72]} />
        <meshBasicMaterial
          color={color}
          depthTest={false}
          depthWrite={false}
          opacity={0.72}
          transparent
        />
      </mesh>
    </>
  );
}

function KaleidoscopeGizmo({
  axis,
  centerValues,
  instanceCount,
  onAxisDrag,
  phaseDegrees,
}: {
  readonly axis: SplatEffectAxis;
  readonly centerValues: readonly [number, number, number];
  readonly instanceCount: number;
  readonly onAxisDrag: (axis: Exclude<SplatEffectAxis, "xyz">, value: number) => void;
  readonly phaseDegrees: number;
}) {
  const count = Math.max(1, Math.min(6, Math.round(instanceCount)));
  const phaseRadians = (phaseDegrees * Math.PI) / 180;
  const ringRotation = readRingRotation(axis);

  return (
    <>
      {axis === "xyz" ? (
        <>
          <DraggableAxisArrow
            axis="x"
            color="#ff5d73"
            onAxisDrag={onAxisDrag}
            startValue={centerValues[0]}
          />
          <DraggableAxisArrow
            axis="y"
            color="#8cff9b"
            onAxisDrag={onAxisDrag}
            startValue={centerValues[1]}
          />
          <DraggableAxisArrow
            axis="z"
            color="#5da8ff"
            onAxisDrag={onAxisDrag}
            startValue={centerValues[2]}
          />
        </>
      ) : (
        <>
          <DraggableAxisArrow
            axis={axis}
            color="#d77dff"
            onAxisDrag={onAxisDrag}
            startValue={readAxisTupleValue(axis, centerValues)}
          />
          <CrossRods axis={axis} />
        </>
      )}
      <mesh>
        <sphereGeometry args={[CENTER_RADIUS_METERS * 1.15, 12, 8]} />
        <meshBasicMaterial
          color="#ffffff"
          depthTest={false}
          depthWrite={false}
          opacity={0.92}
          transparent
        />
      </mesh>
      <mesh rotation={ringRotation}>
        <torusGeometry args={[0.72, 0.006, 8, 72]} />
        <meshBasicMaterial
          color="#d77dff"
          depthTest={false}
          depthWrite={false}
          opacity={0.78}
          transparent
        />
      </mesh>
      {Array.from({ length: count }, (_, sectorIndex) => ({
        id: `sector-${axis}-${count}-${sectorIndex}`,
        sectorIndex,
      })).map((sector) => (
        <SectorSpoke
          axis={axis}
          index={sector.sectorIndex}
          key={sector.id}
          phaseRadians={phaseRadians}
          sectorCount={count}
        />
      ))}
    </>
  );
}

function SectorSpoke({
  axis,
  index,
  phaseRadians,
  sectorCount,
}: {
  readonly axis: SplatEffectAxis;
  readonly index: number;
  readonly phaseRadians: number;
  readonly sectorCount: number;
}) {
  const sectorAngle = (Math.PI * 2 * index) / sectorCount + phaseRadians;
  return (
    <group rotation={readSectorSpokeRotation(axis, sectorAngle)}>
      <mesh position={[0, 0, 0.36]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[ROD_RADIUS_METERS, ROD_RADIUS_METERS, 0.72, 8]} />
        <meshBasicMaterial
          color={index % 2 === 0 ? "#d77dff" : "#ffdd66"}
          depthTest={false}
          depthWrite={false}
          opacity={0.78}
          transparent
        />
      </mesh>
    </group>
  );
}

function TwistEmitterGizmo({
  axis,
  influenceRadius,
  primary,
  ringRotation,
}: {
  readonly axis: SplatEffectAxis;
  readonly influenceRadius: number;
  readonly primary: boolean;
  readonly ringRotation: [number, number, number];
}) {
  return (
    <>
      {axis === "xyz" ? (
        <>
          <DebugRod axis="x" color="#6df7ff" length={AXIS_LENGTH_METERS * 0.72} />
          <DebugRod axis="y" color="#6df7ff" length={AXIS_LENGTH_METERS * 0.72} />
          <DebugRod axis="z" color="#6df7ff" length={AXIS_LENGTH_METERS * 0.72} />
        </>
      ) : (
        <>
          <DebugRod axis={axis} color="#6df7ff" length={AXIS_LENGTH_METERS} />
          <CrossRods axis={axis} />
        </>
      )}
      <mesh>
        <sphereGeometry
          args={[primary ? CENTER_RADIUS_METERS : CENTER_RADIUS_METERS * 0.72, 12, 8]}
        />
        <meshBasicMaterial
          color={primary ? "#ffffff" : "#b7f7ff"}
          depthTest={false}
          depthWrite={false}
          opacity={primary ? 0.92 : 0.72}
          transparent
        />
      </mesh>
      <mesh rotation={ringRotation}>
        <torusGeometry args={[Math.max(0.05, influenceRadius), 0.006, 8, 48]} />
        <meshBasicMaterial
          color="#6df7ff"
          depthTest={false}
          depthWrite={false}
          opacity={primary ? 0.82 : 0.52}
          transparent
        />
      </mesh>
    </>
  );
}

function CrossRods({ axis }: { readonly axis: Exclude<SplatEffectAxis, "xyz"> }) {
  const axes =
    axis === "x"
      ? (["y", "z"] as const)
      : axis === "y"
        ? (["x", "z"] as const)
        : (["x", "y"] as const);
  return (
    <>
      {axes.map((crossAxis) => (
        <DebugRod axis={crossAxis} color="#ffdd66" key={crossAxis} length={0.44} />
      ))}
    </>
  );
}

function DraggableAxisArrow({
  axis,
  color,
  onAxisDrag,
  startValue,
}: {
  readonly axis: Exclude<SplatEffectAxis, "xyz">;
  readonly color: string;
  readonly onAxisDrag: (axis: Exclude<SplatEffectAxis, "xyz">, value: number) => void;
  readonly startValue: number;
}) {
  const dragRef = useRef<AxisDragState | null>(null);
  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    dragRef.current = {
      axis,
      startPoint: event.point.clone(),
      startValue,
    };
  };
  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    const drag = dragRef.current;
    if (!drag || drag.axis !== axis) {
      return;
    }

    event.stopPropagation();
    const deltaMeters = event.point.clone().sub(drag.startPoint).dot(readWorldAxis(axis));
    onAxisDrag(axis, drag.startValue + deltaMeters);
  };
  const handlePointerEnd = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    dragRef.current = null;
  };

  return (
    <group
      onPointerCancel={handlePointerEnd}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerEnd}
      onPointerUp={handlePointerEnd}
      rotation={readRodRotation(axis)}
    >
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[ROD_RADIUS_METERS, ROD_RADIUS_METERS, 0.56, 8]} />
        <meshBasicMaterial
          color={color}
          depthTest={false}
          depthWrite={false}
          opacity={0.92}
          transparent
        />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <coneGeometry args={[0.028, 0.08, 12]} />
        <meshBasicMaterial
          color={color}
          depthTest={false}
          depthWrite={false}
          opacity={0.92}
          transparent
        />
      </mesh>
    </group>
  );
}

function DebugRod({
  axis,
  color,
  length,
}: {
  readonly axis: Exclude<SplatEffectAxis, "xyz">;
  readonly color: string;
  readonly length: number;
}) {
  return (
    <mesh rotation={readRodRotation(axis)}>
      <cylinderGeometry args={[ROD_RADIUS_METERS, ROD_RADIUS_METERS, length, 8]} />
      <meshBasicMaterial
        color={color}
        depthTest={false}
        depthWrite={false}
        opacity={0.9}
        transparent
      />
    </mesh>
  );
}

function readRodRotation(axis: Exclude<SplatEffectAxis, "xyz">): [number, number, number] {
  if (axis === "x") {
    return [0, 0, Math.PI / 2];
  }
  if (axis === "z") {
    return [Math.PI / 2, 0, 0];
  }
  return [0, 0, 0];
}

function readRingRotation(axis: SplatEffectAxis): [number, number, number] {
  if (axis === "x") {
    return [0, Math.PI / 2, 0];
  }
  if (axis === "y") {
    return [Math.PI / 2, 0, 0];
  }
  return [0, 0, 0];
}

function readSectorSpokeRotation(axis: SplatEffectAxis, angle: number): [number, number, number] {
  if (axis === "x") {
    return [angle, Math.PI / 2, 0];
  }
  if (axis === "z") {
    return [Math.PI / 2, 0, angle];
  }
  if (axis === "xyz") {
    return [angle * 0.5, angle, angle * 0.75];
  }
  return [0, angle, 0];
}

function readEmitterOffsets(
  axis: SplatEffectAxis,
  emitterCount: number,
  emitterRadius: number,
): [number, number, number][] {
  const count = Math.max(1, Math.min(6, Math.round(emitterCount)));
  if (count === 1 || emitterRadius <= 0) {
    return [[0, 0, 0]];
  }

  return Array.from({ length: count }, (_, index) => {
    const angle = (Math.PI * 2 * index) / count;
    const x = Math.cos(angle) * emitterRadius;
    const y = Math.sin(angle) * emitterRadius;
    if (axis === "x") {
      return [0, x, y];
    }
    if (axis === "y") {
      return [x, 0, y];
    }
    return [x, y, 0];
  });
}

function isFractalTessellationMode(mode: SplatEffectMode): boolean {
  return (
    mode !== "off" &&
    mode !== "screenKaleidoscope" &&
    mode !== "twist" &&
    mode !== "volumetricKaleidoscope"
  );
}

type CenterFieldName = "centerX" | "centerY" | "centerZ";

interface AxisDragState {
  readonly axis: Exclude<SplatEffectAxis, "xyz">;
  readonly startPoint: Vector3;
  readonly startValue: number;
}

function readCenterField(axis: Exclude<SplatEffectAxis, "xyz">): CenterFieldName {
  if (axis === "x") {
    return "centerX";
  }
  if (axis === "y") {
    return "centerY";
  }
  return "centerZ";
}

function readAxisTupleValue(
  axis: Exclude<SplatEffectAxis, "xyz">,
  values: readonly [number, number, number],
): number {
  if (axis === "x") {
    return values[0];
  }
  if (axis === "y") {
    return values[1];
  }
  return values[2];
}

function readWorldAxis(axis: Exclude<SplatEffectAxis, "xyz">): Vector3 {
  if (axis === "x") {
    return new Vector3(1, 0, 0);
  }
  if (axis === "y") {
    return new Vector3(0, 1, 0);
  }
  return new Vector3(0, 0, 1);
}
