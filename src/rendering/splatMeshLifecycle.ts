import type { SplatMesh } from "@sparkjsdev/spark";

export function disposeSplatMeshes(meshes: readonly SplatMesh[]): void {
  for (const mesh of meshes) {
    mesh.dispose();
  }
}

export function markSplatMeshesDirty(meshes: readonly SplatMesh[]): void {
  for (const mesh of meshes) {
    mesh.updateVersion();
  }
}
