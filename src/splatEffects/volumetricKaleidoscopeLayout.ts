import type { Euler, Object3D } from "three";
import type { SplatEffectAxis, VolumetricKaleidoscopeSettings } from "./splatEffectTypes";

const FULL_TURN_RADIANS = Math.PI * 2;

export function applyVolumetricKaleidoscopeLayout(
  instanceRoots: readonly Object3D[],
  settings: VolumetricKaleidoscopeSettings,
) {
  const activeCount = Math.min(settings.instanceCount, instanceRoots.length);
  const sectorAngle = activeCount > 0 ? FULL_TURN_RADIANS / activeCount : 0;
  const phaseRadians = (settings.phaseDegrees * Math.PI) / 180;

  for (let index = 0; index < instanceRoots.length; index += 1) {
    const instanceRoot = instanceRoots[index];
    if (!instanceRoot) {
      continue;
    }

    instanceRoot.visible = index < activeCount;
    if (!instanceRoot.visible) {
      continue;
    }

    const mirrored = settings.mirrorAlternateInstances && index % 2 === 1;
    instanceRoot.position.set(settings.centerX, settings.centerY, settings.centerZ);
    instanceRoot.scale.set(1, 1, 1);
    setAxisRotation(instanceRoot.rotation, settings.axis, index * sectorAngle);

    const subjectRoot = instanceRoot.children[0];
    if (!subjectRoot) {
      continue;
    }

    subjectRoot.position.set(-settings.centerX, -settings.centerY, -settings.centerZ);
    setAxisRotation(subjectRoot.rotation, settings.axis, mirrored ? phaseRadians : -phaseRadians);
    subjectRoot.scale.set(1, 1, 1);
    if (mirrored) {
      applyMirrorScale(subjectRoot, settings.axis);
    }
  }
}

function setAxisRotation(rotation: Euler, axis: SplatEffectAxis, angle: number): void {
  switch (axis) {
    case "x":
      rotation.set(angle, 0, 0, "YXZ");
      return;
    case "y":
      rotation.set(0, angle, 0, "YXZ");
      return;
    case "z":
      rotation.set(0, 0, angle, "YXZ");
      return;
    case "xyz":
      rotation.set(angle * 0.5, angle, angle * 0.75, "YXZ");
      return;
  }
}

function applyMirrorScale(object: Object3D, axis: SplatEffectAxis) {
  if (axis === "x") {
    object.scale.y = -1;
    return;
  }

  object.scale.x = -1;
}
