import { type ThreeEvent, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BufferGeometry,
  type Camera,
  Euler,
  Line,
  LineBasicMaterial,
  MathUtils,
  PerspectiveCamera,
  Quaternion,
  Vector3,
  type Vector3Tuple,
} from "three";
import { directionFromYawPitch, interpolateCameraPath } from "./cameraPathMath";
import {
  type CameraSceneRotationAxis,
  type CameraSceneTransformAxis,
  applyCameraKeyframeDragDelta,
  readFirstPersonHiddenKeyframes,
} from "./cameraPathSceneEditorMath";
import type { CameraKeyframe } from "./cameraPathTypes";
import type { CameraPathRecorderState } from "./useCameraPathRecorder";

export function CameraPathSceneEditor({
  cameraPathRecorder,
}: {
  readonly cameraPathRecorder: CameraPathRecorderState;
}) {
  const { camera } = useThree();
  const keyframes = cameraPathRecorder.keyframes;
  const selectedId = cameraPathRecorder.selectedKeyframeId;
  const playheadFrame = interpolateCameraPath(
    keyframes,
    cameraPathRecorder.playheadTimeSeconds,
    cameraPathRecorder.pathSmoothness,
  );
  const sortedKeyframes = useMemo(
    () => [...keyframes].sort((left, right) => left.timeSeconds - right.timeSeconds),
    [keyframes],
  );
  const firstPersonHiddenKeyframes = useMemo(
    () =>
      cameraPathRecorder.editorViewMode === "firstPerson"
        ? readFirstPersonHiddenKeyframes(sortedKeyframes, cameraPathRecorder.playheadTimeSeconds)
        : new Set<string>(),
    [cameraPathRecorder.editorViewMode, cameraPathRecorder.playheadTimeSeconds, sortedKeyframes],
  );
  const firstPersonGuides = cameraPathRecorder.editorViewMode === "firstPerson";

  useEffect(() => {
    if (cameraPathRecorder.editorViewMode !== "overview" || keyframes.length === 0) {
      return;
    }
    applyOverviewCamera(camera, keyframes);
  }, [camera, cameraPathRecorder.editorViewMode, keyframes]);

  if (
    !cameraPathRecorder.isCinematicMode ||
    !cameraPathRecorder.outputSettings.guides.enabled ||
    keyframes.length === 0
  ) {
    return null;
  }

  return (
    <group name="MorphLab.CameraPathSceneEditor">
      <PathSegments
        durationSeconds={cameraPathRecorder.durationSeconds}
        keyframes={sortedKeyframes}
        muted={firstPersonGuides}
        pathSmoothness={cameraPathRecorder.pathSmoothness}
      />
      {sortedKeyframes.map((keyframe, index) => {
        if (firstPersonHiddenKeyframes.has(keyframe.id)) {
          return null;
        }
        const selected = keyframe.id === selectedId;
        const position = vectorFromCameraPosition(keyframe);
        return (
          <group key={keyframe.id}>
            <CameraMarker
              index={index}
              keyframe={keyframe}
              muted={firstPersonGuides}
              onClick={(event) => {
                event.stopPropagation();
                cameraPathRecorder.setSelectedKeyframeId(keyframe.id);
                cameraPathRecorder.setPlayheadTimeSeconds(keyframe.timeSeconds);
              }}
              selected={selected}
            />
            <DirectionLine keyframe={keyframe} muted={firstPersonGuides} selected={selected} />
            <CameraFrustum keyframe={keyframe} muted={firstPersonGuides} selected={selected} />
            <CameraIndexLabel muted={firstPersonGuides} position={position} value={index + 1} />
            {selected && cameraPathRecorder.editorViewMode === "overview" ? (
              <SelectedKeyframeWidget
                keyframe={keyframe}
                setKeyframeValues={cameraPathRecorder.setKeyframeValues}
              />
            ) : null}
          </group>
        );
      })}
      {playheadFrame && !firstPersonGuides ? (
        <mesh
          name="MorphLab.CameraPathPlayhead"
          position={[playheadFrame.position.x, playheadFrame.position.y, playheadFrame.position.z]}
        >
          <boxGeometry args={[0.18, 0.18, 0.18]} />
          <meshBasicMaterial color="#fb7185" depthTest={false} transparent opacity={0.92} />
        </mesh>
      ) : null}
    </group>
  );
}

function PathSegments({
  durationSeconds,
  keyframes,
  muted,
  pathSmoothness,
}: {
  readonly durationSeconds: number;
  readonly keyframes: readonly CameraKeyframe[];
  readonly muted: boolean;
  readonly pathSmoothness: number;
}) {
  if (keyframes.length < 2) {
    return null;
  }
  const sampleCount = Math.min(120, Math.max(16, Math.ceil(durationSeconds * 10)));
  const samples = Array.from({ length: sampleCount + 1 }, (_, index) => {
    const progress = index / sampleCount;
    return interpolateCameraPath(keyframes, durationSeconds * progress, pathSmoothness);
  }).filter((sample): sample is NonNullable<typeof sample> => sample !== null);
  if (samples.length < 2) {
    return null;
  }
  return (
    <>
      {samples.slice(0, -1).map((sample, index) => {
        const next = samples[index + 1];
        if (!next) {
          return null;
        }
        return (
          <PathSegment
            index={index}
            key={`${index}-${sample.position.x}-${next.position.x}`}
            muted={muted}
            segmentCount={samples.length - 1}
            start={sample}
            end={next}
          />
        );
      })}
    </>
  );
}

function PathSegment({
  end,
  index,
  muted,
  segmentCount,
  start,
}: {
  readonly end: { readonly position: CameraKeyframe["position"] };
  readonly index: number;
  readonly muted: boolean;
  readonly segmentCount: number;
  readonly start: { readonly position: CameraKeyframe["position"] };
}) {
  const geometry = useMemo(
    () =>
      new BufferGeometry().setFromPoints([
        vectorFromCameraPosition(start),
        vectorFromCameraPosition(end),
      ]),
    [end, start],
  );
  const line = useMemo(
    () =>
      new Line(
        geometry,
        new LineBasicMaterial({
          color: readPathGreyscale(index, segmentCount),
          depthTest: false,
          opacity: muted ? 0.3 : 0.9,
          transparent: true,
        }),
      ),
    [geometry, index, muted, segmentCount],
  );
  useEffect(
    () => () => {
      line.geometry.dispose();
      if (line.material instanceof LineBasicMaterial) {
        line.material.dispose();
      }
    },
    [line],
  );
  return <primitive object={line} renderOrder={8_900} />;
}

function CameraMarker({
  index,
  keyframe,
  muted,
  onClick,
  selected,
}: {
  readonly index: number;
  readonly keyframe: CameraKeyframe;
  readonly muted: boolean;
  readonly onClick: (event: ThreeEvent<MouseEvent>) => void;
  readonly selected: boolean;
}) {
  const position = vectorFromCameraPosition(keyframe);
  const rotation = cameraRotationFromKeyframe(keyframe);
  const tone = readPathGreyscale(index, 6);
  const scale = selected ? 1.16 : 1;
  return (
    <group
      name={`MorphLab.CameraPathCameraMarker.${index + 1}`}
      position={[position.x, position.y, position.z]}
      rotation={rotation}
      scale={scale}
    >
      {/* Three ray events do not expose DOM keyboard semantics. */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: selectable 3D scene control */}
      <mesh onClick={onClick}>
        <boxGeometry args={[0.34, 0.24, 0.22]} />
        <meshBasicMaterial
          color={selected ? "#ffffff" : tone}
          depthTest={false}
          transparent
          opacity={muted ? 0.28 : selected ? 1 : 0.92}
        />
      </mesh>
      <mesh position={[0, 0.15, -0.01]}>
        <boxGeometry args={[0.16, 0.08, 0.14]} />
        <meshBasicMaterial
          color="#d4d4d8"
          depthTest={false}
          transparent
          opacity={muted ? 0.24 : 1}
        />
      </mesh>
      <mesh position={[0, 0, -0.17]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.1, 0.125, 0.18, 24]} />
        <meshBasicMaterial
          color={selected ? "#f8fafc" : "#a3a3a3"}
          depthTest={false}
          transparent
          opacity={muted ? 0.28 : 0.98}
        />
      </mesh>
      <mesh position={[0, 0, -0.27]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.086, 24]} />
        <meshBasicMaterial
          color="#111827"
          depthTest={false}
          transparent
          opacity={muted ? 0.3 : 0.96}
        />
      </mesh>
      <mesh position={[-0.12, 0.15, -0.01]}>
        <boxGeometry args={[0.055, 0.055, 0.1]} />
        <meshBasicMaterial
          color="#737373"
          depthTest={false}
          transparent
          opacity={muted ? 0.24 : 1}
        />
      </mesh>
    </group>
  );
}

function SelectedKeyframeWidget({
  keyframe,
  setKeyframeValues,
}: {
  readonly keyframe: CameraKeyframe;
  readonly setKeyframeValues: CameraPathRecorderState["setKeyframeValues"];
}) {
  const { camera, gl, size } = useThree();
  const [activeAxis, setActiveAxis] = useState<
    CameraSceneRotationAxis | CameraSceneTransformAxis | null
  >(null);
  const [hoveredAxis, setHoveredAxis] = useState<
    CameraSceneRotationAxis | CameraSceneTransformAxis | null
  >(null);
  const dragRef = useRef<{
    readonly axis: CameraSceneRotationAxis | CameraSceneTransformAxis;
    readonly keyframe: CameraKeyframe;
    readonly pointerId: number;
    readonly screenAxisX: number;
    readonly screenAxisY: number;
    readonly startX: number;
    readonly startY: number;
  } | null>(null);

  useEffect(() => {
    gl.domElement.style.cursor = activeAxis ? "grabbing" : hoveredAxis ? "grab" : "";
    return () => {
      gl.domElement.style.cursor = "";
    };
  }, [activeAxis, gl, hoveredAxis]);

  useEffect(() => {
    if (!activeAxis) {
      return;
    }
    const continueDrag = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) {
        return;
      }
      const deltaPixels =
        (event.clientX - drag.startX) * drag.screenAxisX +
        (event.clientY - drag.startY) * drag.screenAxisY;
      setKeyframeValues(
        drag.keyframe.id,
        applyCameraKeyframeDragDelta({
          axis: drag.axis,
          deltaPixels,
          keyframe: drag.keyframe,
        }),
      );
    };
    const finishDrag = () => {
      dragRef.current = null;
      setActiveAxis(null);
    };
    window.addEventListener("blur", finishDrag);
    window.addEventListener("pointercancel", finishDrag, true);
    window.addEventListener("pointermove", continueDrag, true);
    window.addEventListener("pointerup", finishDrag, true);
    return () => {
      window.removeEventListener("blur", finishDrag);
      window.removeEventListener("pointercancel", finishDrag, true);
      window.removeEventListener("pointermove", continueDrag, true);
      window.removeEventListener("pointerup", finishDrag, true);
    };
  }, [activeAxis, setKeyframeValues]);

  const startDrag =
    (axis: CameraSceneRotationAxis | CameraSceneTransformAxis) =>
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      event.nativeEvent.preventDefault();
      const screenAxis = readHandleScreenAxis(axis, keyframe, camera, size.width, size.height);
      dragRef.current = {
        axis,
        keyframe,
        pointerId: event.pointerId,
        screenAxisX: screenAxis.x,
        screenAxisY: screenAxis.y,
        startX: event.clientX,
        startY: event.clientY,
      };
      setActiveAxis(axis);
      const eventTarget = event.target;
      if (isPointerCaptureTarget(eventTarget)) {
        eventTarget.setPointerCapture(event.pointerId);
      }
    };
  const continueSceneDrag = (event: ThreeEvent<PointerEvent>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    const deltaPixels =
      (event.clientX - drag.startX) * drag.screenAxisX +
      (event.clientY - drag.startY) * drag.screenAxisY;
    setKeyframeValues(
      drag.keyframe.id,
      applyCameraKeyframeDragDelta({
        axis: drag.axis,
        deltaPixels,
        keyframe: drag.keyframe,
      }),
    );
  };
  const setHover = (axis: CameraSceneRotationAxis | CameraSceneTransformAxis | null) =>
    setHoveredAxis(axis);

  return (
    <group
      name="MorphLab.CameraPathSelectedKeyframeWidget"
      position={[keyframe.position.x, keyframe.position.y, keyframe.position.z]}
    >
      <PositionHandle
        active={activeAxis === "x"}
        axis="x"
        color="#fb7185"
        direction={[1, 0, 0]}
        hovered={hoveredAxis === "x"}
        onDrag={continueSceneDrag}
        onDragStart={startDrag("x")}
        onHover={setHover}
      />
      <PositionHandle
        active={activeAxis === "y"}
        axis="y"
        color="#86efac"
        direction={[0, 1, 0]}
        hovered={hoveredAxis === "y"}
        onDrag={continueSceneDrag}
        onDragStart={startDrag("y")}
        onHover={setHover}
      />
      <PositionHandle
        active={activeAxis === "z"}
        axis="z"
        color="#60a5fa"
        direction={[0, 0, 1]}
        hovered={hoveredAxis === "z"}
        onDrag={continueSceneDrag}
        onDragStart={startDrag("z")}
        onHover={setHover}
      />
      <RotationHandle
        active={activeAxis === "yawDegrees"}
        axis="yawDegrees"
        color="#fde047"
        hovered={hoveredAxis === "yawDegrees"}
        onDrag={continueSceneDrag}
        rotation={[Math.PI / 2, 0, 0]}
        onDragStart={startDrag("yawDegrees")}
        onHover={setHover}
      />
      <RotationHandle
        active={activeAxis === "pitchDegrees"}
        axis="pitchDegrees"
        color="#c084fc"
        hovered={hoveredAxis === "pitchDegrees"}
        onDrag={continueSceneDrag}
        rotation={[0, Math.PI / 2, 0]}
        onDragStart={startDrag("pitchDegrees")}
        onHover={setHover}
      />
      <RotationHandle
        active={activeAxis === "rollDegrees"}
        axis="rollDegrees"
        color="#f97316"
        hovered={hoveredAxis === "rollDegrees"}
        onDrag={continueSceneDrag}
        rotation={[0, 0, 0]}
        onDragStart={startDrag("rollDegrees")}
        onHover={setHover}
      />
    </group>
  );
}

function PositionHandle({
  active,
  axis,
  color,
  direction,
  hovered,
  onDrag,
  onDragStart,
  onHover,
}: {
  readonly active: boolean;
  readonly axis: CameraSceneTransformAxis;
  readonly color: string;
  readonly direction: Vector3Tuple;
  readonly hovered: boolean;
  readonly onDrag: (event: ThreeEvent<PointerEvent>) => void;
  readonly onDragStart: (event: ThreeEvent<PointerEvent>) => void;
  readonly onHover: (axis: CameraSceneRotationAxis | CameraSceneTransformAxis | null) => void;
}) {
  const quaternion = useMemo(
    () =>
      new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        new Vector3(...direction).normalize(),
      ),
    [direction],
  );
  const opacity = active || hovered ? 1 : 0.5;
  return (
    <group
      name={`MorphLab.CameraPathPositionHandle.${axis}`}
      onPointerDown={onDragStart}
      onPointerMove={onDrag}
      onPointerOut={() => !active && onHover(null)}
      onPointerOver={(event) => {
        event.stopPropagation();
        onHover(axis);
      }}
      quaternion={quaternion}
    >
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.84, 10]} />
        <meshBasicMaterial color={color} depthTest={false} transparent opacity={opacity} />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <coneGeometry args={[0.16, 0.28, 12]} />
        <meshBasicMaterial color={color} depthTest={false} transparent opacity={opacity} />
      </mesh>
    </group>
  );
}

function RotationHandle({
  active,
  axis,
  color,
  hovered,
  onDrag,
  onDragStart,
  onHover,
  rotation,
}: {
  readonly active: boolean;
  readonly axis: CameraSceneRotationAxis;
  readonly color: string;
  readonly hovered: boolean;
  readonly onDrag: (event: ThreeEvent<PointerEvent>) => void;
  readonly onDragStart: (event: ThreeEvent<PointerEvent>) => void;
  readonly onHover: (axis: CameraSceneRotationAxis | CameraSceneTransformAxis | null) => void;
  readonly rotation: Vector3Tuple;
}) {
  const opacity = active || hovered ? 1 : 0.46;
  return (
    <group name={`MorphLab.CameraPathRotationHandle.${axis}`} rotation={rotation}>
      <mesh raycast={() => null}>
        <torusGeometry args={[0.82, active || hovered ? 0.035 : 0.022, 10, 64]} />
        <meshBasicMaterial color={color} depthTest={false} transparent opacity={opacity} />
      </mesh>
      <mesh
        onPointerDown={onDragStart}
        onPointerMove={onDrag}
        onPointerOut={() => !active && onHover(null)}
        onPointerOver={(event) => {
          event.stopPropagation();
          onHover(axis);
        }}
      >
        <torusGeometry args={[0.82, 0.09, 8, 48]} />
        <meshBasicMaterial depthTest={false} transparent opacity={0.001} />
      </mesh>
    </group>
  );
}

function isPointerCaptureTarget(value: EventTarget | null): value is EventTarget & {
  readonly setPointerCapture: (pointerId: number) => void;
} {
  return Boolean(
    value &&
      "setPointerCapture" in value &&
      typeof (value as { readonly setPointerCapture?: unknown }).setPointerCapture === "function",
  );
}

function readHandleScreenAxis(
  axis: CameraSceneRotationAxis | CameraSceneTransformAxis,
  keyframe: CameraKeyframe,
  camera: Camera,
  viewportWidth: number,
  viewportHeight: number,
): { readonly x: number; readonly y: number } {
  if (axis === "yawDegrees" || axis === "rollDegrees") {
    return { x: 1, y: 0 };
  }
  if (axis === "pitchDegrees") {
    return { x: 0, y: -1 };
  }

  const origin = vectorFromCameraPosition(keyframe).project(camera);
  const worldAxis =
    axis === "x"
      ? new Vector3(1, 0, 0)
      : axis === "y"
        ? new Vector3(0, 1, 0)
        : new Vector3(0, 0, 1);
  const projectedEnd = vectorFromCameraPosition(keyframe).add(worldAxis).project(camera);
  const screenX = (projectedEnd.x - origin.x) * viewportWidth * 0.5;
  const screenY = (origin.y - projectedEnd.y) * viewportHeight * 0.5;
  const length = Math.hypot(screenX, screenY);
  if (length < 0.001) {
    return axis === "y" ? { x: 0, y: -1 } : { x: 1, y: 0 };
  }
  return { x: screenX / length, y: screenY / length };
}

function cameraRotationFromKeyframe(keyframe: CameraKeyframe): Euler {
  return new Euler(
    MathUtils.degToRad(keyframe.pitchDegrees),
    -MathUtils.degToRad(keyframe.yawDegrees),
    MathUtils.degToRad(keyframe.rollDegrees),
    "YXZ",
  );
}

function CameraFrustum({
  keyframe,
  muted,
  selected,
}: {
  readonly keyframe: CameraKeyframe;
  readonly muted: boolean;
  readonly selected: boolean;
}) {
  const geometry = useMemo(() => {
    const origin = vectorFromCameraPosition(keyframe);
    const forward = new Vector3(
      directionFromYawPitch(keyframe.yawDegrees, keyframe.pitchDegrees).x,
      directionFromYawPitch(keyframe.yawDegrees, keyframe.pitchDegrees).y,
      directionFromYawPitch(keyframe.yawDegrees, keyframe.pitchDegrees).z,
    );
    const center = origin.clone().add(forward.multiplyScalar(0.42));
    const points = [
      origin,
      center.clone().add(new Vector3(-0.18, -0.12, 0)),
      origin,
      center.clone().add(new Vector3(0.18, -0.12, 0)),
      origin,
      center.clone().add(new Vector3(0.18, 0.12, 0)),
      origin,
      center.clone().add(new Vector3(-0.18, 0.12, 0)),
    ];
    return new BufferGeometry().setFromPoints(points);
  }, [keyframe]);
  const line = useMemo(
    () =>
      new Line(
        geometry,
        new LineBasicMaterial({
          color: selected ? "#fef08a" : "#bae6fd",
          depthTest: false,
          transparent: true,
          opacity: muted ? 0.22 : selected ? 0.95 : 0.54,
        }),
      ),
    [geometry, muted, selected],
  );
  useEffect(
    () => () => {
      line.geometry.dispose();
      if (line.material instanceof LineBasicMaterial) {
        line.material.dispose();
      }
    },
    [line],
  );
  return <primitive object={line} renderOrder={9_000} />;
}

function DirectionLine({
  keyframe,
  muted,
  selected,
}: {
  readonly keyframe: CameraKeyframe;
  readonly muted: boolean;
  readonly selected: boolean;
}) {
  const geometry = useMemo(() => {
    const start = vectorFromCameraPosition(keyframe);
    const direction = directionFromYawPitch(keyframe.yawDegrees, keyframe.pitchDegrees);
    const end = start
      .clone()
      .add(new Vector3(direction.x, direction.y, direction.z).multiplyScalar(5));
    return createLineGeometry(start, end);
  }, [keyframe]);
  const line = useMemo(
    () =>
      new Line(
        geometry,
        new LineBasicMaterial({
          color: "#93c5fd",
          depthTest: false,
          opacity: muted ? 0.24 : 1,
          transparent: true,
        }),
      ),
    [geometry, muted],
  );
  useEffect(() => {
    if (line.material instanceof LineBasicMaterial) {
      line.material.color.set(selected ? "#facc15" : "#93c5fd");
    }
  }, [line, selected]);
  useEffect(
    () => () => {
      line.geometry.dispose();
      if (line.material instanceof LineBasicMaterial) {
        line.material.dispose();
      }
    },
    [line],
  );
  return <primitive object={line} renderOrder={9_000} />;
}

function CameraIndexLabel({
  muted,
  position,
  value,
}: {
  readonly muted: boolean;
  readonly position: Vector3;
  readonly value: number;
}) {
  return (
    <mesh position={[position.x, position.y + 0.24, position.z]}>
      <planeGeometry args={[0.18, 0.18]} />
      <meshBasicMaterial
        color={value % 2 === 0 ? "#bae6fd" : "#fef08a"}
        depthTest={false}
        transparent
        opacity={muted ? 0.34 : 1}
      />
    </mesh>
  );
}

function vectorFromCameraPosition(keyframe: {
  readonly position: CameraKeyframe["position"];
}): Vector3 {
  return new Vector3(keyframe.position.x, keyframe.position.y, keyframe.position.z);
}

function createLineGeometry(start: Vector3, end: Vector3, maxLength = 1.8): BufferGeometry {
  const direction = end.clone().sub(start);
  const length = Math.max(0.5, Math.min(maxLength, direction.length()));
  return new BufferGeometry().setFromPoints([
    start,
    start.clone().add(direction.normalize().multiplyScalar(length)),
  ]);
}

function readPathGreyscale(index: number, segmentCount: number): string {
  const progress = segmentCount <= 1 ? 1 : index / (segmentCount - 1);
  const value = Math.round(MathUtils.lerp(36, 244, progress));
  const channel = value.toString(16).padStart(2, "0");
  return `#${channel}${channel}${channel}`;
}

function applyOverviewCamera(camera: Camera, keyframes: readonly CameraKeyframe[]) {
  if (!(camera instanceof PerspectiveCamera)) {
    return;
  }
  const points = keyframes.map((keyframe) => vectorFromCameraPosition(keyframe));
  const center = points
    .reduce((sum, point) => sum.add(point), new Vector3())
    .multiplyScalar(1 / points.length);
  const radius = Math.max(2, ...points.map((point) => point.distanceTo(center)));
  camera.position.set(
    center.x + radius * 1.45,
    center.y + radius * 0.9 + 1.4,
    center.z + radius * 1.45,
  );
  camera.lookAt(center);
  camera.fov = 58;
  camera.updateProjectionMatrix();
}
