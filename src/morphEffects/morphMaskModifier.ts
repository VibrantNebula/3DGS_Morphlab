import { type GsplatModifier, dyno } from "@sparkjsdev/spark";
import { Vector3 } from "three";
import { readAnimatedTimelineProgress } from "../animation/timeline";
import type { MorphEffectSettings } from "./morphEffectTypes";

export type MorphMaskRole = "source" | "target";

export interface MorphMaskModifierControls {
  readonly modifier: GsplatModifier;
  readonly update: (settings: MorphEffectSettings) => void;
}

export function createMorphMaskModifierControls(role: MorphMaskRole): MorphMaskModifierControls {
  const centerUniform = dyno.dynoVec3(new Vector3());
  const debugUniform = dyno.dynoFloat(0);
  const invertUniform = dyno.dynoFloat(0);
  const maskModeUniform = dyno.dynoFloat(0);
  const progressUniform = dyno.dynoFloat(0);
  const radiusUniform = dyno.dynoFloat(2.5);
  const roleUniform = dyno.dynoFloat(role === "target" ? 1 : 0);
  const shaderStyleUniform = dyno.dynoFloat(0);
  const softnessUniform = dyno.dynoFloat(0.35);
  const timeUniform = dyno.dynoFloat(0);

  const modifier = dyno.dynoBlock(
    { gsplat: dyno.Gsplat },
    { gsplat: dyno.Gsplat },
    ({ gsplat }) => {
      if (!gsplat) {
        throw new Error("Spark did not provide a gsplat input for the morph mask modifier.");
      }

      const maskDyno = new dyno.Dyno({
        globals: () => [
          dyno.unindent(`
            float morphLabSphereMask(vec3 center, vec3 pivot, float radius, float softness, float progress) {
              float revealRadius = mix(-softness, radius, progress);
              float distanceToPivot = distance(center, pivot);
              return smoothstep(revealRadius - softness, revealRadius + softness, distanceToPivot);
            }

            vec2 morphLabFoldSquare(vec2 p) {
              return abs(fract(p + 0.5) - 0.5);
            }

            vec2 morphLabFoldHex(vec2 p) {
              const vec2 k = vec2(-0.8660254, 0.5);
              p = abs(p);
              p -= 2.0 * min(dot(k, p), 0.0) * k;
              return abs(fract(p + 0.5) - 0.5);
            }

            float morphLabRand(vec2 n) {
              return fract(sin(cos(dot(n, vec2(12.9898, 12.1414)))) * 83758.5453);
            }

            float morphLabNoise(vec2 n) {
              vec2 b = floor(n);
              vec2 f = smoothstep(vec2(0.0), vec2(1.0), fract(n));
              return mix(
                mix(morphLabRand(b), morphLabRand(b + vec2(1.0, 0.0)), f.x),
                mix(morphLabRand(b + vec2(0.0, 1.0)), morphLabRand(b + vec2(1.0, 1.0)), f.x),
                f.y
              );
            }

            float morphLabFbm(vec2 n) {
              float total = 0.0;
              float amplitude = 1.0;
              for (int i = 0; i < 5; i++) {
                total += morphLabNoise(n) * amplitude;
                n += n * 1.7;
                amplitude *= 0.47;
              }
              return total;
            }

            float morphLabLine(float value, float width) {
              return 1.0 - smoothstep(width, width * 2.2, abs(value));
            }

            float morphLabCircleStroke(vec2 p, float radius, float width) {
              return 1.0 - smoothstep(width, width * 2.2, abs(length(p) - radius));
            }

            float morphLabExperimentalField(float mode, vec3 center, vec3 pivot, float time) {
              vec3 p = center - pivot;
              float frequency = 2.5;
              if (mode < 1.5) {
                vec2 q = morphLabFoldSquare(p.xz * frequency + time * 0.05);
                return clamp(1.0 - length(q) * 2.2 + 0.2 * sin(p.y * 3.0 + time), 0.0, 1.0);
              }
              if (mode < 2.5) {
                vec2 q = morphLabFoldHex(p.xz * frequency + time * 0.04);
                return clamp(1.0 - length(q) * 2.6 + 0.2 * cos(p.y * 3.0 - time), 0.0, 1.0);
              }
              if (mode < 3.5) {
                vec2 q = fract(p.xz * frequency + 0.5) - 0.5;
                float maze = max(morphLabLine(length(q - 0.24) - 0.24, 0.045), morphLabLine(length(q + 0.24) - 0.24, 0.045));
                return clamp(maze + 0.2 * sin(p.y * 2.0 + time), 0.0, 1.0);
              }
              if (mode < 4.5) {
                vec2 q = p.xz * frequency;
                q += vec2(morphLabFbm(q + time * 0.12), morphLabFbm(q.yx - time * 0.1)) * 0.75;
                return clamp(0.5 + 0.5 * sin(q.x * 2.0 + cos(q.y * 1.7 + time)), 0.0, 1.0);
              }
              if (mode < 5.5) {
                vec2 q = fract(p.xz * frequency + 0.5) - 0.5;
                float field = 0.0;
                for (int i = 0; i < 6; i++) {
                  float angle = 6.28318 * float(i) / 6.0;
                  field = max(field, morphLabCircleStroke(q - vec2(cos(angle), sin(angle)) * 0.24, 0.24, 0.035));
                }
                return clamp(field + 0.18 * sin(p.y * 2.5 + time), 0.0, 1.0);
              }
              if (mode < 6.5) {
                float radius = max(length(p.xz), 0.001);
                float angle = atan(p.z, p.x);
                return clamp(0.5 + 0.5 * sin(log(radius + 0.05) * 6.0 + angle * 12.0 - time * 1.5), 0.0, 1.0);
              }
              if (mode < 7.5) {
                vec2 q = morphLabFoldHex(p.xz * frequency);
                return clamp(0.5 + 0.5 * sin((q.x + q.y) * 18.0 + sin(p.y * 2.0 + time)), 0.0, 1.0);
              }
              if (mode < 8.5) {
                vec2 q = p.xz * frequency;
                return clamp(0.5 + 0.5 * sin(q.x * 3.0 + sin(q.y * 2.0 + time) + morphLabFbm(q) * 4.0), 0.0, 1.0);
              }
              if (mode < 9.5) {
                vec2 q = p.xz * frequency;
                float a = atan(q.y, q.x);
                float r = length(q);
                return clamp(0.5 + 0.5 * sin(r * 9.0 - time * 1.3 + sin(a * 9.0 + time) * 2.0), 0.0, 1.0);
              }
              if (mode < 10.5) {
                vec2 q = morphLabFoldHex(p.xz * frequency + time * 0.03);
                float veins = morphLabLine(sin((q.x - q.y) * 24.0 + time), 0.18);
                return clamp(max(veins, morphLabCircleStroke(q, 0.22 + 0.04 * sin(time), 0.035)), 0.0, 1.0);
              }
              if (mode < 11.5) {
                vec2 q = fract(p.xz * frequency + 0.5) - 0.5;
                float eye = morphLabCircleStroke(vec2(q.x * 1.8, q.y), 0.26, 0.035);
                float iris = morphLabCircleStroke(q, 0.08 + 0.03 * sin(time + length(p.xz)), 0.025);
                return clamp(max(eye, iris) + 0.2 * morphLabFbm(q * 3.0 + time * 0.1), 0.0, 1.0);
              }
              if (mode < 12.5) {
                vec2 q = morphLabFoldSquare(p.xz * frequency + morphLabFbm(p.xz + time) * 0.08);
                float circuit = max(morphLabLine(q.x, 0.045), morphLabLine(q.y, 0.045));
                return clamp(circuit + morphLabCircleStroke(q, 0.28, 0.025), 0.0, 1.0);
              }
              if (mode < 13.5) {
                vec2 q = p.xz * frequency;
                float bolt = morphLabLine(sin(q.x * 4.0 + morphLabFbm(q + time * 0.2) * 8.0) - q.y * 0.35, 0.08);
                return clamp(bolt + 0.25 * sin(p.y * 4.0 + time), 0.0, 1.0);
              }
              if (mode < 14.5) {
                vec2 q = morphLabFoldHex(p.xz * frequency);
                float flower = 0.0;
                for (int i = 0; i < 8; i++) {
                  float a = 6.28318 * float(i) / 8.0 + time * 0.08;
                  flower = max(flower, morphLabCircleStroke(q - vec2(cos(a), sin(a)) * 0.16, 0.16, 0.025));
                }
                return clamp(flower, 0.0, 1.0);
              }
              if (mode < 15.5) {
                vec2 q = p.xz * frequency;
                q += vec2(sin(q.y * 2.0 + time), cos(q.x * 2.0 - time)) * 0.22;
                return clamp(0.5 + 0.5 * sin(q.x * 5.0) * cos(q.y * 5.0 + time), 0.0, 1.0);
              }
              if (mode < 16.5) {
                vec2 q = p.xz * frequency;
                float r = max(length(q), 0.001);
                float a = atan(q.y, q.x);
                return clamp(0.5 + 0.5 * sin(log(r + 0.08) * 10.0 + a * 7.0 + time * 1.8), 0.0, 1.0);
              }
              if (mode < 17.5) {
                vec2 q = morphLabFoldSquare(p.xz * frequency);
                float glass = max(morphLabLine(q.x - q.y, 0.055), morphLabLine(q.x + q.y, 0.055));
                return clamp(max(glass, morphLabCircleStroke(q, 0.34, 0.022)), 0.0, 1.0);
              }
              if (mode < 18.5) {
                vec2 q = morphLabFoldHex(p.xz * frequency + time * 0.02);
                float dendrite = max(morphLabLine(sin(q.x * 18.0 + time), 0.2), morphLabLine(sin(q.y * 18.0 - time), 0.2));
                return clamp(dendrite * (1.0 - length(q)), 0.0, 1.0);
              }
              if (mode < 19.5) {
                vec2 q = p.xz * frequency;
                float branches = morphLabFbm(q * 2.0 + time * 0.08);
                float bloom = morphLabCircleStroke(fract(q + branches) - 0.5, 0.2 + 0.08 * sin(time), 0.04);
                return clamp(bloom + branches * 0.25, 0.0, 1.0);
              }
              float points = 8.0;
              if (mode > 19.5) { points = 10.0; }
              if (mode > 20.5) { points = 12.0; }
              if (mode > 21.5) { points = 16.0; }
              vec2 q = fract(p.xz * frequency + 0.5) - 0.5;
              float radius = max(length(q), 0.001);
              float angle = atan(q.y, q.x);
              float starRadius = 0.25 + 0.1 * abs(cos(angle * points * 0.5 + time * 0.15));
              return clamp(max(morphLabCircleStroke(q, starRadius, 0.04), morphLabLine(sin(angle * points) * radius, 0.035)), 0.0, 1.0);
            }

            vec3 morphLabFireColor(vec3 center, vec3 pivot, float time, float edge) {
              vec3 p3 = center - pivot;
              vec2 p = vec2(length(p3.xz), p3.y) * 1.85;
              p.x -= time * 0.55;
              p += sin(p.yx * 4.0 + vec2(0.2, -0.3) * time) * 0.04;
              float q = morphLabFbm(p - time * 0.3);
              float r = morphLabFbm(p + q - time * 0.9);
              vec3 ember = mix(vec3(0.55, 0.02, 0.0), vec3(1.0, 0.85, 0.08), clamp(r + edge, 0.0, 1.0));
              return ember * (0.45 + edge * 1.4);
            }

            vec3 morphLabPlasmaColor(vec3 center, vec3 pivot, float time, float edge) {
              vec3 p = center - pivot;
              float wave = sin(p.x * 4.0 + time * 2.1) + sin(p.y * 5.0 - time * 1.7) + sin(p.z * 3.5 + time);
              float glow = clamp(0.5 + 0.18 * wave + edge * 0.8, 0.0, 1.0);
              return mix(vec3(0.12, 0.35, 1.0), vec3(1.0, 0.2, 0.95), glow) * (0.35 + edge);
            }
          `),
        ],
        inTypes: {
          center: "vec3",
          debugField: "float",
          gsplat: dyno.Gsplat,
          invert: "float",
          maskMode: "float",
          progress: "float",
          radius: "float",
          role: "float",
          shaderStyle: "float",
          softness: "float",
          time: "float",
        },
        outTypes: { gsplat: dyno.Gsplat },
        statements: ({ inputs, outputs }) =>
          dyno.unindentLines(`
            ${outputs.gsplat} = ${inputs.gsplat};

            float outsideMask = morphLabSphereMask(
              ${inputs.gsplat}.center,
              ${inputs.center},
              ${inputs.radius},
              max(${inputs.softness}, 0.0001),
              ${inputs.progress}
            );
            float targetMask = 1.0 - outsideMask;
            if (${inputs.maskMode} > 0.5) {
              float field = morphLabExperimentalField(
                ${inputs.maskMode},
                ${inputs.gsplat}.center,
                ${inputs.center},
                ${inputs.time}
              );
              float threshold = smoothstep(0.0, 1.0, ${inputs.progress});
              targetMask = 1.0 - smoothstep(
                threshold - max(${inputs.softness}, 0.0001),
                threshold + max(${inputs.softness}, 0.0001),
                field
              );
              float radiusInfluence = 1.0 - smoothstep(
                ${inputs.radius} - max(${inputs.softness}, 0.0001),
                ${inputs.radius} + max(${inputs.softness}, 0.0001),
                distance(${inputs.gsplat}.center, ${inputs.center})
              );
              targetMask *= radiusInfluence;
            }
            float finalMask = mix(
              1.0,
              1.0 - smoothstep(
                ${inputs.radius} - max(${inputs.softness}, 0.0001),
                ${inputs.radius} + max(${inputs.softness}, 0.0001),
                distance(${inputs.gsplat}.center, ${inputs.center})
              ),
              step(0.5, ${inputs.maskMode})
            );
            targetMask = mix(targetMask, finalMask, step(0.999, ${inputs.progress}));
            if (${inputs.invert} > 0.5) {
              targetMask = 1.0 - targetMask;
            }

            float visibility = mix(1.0 - targetMask, targetMask, ${inputs.role});
            ${outputs.gsplat}.rgba.a *= visibility;

            float distanceToPivot = distance(${inputs.gsplat}.center, ${inputs.center});
            float revealRadius = mix(-max(${inputs.softness}, 0.0001), ${inputs.radius}, ${inputs.progress});
            float edgeBand = 1.0 - smoothstep(
              0.0,
              max(${inputs.softness}, 0.0001) * 2.5,
              abs(distanceToPivot - revealRadius)
            );
            edgeBand *= smoothstep(0.001, 0.04, ${inputs.progress}) * (1.0 - step(0.999, ${inputs.progress}));

            vec3 shaderColor = ${outputs.gsplat}.rgba.rgb;
            if (${inputs.shaderStyle} > 1.5) {
              shaderColor = morphLabPlasmaColor(${inputs.gsplat}.center, ${inputs.center}, ${inputs.time}, edgeBand);
            } else if (${inputs.shaderStyle} > 0.5) {
              shaderColor = morphLabFireColor(${inputs.gsplat}.center, ${inputs.center}, ${inputs.time}, edgeBand);
            }
            ${outputs.gsplat}.rgba.rgb = mix(
              ${outputs.gsplat}.rgba.rgb,
              shaderColor,
              edgeBand * step(0.5, ${inputs.shaderStyle})
            );

            vec3 debugColor = mix(vec3(0.2, 0.75, 1.0), vec3(1.0, 0.55, 0.2), ${inputs.role});
            ${outputs.gsplat}.rgba.rgb = mix(
              ${outputs.gsplat}.rgba.rgb,
              debugColor,
              ${inputs.debugField} * 0.35 * visibility
            );
          `),
      });

      return maskDyno.apply({
        center: centerUniform,
        debugField: debugUniform,
        gsplat,
        invert: invertUniform,
        maskMode: maskModeUniform,
        progress: progressUniform,
        radius: radiusUniform,
        role: roleUniform,
        shaderStyle: shaderStyleUniform,
        softness: softnessUniform,
        time: timeUniform,
      });
    },
  );

  return {
    modifier,
    update: (settings) => {
      centerUniform.value.set(settings.centerX, settings.centerY, settings.centerZ);
      debugUniform.value = settings.debugField ? 1 : 0;
      invertUniform.value = settings.invert ? 1 : 0;
      maskModeUniform.value = readMaskModeIndex(settings.maskMode);
      progressUniform.value = readAnimatedTimelineProgress({
        playbackMode: settings.playbackCurve,
        progress: settings.progress,
      });
      radiusUniform.value = settings.radiusMeters;
      shaderStyleUniform.value = readShaderStyleIndex(settings.shaderStyle);
      softnessUniform.value = settings.softnessMeters;
      timeUniform.value =
        (performance.now() / 1000) *
        settings.idleAnimationAmount *
        (settings.reverseFractalDirection ? -1 : 1);
    },
  };
}

function readMaskModeIndex(maskMode: MorphEffectSettings["maskMode"]): number {
  switch (maskMode) {
    case "radial":
      return 0;
    case "squareIfs":
      return 1;
    case "hexIfs":
      return 2;
    case "truchetMaze":
      return 3;
    case "domainWarp":
      return 4;
    case "flowerOfLife":
      return 5;
    case "chrysanthemumTunnel":
      return 6;
    case "serpentLattice":
      return 7;
    case "girihTiles":
      return 8;
    case "breathingGrid":
      return 9;
    case "fractalVortex":
      return 10;
    case "crystalMosaic":
      return 11;
    case "recursiveEye":
      return 12;
    case "fractalCircuit":
      return 13;
    case "recursiveLightning":
      return 14;
    case "recursiveRosette":
      return 15;
    case "domainMelt":
      return 16;
    case "sacredSpiral":
      return 17;
    case "stainedGlassWeb":
      return 18;
    case "dendriteBloom":
      return 19;
    case "arabicStarEight":
      return 20;
    case "arabicStarTen":
      return 21;
    case "arabicStarTwelve":
      return 22;
    case "arabicStarSixteen":
      return 23;
    case "arabicRosetteCeiling":
      return 24;
  }
}

function readShaderStyleIndex(style: MorphEffectSettings["shaderStyle"]): number {
  switch (style) {
    case "fire":
      return 1;
    case "plasma":
      return 2;
    case "clean":
      return 0;
  }
}
