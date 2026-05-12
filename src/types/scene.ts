export type QuaternionTuple = readonly [number, number, number, number];
export type Vector3Tuple = readonly [number, number, number];

export type SplatFormat = "ply" | "spz" | "splat" | "ksplat" | "sog" | "zip" | "rad";

export interface SceneTransform {
  readonly position: Vector3Tuple;
  readonly rotationQuaternion: QuaternionTuple;
  readonly uniformScale: number;
}

export interface SceneCameraPose {
  readonly position: Vector3Tuple;
  readonly rotationQuaternion: QuaternionTuple;
}

export interface SceneDefinition {
  readonly id: string;
  readonly label: string;
  readonly sourceUrl: string;
  readonly format: SplatFormat;
  readonly paged: boolean;
  readonly lod: boolean;
  readonly backgroundColor: string;
  readonly transform: SceneTransform;
  readonly camera: SceneCameraPose;
}

export interface SceneCatalog {
  readonly scenes: readonly SceneDefinition[];
}
