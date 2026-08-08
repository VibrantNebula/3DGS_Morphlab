import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Euler, Group } from "three";
import { anchorOffsetToRadians } from "../sceneAnchor/sceneAnchorMath";
import type { SceneAnchorOffset } from "../sceneAnchor/sceneAnchorTypes";

export function useSceneAnchorGroup(name: string, offset: SceneAnchorOffset): Group {
  const { scene } = useThree();
  const group = useMemo(() => {
    const nextGroup = new Group();
    nextGroup.name = name;
    return nextGroup;
  }, [name]);
  const rotationRef = useRef(new Euler());

  useEffect(() => {
    scene.add(group);

    return () => {
      scene.remove(group);
    };
  }, [group, scene]);

  useEffect(() => {
    const rotation = anchorOffsetToRadians(offset);
    group.position.set(offset.xMeters, offset.yMeters, offset.zMeters);
    group.quaternion.setFromEuler(
      rotationRef.current.set(
        rotation.pitchRadians,
        rotation.yawRadians,
        rotation.rollRadians,
        "YXZ",
      ),
    );
    group.scale.setScalar(offset.sceneScale);
  }, [group, offset]);

  return group;
}
