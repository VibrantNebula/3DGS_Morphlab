import { type ThreeEvent, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  type Camera,
  Line,
  LineBasicMaterial,
  MathUtils,
  PerspectiveCamera,
  Vector3,
  type Vector3Tuple,
} from "three";
import { directionFromYawPitch, interpolateCameraPath } from "./cameraPathMath";
import {
  type CameraSceneRotationAxis,
  type CameraSceneTransformAxis,
  applyCameraKeyframeDragDelta,
  nudgeCameraKeyframePosition,
  nudgeCameraKeyframeRotation,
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
              onClick={(event) => {
                event.stopPropagation();
                cameraPathRecorder.setSelectedKeyframeId(keyframe.id);
                cameraPathRecorder.setPlayheadTimeSeconds(keyframe.timeSeconds);
              }}
              selected={selected}
            />
            <DirectionLine keyframe={keyframe} selected={selected} />
            <CameraFrustum keyframe={keyframe} selected={selected} />
            <CameraIndexLabel position={position} value={index + 1} />
            {selected && cameraPathRecorder.editorViewMode === "overview" ? (
              <SelectedKeyframeWidget
                keyframe={keyframe}
                setKeyframeValues={cameraPathRecorder.setKeyframeValues}
              />
            ) : null}
          </group>
        );
      })}
      {playheadFrame ? (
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
  pathSmoothness,
}: {
  readonly durationSeconds: number;
  readonly keyframes: readonly CameraKeyframe[];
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
  segmentCount,
  start,
}: {
  readonly end: { readonly position: CameraKeyframe["position"] };
  readonly index: number;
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
          opacity: 0.9,
          transparent: true,
        }),
      ),
    [geometry, index, segmentCount],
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

function readFirstPersonHiddenKeyframes(
  keyframes: readonly CameraKeyframe[],
  timeSeconds: number,
): Set<string> {
  const hidden = new Set<string>();
  if (keyframes.length === 0) {
    return hidden;
  }

  const nextIndex = keyframes.findIndex((keyframe) => keyframe.timeSeconds > timeSeconds + 0.0001);
  if (nextIndex <= 0) {
    hidden.add(keyframes[0]?.id ?? "");
    return hidden;
  }
  if (nextIndex === -1) {
    hidden.add(keyframes[keyframes.length - 1]?.id ?? "");
    return hidden;
  }

  hidden.add(keyframes[nextIndex - 1]?.id ?? "");
  hidden.add(keyframes[nextIndex]?.id ?? "");
  hidden.delete("");
  return hidden;
}

function CameraMarker({
  index,
  keyframe,
  onClick,
  selected,
}: {
  readonly index: number;
  readonly keyframe: CameraKeyframe;
  readonly onClick: (event: ThreeEvent<MouseEvent>) => void;
  readonly selected: boolean;
}) {
  const position = vectorFromCameraPosition(keyframe);
  const direction = directionFromYawPitch(keyframe.yawDegrees, keyframe.pitchDegrees);
  const lensPosition = new Vector3(direction.x, direction.y, direction.z).multiplyScalar(0.2);
  const tone = readPathGreyscale(index, 6);
  return (
    <group
      name={`MorphLab.CameraPathCameraMarker.${index + 1}`}
      position={[position.x, position.y, position.z]}
    >
      {/* Three ray events do not expose DOM keyboard semantics. */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: selectable 3D scene control */}
      <mesh onClick={onClick}>
        <boxGeometry
          args={[selected ? 0.28 : 0.22, selected ? 0.2 : 0.16, selected ? 0.18 : 0.14]}
        />
        <meshBasicMaterial
          color={selected ? "#ffffff" : tone}
          depthTest={false}
          transparent
          opacity={selected ? 0.98 : 0.86}
        />
      </mesh>
      <mesh position={[lensPosition.x, lensPosition.y, lensPosition.z]}>
        <sphereGeometry args={[selected ? 0.09 : 0.07, 16, 10]} />
        <meshBasicMaterial
          color={selected ? "#f8fafc" : "#d4d4d8"}
          depthTest={false}
          transparent
          opacity={0.94}
        />
      </mesh>
      <mesh>
        <torusGeometry args={[selected ? 0.18 : 0.145, 0.012, 8, 36]} />
        <meshBasicMaterial
          color={selected ? "#ffffff" : "#9ca3af"}
          depthTest={false}
          transparent
          opacity={selected ? 0.95 : 0.62}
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
  const dragRef = useRef<{
    readonly axis: CameraSceneRotationAxis | CameraSceneTransformAxis;
    readonly keyframe: CameraKeyframe;
    readonly pointerId: number;
    readonly startX: number;
    readonly startY: number;
  } | null>(null);
  const startDrag =
    (axis: CameraSceneRotationAxis | CameraSceneTransformAxis) =>
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      event.nativeEvent.preventDefault();
      dragRef.current = {
        axis,
        keyframe,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
      };
      const eventTarget = event.target;
      if (isPointerCaptureTarget(eventTarget)) {
        eventTarget.setPointerCapture(event.pointerId);
      }
    };
  const continueDrag = (event: ThreeEvent<PointerEvent>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    const deltaPixels =
      drag.axis === "y" || drag.axis === "pitchDegrees"
        ? drag.startY - event.clientY
        : event.clientX - drag.startX;
    setKeyframeValues(
      drag.keyframe.id,
      applyCameraKeyframeDragDelta({
        axis: drag.axis,
        deltaPixels,
        keyframe: drag.keyframe,
      }),
    );
  };
  const stopDrag = (event: ThreeEvent<PointerEvent>) => {
    if (dragRef.current?.pointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    dragRef.current = null;
  };

  return (
    <group
      name="MorphLab.CameraPathSelectedKeyframeWidget"
      position={[keyframe.position.x, keyframe.position.y, keyframe.position.z]}
      onPointerMove={continueDrag}
      onPointerUp={stopDrag}
      onPointerLeave={stopDrag}
    >
      <PositionHandle
        axis="x"
        color="#fb7185"
        direction={[1, 0, 0]}
        onDragStart={startDrag("x")}
        onNudge={(direction) =>
          setKeyframeValues(keyframe.id, {
            position: nudgeCameraKeyframePosition(keyframe, "x", direction),
          })
        }
      />
      <PositionHandle
        axis="y"
        color="#86efac"
        direction={[0, 1, 0]}
        onDragStart={startDrag("y")}
        onNudge={(direction) =>
          setKeyframeValues(keyframe.id, {
            position: nudgeCameraKeyframePosition(keyframe, "y", direction),
          })
        }
      />
      <PositionHandle
        axis="z"
        color="#60a5fa"
        direction={[0, 0, 1]}
        onDragStart={startDrag("z")}
        onNudge={(direction) =>
          setKeyframeValues(keyframe.id, {
            position: nudgeCameraKeyframePosition(keyframe, "z", direction),
          })
        }
      />
      <RotationHandle
        axis="yawDegrees"
        color="#fde047"
        rotation={[Math.PI / 2, 0, 0]}
        onDragStart={startDrag("yawDegrees")}
        onNudge={(direction) =>
          setKeyframeValues(
            keyframe.id,
            nudgeCameraKeyframeRotation(keyframe, "yawDegrees", direction),
          )
        }
      />
      <RotationHandle
        axis="pitchDegrees"
        color="#c084fc"
        rotation={[0, Math.PI / 2, 0]}
        onDragStart={startDrag("pitchDegrees")}
        onNudge={(direction) =>
          setKeyframeValues(
            keyframe.id,
            nudgeCameraKeyframeRotation(keyframe, "pitchDegrees", direction),
          )
        }
      />
      <RotationHandle
        axis="rollDegrees"
        color="#f97316"
        rotation={[0, 0, 0]}
        onDragStart={startDrag("rollDegrees")}
        onNudge={(direction) =>
          setKeyframeValues(
            keyframe.id,
            nudgeCameraKeyframeRotation(keyframe, "rollDegrees", direction),
          )
        }
      />
    </group>
  );
}

function PositionHandle({
  axis,
  color,
  direction,
  onDragStart,
  onNudge,
}: {
  readonly axis: CameraSceneTransformAxis;
  readonly color: string;
  readonly direction: Vector3Tuple;
  readonly onDragStart: (event: ThreeEvent<PointerEvent>) => void;
  readonly onNudge: (direction: -1 | 1) => void;
}) {
  const position = direction.map((value) => value * 0.55) as Vector3Tuple;
  return (
    <group name={`MorphLab.CameraPathPositionHandle.${axis}`}>
      {/* Three ray events do not expose DOM keyboard semantics; use the inspector for keyboard edits. */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: selectable 3D scene transform control */}
      <mesh
        onClick={(event) => {
          event.stopPropagation();
          onNudge(1);
        }}
        onContextMenu={(event) => {
          event.stopPropagation();
          onNudge(-1);
        }}
        onPointerDown={onDragStart}
        position={position}
      >
        <boxGeometry
          args={[axis === "x" ? 0.9 : 0.06, axis === "y" ? 0.9 : 0.06, axis === "z" ? 0.9 : 0.06]}
        />
        <meshBasicMaterial color={color} depthTest={false} transparent opacity={0.95} />
      </mesh>
    </group>
  );
}

function RotationHandle({
  axis,
  color,
  onDragStart,
  onNudge,
  rotation,
}: {
  readonly axis: CameraSceneRotationAxis;
  readonly color: string;
  readonly onDragStart: (event: ThreeEvent<PointerEvent>) => void;
  readonly onNudge: (direction: -1 | 1) => void;
  readonly rotation: Vector3Tuple;
}) {
  return (
    // Three ray events do not expose DOM keyboard semantics; use the inspector for keyboard edits.
    // biome-ignore lint/a11y/useKeyWithClickEvents: selectable 3D scene rotation control
    <mesh
      name={`MorphLab.CameraPathRotationHandle.${axis}`}
      onClick={(event) => {
        event.stopPropagation();
        onNudge(1);
      }}
      onContextMenu={(event) => {
        event.stopPropagation();
        onNudge(-1);
      }}
      onPointerDown={onDragStart}
      rotation={rotation}
    >
      <torusGeometry args={[0.82, 0.012, 8, 48]} />
      <meshBasicMaterial color={color} depthTest={false} transparent opacity={0.86} />
    </mesh>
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

function CameraFrustum({
  keyframe,
  selected,
}: {
  readonly keyframe: CameraKeyframe;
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
          opacity: selected ? 0.95 : 0.54,
        }),
      ),
    [geometry, selected],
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
  selected,
}: {
  readonly keyframe: CameraKeyframe;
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
        }),
      ),
    [geometry],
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
  position,
  value,
}: {
  readonly position: Vector3;
  readonly value: number;
}) {
  return (
    <mesh position={[position.x, position.y + 0.24, position.z]}>
      <planeGeometry args={[0.18, 0.18]} />
      <meshBasicMaterial color={value % 2 === 0 ? "#bae6fd" : "#fef08a"} depthTest={false} />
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
