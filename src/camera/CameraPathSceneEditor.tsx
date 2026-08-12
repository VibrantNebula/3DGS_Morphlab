import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferGeometry,
  type Camera,
  Line,
  LineBasicMaterial,
  PerspectiveCamera,
  Vector3,
} from "three";
import { directionFromYawPitch, interpolateCameraPath } from "./cameraPathMath";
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
  const playheadFrame = interpolateCameraPath(keyframes, cameraPathRecorder.playheadTimeSeconds);
  const pathLine = useMemo(() => {
    const geometry = new BufferGeometry();
    geometry.setFromPoints(keyframes.map((keyframe) => vectorFromCameraPosition(keyframe)));
    return new Line(
      geometry,
      new LineBasicMaterial({
        color: "#7dd3fc",
        depthTest: false,
        opacity: 0.78,
        transparent: true,
      }),
    );
  }, [keyframes]);

  useEffect(
    () => () => {
      pathLine.geometry.dispose();
      if (pathLine.material instanceof LineBasicMaterial) {
        pathLine.material.dispose();
      }
    },
    [pathLine],
  );

  useEffect(() => {
    if (cameraPathRecorder.editorViewMode !== "overview" || keyframes.length === 0) {
      return;
    }
    applyOverviewCamera(camera, keyframes);
  }, [camera, cameraPathRecorder.editorViewMode, keyframes]);

  if (!cameraPathRecorder.isCinematicMode || keyframes.length === 0) {
    return null;
  }

  return (
    <group name="MorphLab.CameraPathSceneEditor">
      {keyframes.length > 1 ? <primitive object={pathLine} /> : null}
      {keyframes.map((keyframe, index) => {
        const selected = keyframe.id === selectedId;
        const position = vectorFromCameraPosition(keyframe);
        return (
          <group key={keyframe.id}>
            {/* Three ray events do not expose DOM keyboard semantics. */}
            {/* biome-ignore lint/a11y/useKeyWithClickEvents: selectable 3D scene control */}
            <mesh
              onClick={(event) => {
                event.stopPropagation();
                cameraPathRecorder.setSelectedKeyframeId(keyframe.id);
                cameraPathRecorder.setPlayheadTimeSeconds(keyframe.timeSeconds);
              }}
              position={position}
            >
              <sphereGeometry args={[selected ? 0.16 : 0.11, 16, 12]} />
              <meshBasicMaterial
                color={selected ? "#facc15" : "#38bdf8"}
                depthTest={false}
                transparent
                opacity={0.9}
              />
            </mesh>
            <DirectionLine keyframe={keyframe} selected={selected} />
            <CameraIndexLabel position={position} value={index + 1} />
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

function vectorFromCameraPosition(keyframe: CameraKeyframe): Vector3 {
  return new Vector3(keyframe.position.x, keyframe.position.y, keyframe.position.z);
}

function createLineGeometry(start: Vector3, end: Vector3): BufferGeometry {
  const direction = end.clone().sub(start);
  const length = Math.max(0.5, Math.min(1.8, direction.length()));
  return new BufferGeometry().setFromPoints([
    start,
    start.clone().add(direction.normalize().multiplyScalar(length)),
  ]);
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
