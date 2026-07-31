import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  Euler,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  ShaderMaterial,
  type Texture,
} from "three";
import { anchorOffsetToRadians } from "../sceneAnchor/sceneAnchorMath";
import type { SceneAnchorOffset } from "../sceneAnchor/sceneAnchorTypes";
import type { SplatEffectsState } from "../splatEffects/splatEffectTypes";
import type { SceneDefinition } from "../types/scene";

export interface MatrixRainGlyphFieldProps {
  readonly anchorOffset: SceneAnchorOffset;
  readonly scene: SceneDefinition | null;
  readonly splatEffects: SplatEffectsState;
}

const MATRIX_GLYPH_COUNT = 2600;
const MATRIX_GLYPH_ATLAS_GRID = 8;
const MATRIX_GLYPH_TEXTURE_URL = "/assets/effects/matrixcode-msdf.png";

export function MatrixRainGlyphField({
  anchorOffset,
  scene,
  splatEffects,
}: MatrixRainGlyphFieldProps) {
  const materialRef = useRef<ShaderMaterial | null>(null);
  const glyphTexture = useTexture(MATRIX_GLYPH_TEXTURE_URL) as Texture;
  const geometry = useMemo(() => createMatrixRainGeometry(), []);
  const settings = splatEffects.settings;
  const fractal = settings.fractalBreathing;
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

  const material = useMemo(
    () =>
      new ShaderMaterial({
        blending: AdditiveBlending,
        depthTest: false,
        depthWrite: false,
        fragmentShader: MATRIX_RAIN_FRAGMENT_SHADER,
        transparent: true,
        uniforms: {
          uAtlas: { value: glyphTexture },
          uAtlasGrid: { value: MATRIX_GLYPH_ATLAS_GRID },
          uBrightness: { value: 1 },
          uCoverageRadius: { value: 50 },
          uFallSpeed: { value: 1.2 },
          uGlyphDensity: { value: 5.5 },
          uTime: { value: 0 },
        },
        vertexShader: MATRIX_RAIN_VERTEX_SHADER,
      }),
    [glyphTexture],
  );

  useFrame(({ clock }) => {
    const uniforms = materialRef.current?.uniforms;
    if (!uniforms) {
      return;
    }

    setUniformValue(uniforms, "uBrightness", Math.max(0, fractal.colorIntensity));
    setUniformValue(uniforms, "uCoverageRadius", fractal.radiusMeters);
    setUniformValue(uniforms, "uFallSpeed", fractal.displacementMeters);
    setUniformValue(uniforms, "uGlyphDensity", Math.max(0.35, Math.abs(fractal.frequency)));
    setUniformValue(uniforms, "uTime", clock.elapsedTime);
  });

  if (!scene || settings.mode !== "matrixRain") {
    return null;
  }

  return (
    <group
      name="MorphLab.MatrixRainGlyphField"
      position={[anchorOffset.xMeters, anchorOffset.yMeters, anchorOffset.zMeters]}
      rotation={anchorRotationEuler}
      scale={anchorOffset.sceneScale}
    >
      <group
        position={scene.transform.position}
        quaternion={scene.transform.rotationQuaternion}
        scale={scene.transform.uniformScale}
      >
        <group position={[fractal.centerX, fractal.centerY, fractal.centerZ]}>
          <mesh frustumCulled={false} geometry={geometry}>
            <primitive attach="material" object={material} ref={materialRef} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function createMatrixRainGeometry(): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry();
  geometry.instanceCount = MATRIX_GLYPH_COUNT;
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute(
    "position",
    new BufferAttribute(
      new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]),
      3,
    ),
  );
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));

  const offsets = new Float32Array(MATRIX_GLYPH_COUNT * 3);
  const seeds = new Float32Array(MATRIX_GLYPH_COUNT);
  const glyphs = new Float32Array(MATRIX_GLYPH_COUNT);
  const sizes = new Float32Array(MATRIX_GLYPH_COUNT);

  for (let index = 0; index < MATRIX_GLYPH_COUNT; index++) {
    const seed = seededRandom(index * 17.23 + 3.91);
    const columnSeed = seededRandom(index * 5.77 + 19.3);
    offsets[index * 3] = seededRandom(index * 11.11) * 2 - 1;
    offsets[index * 3 + 1] = seed;
    offsets[index * 3 + 2] = seededRandom(index * 13.37 + 7.1) * 2 - 1;
    seeds[index] = columnSeed;
    glyphs[index] = Math.floor(seededRandom(index * 23.9 + 1.2) * 64);
    sizes[index] = 0.55 + seededRandom(index * 3.43 + 8.8) * 1.85;
  }

  geometry.setAttribute("instanceOffset", new InstancedBufferAttribute(offsets, 3));
  geometry.setAttribute("instanceSeed", new InstancedBufferAttribute(seeds, 1));
  geometry.setAttribute("instanceGlyph", new InstancedBufferAttribute(glyphs, 1));
  geometry.setAttribute("instanceSize", new InstancedBufferAttribute(sizes, 1));
  return geometry;
}

function seededRandom(value: number): number {
  return fract(Math.sin(value * 12.9898) * 43758.5453);
}

function fract(value: number): number {
  return value - Math.floor(value);
}

function setUniformValue(uniforms: ShaderMaterial["uniforms"], key: string, value: number) {
  const uniform = uniforms[key];
  if (uniform) {
    uniform.value = value;
  }
}

const MATRIX_RAIN_VERTEX_SHADER = `
  attribute vec3 instanceOffset;
  attribute float instanceSeed;
  attribute float instanceGlyph;
  attribute float instanceSize;

  uniform float uCoverageRadius;
  uniform float uFallSpeed;
  uniform float uGlyphDensity;
  uniform float uTime;

  varying vec2 vUv;
  varying float vGlyph;
  varying float vHead;
  varying float vSeed;
  varying float vTrail;

  void main() {
    float radius = clamp(uCoverageRadius, 8.0, 120.0);
    float density = max(uGlyphDensity, 0.35);
    float columnCount = mix(16.0, 92.0, clamp(density / 16.0, 0.0, 1.0));
    vec2 column = floor(instanceOffset.xz * columnCount) / max(columnCount, 1.0);
    float ySpan = radius * 1.28 + 14.0;
    float fallSpeed = mix(3.0, 34.0, clamp(uFallSpeed / 4.5, 0.0, 1.0));
    float fall = mod(uTime * fallSpeed * mix(0.55, 1.65, instanceSeed) + instanceOffset.y * ySpan, ySpan);
    float y = radius * 0.64 + 7.0 - fall;
    float streamPhase = fall / ySpan;
    float head = smoothstep(0.96, 1.0, 1.0 - streamPhase);
    float trail = 1.0 - smoothstep(0.08, 0.98, streamPhase);
    float scaleBoost = mix(0.55, 2.4, step(0.965, instanceSeed));
    float glyphSize = (0.055 + 0.010 * density) * instanceSize * scaleBoost;

    vec3 center = vec3(column.x * radius, y, column.y * radius);
    vec3 cameraRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 cameraUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 billboard = center + cameraRight * position.x * glyphSize + cameraUp * position.y * glyphSize * 1.35;

    vUv = uv;
    vGlyph = mod(instanceGlyph + floor(uTime * mix(3.0, 16.0, instanceSeed)), 64.0);
    vHead = head;
    vSeed = instanceSeed;
    vTrail = trail;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(billboard, 1.0);
  }
`;

const MATRIX_RAIN_FRAGMENT_SHADER = `
  uniform sampler2D uAtlas;
  uniform float uAtlasGrid;
  uniform float uBrightness;

  varying vec2 vUv;
  varying float vGlyph;
  varying float vHead;
  varying float vSeed;
  varying float vTrail;

  float median(float r, float g, float b) {
    return max(min(r, g), min(max(r, g), b));
  }

  void main() {
    float atlasX = mod(vGlyph, uAtlasGrid);
    float atlasY = floor(vGlyph / uAtlasGrid);
    vec2 atlasUv = (vec2(atlasX, atlasY) + vUv) / uAtlasGrid;
    vec3 msdf = texture2D(uAtlas, atlasUv).rgb;
    float signedDistance = median(msdf.r, msdf.g, msdf.b) - 0.5;
    float alpha = smoothstep(-0.045, 0.045, signedDistance);
    float glint = smoothstep(0.78, 1.0, vHead);
    vec3 trailColor = mix(vec3(0.0, 0.16, 0.015), vec3(0.12, 1.0, 0.06), vTrail);
    vec3 headColor = mix(trailColor, vec3(0.86, 1.0, 0.78), glint);
    vec3 amber = vec3(1.0, 0.46, 0.0) * step(0.92, vSeed) * vTrail;
    float opacity = alpha * uBrightness * (0.12 + vTrail * 0.72 + glint * 0.9);
    gl_FragColor = vec4((headColor + amber) * opacity, opacity);
  }
`;
