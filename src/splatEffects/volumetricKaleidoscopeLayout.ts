import { Euler, type Object3D, Vector3 } from "three";
import type { SplatEffectAxis, VolumetricKaleidoscopeSettings } from "./splatEffectTypes";

const FULL_TURN_RADIANS = Math.PI * 2;

export function applyVolumetricKaleidoscopeLayout(
  instanceRoots: readonly Object3D[],
  settings: VolumetricKaleidoscopeSettings,
) {
  const activeCount = Math.min(settings.instanceCount, instanceRoots.length);
  const sectorAngle = activeCount > 0 ? FULL_TURN_RADIANS / activeCount : 0;
  const center = new Vector3(settings.centerX, settings.centerY, settings.centerZ);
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
    instanceRoot.position.copy(center);
    instanceRoot.scale.set(1, 1, 1);
    instanceRoot.rotation.copy(readSectorRotation(settings.axis, index * sectorAngle));

    const subjectRoot = instanceRoot.children[0];
    if (!subjectRoot) {
      continue;
    }

    subjectRoot.position.copy(center).multiplyScalar(-1);
    subjectRoot.rotation.copy(
      readPhaseRotation(settings.axis, mirrored ? phaseRadians : -phaseRadians),
    );
    subjectRoot.scale.set(1, 1, 1);
    if (mirrored) {
      applyMirrorScale(subjectRoot, settings.axis);
    }
  }
}

function readSectorRotation(axis: SplatEffectAxis, angle: number): Euler {
  switch (axis) {
    case "x":
      return new Euler(angle, 0, 0, "YXZ");
    case "y":
      return new Euler(0, angle, 0, "YXZ");
    case "z":
      return new Euler(0, 0, angle, "YXZ");
    case "xyz":
      return new Euler(angle * 0.5, angle, angle * 0.75, "YXZ");
  }
}

function readPhaseRotation(axis: SplatEffectAxis, angle: number): Euler {
  switch (axis) {
    case "x":
      return new Euler(angle, 0, 0, "YXZ");
    case "y":
      return new Euler(0, angle, 0, "YXZ");
    case "z":
      return new Euler(0, 0, angle, "YXZ");
    case "xyz":
      return new Euler(angle * 0.5, angle, angle * 0.75, "YXZ");
  }
}

function applyMirrorScale(object: Object3D, axis: SplatEffectAxis) {
  if (axis === "x") {
    object.scale.y = -1;
    return;
  }

  object.scale.x = -1;
}
