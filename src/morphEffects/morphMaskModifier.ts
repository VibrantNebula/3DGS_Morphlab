import { type GsplatModifier, dyno } from "@sparkjsdev/spark";
import { Vector3 } from "three";
import { readAnimatedTimelineProgress } from "../animation/timeline";
import { SCENE_EFFECT_RADIUS_DEFAULT_METERS } from "../config/effectScale";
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
  const experimentalDisplacementEnabledUniform = dyno.dynoFloat(0);
  const experimentalDisplacementUniform = dyno.dynoFloat(0.72);
  const maskModeUniform = dyno.dynoFloat(0);
  const progressUniform = dyno.dynoFloat(0);
  const radiusUniform = dyno.dynoFloat(SCENE_EFFECT_RADIUS_DEFAULT_METERS);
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

            float morphLabDeepFractalField(float variant, vec3 p, float time) {
              vec3 q3 = p * 2.15;
              vec2 q = q3.xz;
              float radius = max(length(q3), 0.001);
              float planarRadius = max(length(q), 0.001);
              float angle = atan(q.y, q.x);
              float field = 0.0;
              if (variant < 0.5) {
                vec3 z = q3;
                float orbit = 10.0;
                for (int i = 0; i < 4; i++) {
                  orbit = min(orbit, length(z));
                  z = abs(z) / max(dot(z, z), 0.08) - vec3(0.62, 0.48, 0.7);
                }
                field = 1.0 - smoothstep(0.12, 1.35, orbit);
              } else if (variant < 1.5) {
                vec3 z = abs(fract(q3 * 0.75 + 0.5) - 0.5);
                for (int i = 0; i < 4; i++) {
                  z = abs(z) * 2.4 - vec3(0.62);
                }
                field = 1.0 - smoothstep(0.04, 0.42, min(min(abs(z.x), abs(z.y)), abs(z.z)));
              } else if (variant < 2.5) {
                vec2 z = q * 0.72;
                float trap = 8.0;
                for (int i = 0; i < 6; i++) {
                  z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + vec2(-0.72 + 0.12 * sin(time), 0.29);
                  trap = min(trap, abs(length(z) - 0.78));
                }
                field = 1.0 - smoothstep(0.01, 0.2, trap);
              } else if (variant < 3.5) {
                field = 0.5 + 0.5 * sin((q.x / planarRadius + q.y / (abs(q3.y) + 0.35)) * 8.0 + time + radius * 4.0);
              } else if (variant < 4.5) {
                field = max(max(morphLabLine(sin(q3.x * 5.0 + time), 0.11), morphLabLine(sin(q3.y * 5.0 - time), 0.11)), morphLabLine(sin(q3.z * 5.0 + time * 0.7), 0.11));
              } else if (variant < 5.5) {
                vec2 z = vec2(0.1, 0.0);
                for (int i = 0; i < 5; i++) {
                  z = vec2(sin(z.y * 2.2 + q.x), cos(z.x * 1.9 - q.y)) + q * 0.18;
                }
                field = 0.5 + 0.5 * sin(length(z) * 7.0 + time);
              } else if (variant < 6.5) {
                float a = 3.72 + sin(q.x + time) * 0.3;
                float b = 2.91 + cos(q.y - time) * 0.4;
                float x = fract(sin(q.x * a) * 437.3);
                field = 0.5 + 0.5 * sin((x * b + q3.y) * 12.0);
              } else if (variant < 7.5) {
                vec2 cell = floor(q * 3.0);
                vec2 local = fract(q * 3.0) - 0.5;
                float nearest = 8.0;
                for (int x = -1; x <= 1; x++) {
                  for (int y = -1; y <= 1; y++) {
                    vec2 offset = vec2(float(x), float(y));
                    vec2 point = offset + vec2(morphLabRand(cell + offset), morphLabRand(cell + offset + 11.3)) - local;
                    nearest = min(nearest, length(point));
                  }
                }
                field = 1.0 - smoothstep(0.08, 0.48, nearest);
              } else if (variant < 8.5) {
                float ridges = 1.0 - abs(2.0 * morphLabFbm(q * 1.8 + time * 0.08) - 1.0);
                field = pow(ridges, 2.4);
              } else if (variant < 9.5) {
                vec2 warp = vec2(morphLabFbm(q + time * 0.15), morphLabFbm(q.yx - time * 0.12));
                field = 0.5 + 0.5 * sin((q.x + warp.x * 2.0) * 5.0 + (q.y + warp.y * 2.0) * 4.0);
              } else if (variant < 10.5) {
                field = 0.5 + 0.5 * cos(radius * 8.0 + sin(angle * 4.0 + time) * 3.0 + q3.y * 2.0);
              } else if (variant < 11.5) {
                float torus = abs(length(q) - (0.55 + 0.12 * sin(q3.y * 3.0 + time)));
                field = 1.0 - smoothstep(0.03, 0.18, abs(sin(torus * 24.0 + angle * 5.0)));
              } else if (variant < 12.5) {
                field = 0.5 + 0.5 * sin(q.x * 7.0 + morphLabFbm(q * 2.0 + time * 0.1) * 5.0 + q3.y * 2.0);
              } else if (variant < 13.5) {
                vec2 c = abs(fract(q * 4.0 + time * 0.03) - 0.5);
                field = 1.0 - smoothstep(0.03, 0.25, max(c.x, c.y));
              } else if (variant < 14.5) {
                field = 0.5 + 0.5 * sin(q.x * 9.0 + time) * cos(q.y * 11.0 - time * 1.2);
              } else if (variant < 15.5) {
                float n = float(int(mod(floor(planarRadius * 18.0 + time * 2.0), 89.0)));
                float golden = n * 2.399963;
                field = 1.0 - smoothstep(0.015, 0.14, abs(sin(angle - golden) * planarRadius));
              } else if (variant < 16.5) {
                vec2 c = fract(q * 3.0);
                field = step(0.66, max(c.x, c.y)) * (1.0 - smoothstep(0.0, 1.8, radius));
              } else if (variant < 17.5) {
                vec2 z = q * 0.72;
                for (int i = 0; i < 5; i++) {
                  z = abs(z) / max(dot(z, z), 0.36) - vec2(0.58, 0.42);
                }
                float curve = 0.5 + 0.5 * sin(length(z) * 3.0 + time * 0.7);
                float veil = smoothstep(0.18, 0.88, morphLabFbm(q * 1.25 + time * 0.04));
                field = mix(curve, veil, 0.35);
              } else if (variant < 18.5) {
                field = 0.5 + 0.5 * sin(sin(q.x * 3.0 + time) * 5.0 + cos(q.y * 4.0 - time) * 4.0 + q3.y);
              } else if (variant < 19.5) {
                vec2 a = vec2(morphLabFbm(q + time * 0.07), morphLabFbm(q.yx - time * 0.09));
                vec2 b = vec2(morphLabFbm(q * 1.7 - a), morphLabFbm(q.yx * 1.7 + a));
                field = smoothstep(0.25, 0.85, length(a - b));
              } else if (variant < 20.5) {
                vec2 c = fract(q * 5.0) - 0.5;
                field = morphLabLine(min(abs(c.x), abs(c.y)) - 0.12 * morphLabFbm(q * 2.0), 0.08);
              } else if (variant < 21.5) {
                field = smoothstep(0.18, 0.95, morphLabFbm(q * 2.5 + vec2(time * 0.08, -time * 0.05)));
              } else if (variant < 22.5) {
                field = 0.5 + 0.5 * sin(log(radius + 0.04) * 11.0 + angle * 9.0 + time * 1.6);
              } else if (variant < 23.5) {
                vec2 folded = abs(fract(q * 2.0 + 0.5) - 0.5);
                field = max(morphLabCircleStroke(folded, 0.28, 0.035), 0.5 + 0.5 * sin(morphLabFbm(folded * 8.0) * 9.0 + time));
              } else {
                vec2 z = q * 0.6;
                float trap = 9.0;
                for (int i = 0; i < 5; i++) {
                  z = abs(z) / max(dot(z, z), 0.18) - vec2(0.54 + 0.1 * sin(time), 0.48);
                  trap = min(trap, abs(length(z) - 0.42));
                }
                field = 1.0 - smoothstep(0.02, 0.22, trap);
              }
              return clamp(field, 0.0, 1.0);
            }

            float morphLabFavoriteField(float variant, vec3 p, float time) {
              vec2 q = p.xz;
              float radius = max(length(q), 0.001);
              float angle = atan(q.y, q.x);
              float y = p.y;
              float breathe = 0.5 + 0.5 * sin(time * 0.8 + radius * 1.7);
              float field = 0.0;
              if (variant < 0.5) {
                float braidA = morphLabLine(sin(angle * 5.0 + radius * 6.0 - time * 1.4), 0.13);
                float braidB = morphLabLine(sin(angle * -4.0 + radius * 5.2 + time * 1.1), 0.11);
                field = max(braidA, braidB) * (0.45 + 0.55 * morphLabFbm(q * 1.4 + time * 0.08));
              } else if (variant < 1.5) {
                field = morphLabLine(sin(log(radius + 0.04) * 8.0 + angle * 7.0 - time * 1.8), 0.17);
                field = max(field, morphLabCircleStroke(q, 0.35 + 0.18 * sin(time + y), 0.045));
              } else if (variant < 2.5) {
                float ring = morphLabCircleStroke(q, fract(radius * 1.7 - time * 0.25) * 0.9 + 0.1, 0.05);
                field = max(ring, morphLabLine(sin(angle * 9.0 + time), 0.12));
              } else if (variant < 3.5) {
                vec2 warp = vec2(morphLabFbm(q * 1.6 + time * 0.1), morphLabFbm(q.yx * 1.8 - time * 0.09));
                field = morphLabLine(sin((q.x + warp.x) * 5.5 + (q.y + warp.y) * 3.5 + time), 0.16);
              } else if (variant < 4.5) {
                vec2 folded = morphLabFoldHex(q * 2.2 + time * 0.04);
                field = max(morphLabCircleStroke(folded, 0.23 + 0.06 * breathe, 0.035), morphLabLine(sin(angle * 8.0 + radius * 4.0), 0.12));
              } else if (variant < 5.5) {
                vec2 folded = morphLabFoldSquare(q * 2.6 + vec2(time * 0.04, -time * 0.03));
                field = max(morphLabLine(folded.x - folded.y, 0.055), morphLabLine(folded.x + folded.y - 0.42, 0.05));
              } else if (variant < 6.5) {
                vec2 folded = morphLabFoldHex(q * 2.1);
                float girih = max(morphLabLine(sin((folded.x + folded.y) * 22.0 + time), 0.18), morphLabCircleStroke(folded, 0.26 + 0.05 * breathe, 0.035));
                field = girih * (0.65 + 0.35 * sin(y * 3.0 + time));
              } else if (variant < 7.5) {
                vec2 folded = morphLabFoldHex(q * 1.9 + time * 0.03);
                field = max(morphLabCircleStroke(folded, 0.2 + 0.12 * sin(radius * 4.0 - time), 0.04), morphLabLine(sin(angle * 10.0 + radius * 5.0), 0.1));
              } else if (variant < 8.5) {
                vec2 folded = morphLabFoldHex(q * 2.4);
                field = max(morphLabLine(sin(folded.x * 26.0 + time), 0.16), morphLabLine(sin(folded.y * 26.0 - time * 0.8), 0.16));
              } else if (variant < 9.5) {
                float spiral = morphLabLine(sin(radius * 7.0 + angle * 12.0 - time * 1.2), 0.14);
                vec2 folded = morphLabFoldHex(q * 1.5);
                field = max(spiral, morphLabCircleStroke(folded, 0.28, 0.035));
              } else if (variant < 10.5) {
                vec2 warp = q + vec2(sin(q.y * 2.4 + time), cos(q.x * 2.1 - time)) * 0.32;
                field = morphLabLine(sin(log(length(warp) + 0.05) * 9.0 + atan(warp.y, warp.x) * 6.0), 0.14);
              } else if (variant < 11.5) {
                float rings = morphLabLine(sin(radius * 10.0 - time * 1.5), 0.13);
                float petals = morphLabLine(sin(angle * 12.0 + sin(radius * 3.0 + time) * 2.0), 0.12);
                field = max(rings, petals);
              } else if (variant < 12.5) {
                vec2 folded = morphLabFoldSquare(q * 1.8 + morphLabFbm(q + time * 0.07) * 0.18);
                field = max(morphLabLine(folded.x, 0.06), morphLabLine(folded.y, 0.06)) * (0.7 + 0.3 * breathe);
              } else if (variant < 13.5) {
                float helixA = morphLabLine(sin(y * 4.0 + angle * 3.0 + time * 1.2), 0.13);
                float helixB = morphLabLine(sin(y * 4.0 - angle * 3.0 - time * 1.1), 0.13);
                field = max(helixA, helixB) * (1.0 - smoothstep(0.4, 5.5, radius));
              } else if (variant < 14.5) {
                float foldedAngle = abs(fract((angle + 3.14159) / 6.28318 * 6.0 + 0.5) - 0.5);
                field = morphLabLine(sin((radius + foldedAngle) * 9.0 + y * 2.0 - time), 0.14);
              } else if (variant < 15.5) {
                vec3 k = vec3(sin(p.z + time), cos(p.x - time * 0.8), sin(p.y + radius));
                float klein = sin((p.x * k.x + p.y * k.y + p.z * k.z) * 3.4 + time);
                field = morphLabLine(klein, 0.16);
              } else if (variant < 16.5) {
                vec2 aurora = q + vec2(morphLabFbm(q + time * 0.08), morphLabFbm(q.yx - time * 0.06));
                field = smoothstep(0.35, 0.95, morphLabFbm(aurora * 2.0 + vec2(0.0, y * 0.4)));
              } else if (variant < 17.5) {
                vec2 cell = abs(fract(q * 3.2 + time * 0.04) - 0.5);
                float cellular = 1.0 - smoothstep(0.1, 0.38, length(cell));
                field = max(cellular, morphLabLine(sin((cell.x - cell.y) * 30.0 + time), 0.18));
              } else if (variant < 18.5) {
                float klein = sin(p.x * 3.0 + sin(p.z * 2.2 + time) + cos(p.y * 2.0 - time));
                float ribbon = morphLabLine(sin(angle * 5.0 + radius * 7.0 + time), 0.13);
                field = max(morphLabLine(klein, 0.16), ribbon);
              } else {
                float harmonic = sin(p.x * 2.1 + time) + sin(p.y * 2.7 - time * 0.7) + sin(p.z * 2.4 + radius);
                float tunnel = morphLabLine(sin(log(radius + 0.05) * 10.0 + harmonic), 0.17);
                field = max(tunnel, morphLabCircleStroke(q, 0.45 + 0.08 * sin(harmonic), 0.04));
              }
              return clamp(field, 0.0, 1.0);
            }

            float morphLabExperimentalField(float mode, vec3 center, vec3 pivot, float time) {
              vec3 p = center - pivot;
              float idlePhase = time * 0.2;
              p.xz += vec2(sin(idlePhase * 1.3), cos(idlePhase * 1.1)) * 0.2;
              p.y += sin(idlePhase * 1.7 + length(p.xz)) * 0.08;
              float frequency = 2.5;
              if (mode > 49.5) {
                return morphLabFavoriteField(mode - 50.0, p, time);
              }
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
              if (mode > 24.5) {
                return morphLabDeepFractalField(mode - 25.0, p, time);
              }
              float points = 8.0;
              if (mode > 20.5) { points = 10.0; }
              if (mode > 21.5) { points = 12.0; }
              if (mode > 22.5) { points = 16.0; }
              vec2 q = fract(p.xz * frequency + 0.5) - 0.5;
              float radius = max(length(q), 0.001);
              float angle = atan(q.y, q.x);
              float starRadius = 0.25 + 0.1 * abs(cos(angle * points * 0.5 + time * 0.15));
              return clamp(max(morphLabCircleStroke(q, starRadius, 0.04), morphLabLine(sin(angle * points) * radius, 0.035)), 0.0, 1.0);
            }

            float morphLabRevealCoverage(float progress) {
              float p = clamp(progress, 0.0, 1.0);
              float opening = smoothstep(0.0, 0.25, p) * 0.28;
              float middle = smoothstep(0.25, 0.72, p) * 0.42;
              float late = smoothstep(0.72, 1.0, p) * 0.3;
              return clamp(opening + middle + late, 0.0, 1.0);
            }

            float morphLabRevealFillStage(float progress) {
              return smoothstep(0.34, 0.94, clamp(progress, 0.0, 1.0));
            }

            float morphLabRevealPatternThreshold(float progress) {
              return mix(0.98, -0.05, morphLabRevealCoverage(progress));
            }

            float morphLabFractalRevealMask(float mode, vec3 center, vec3 pivot, float time, float progress, float softness) {
              vec3 p = center - pivot;
              float safeSoftness = max(softness, 0.0001);
              float baseField = morphLabExperimentalField(mode, center, pivot, time);
              float patternThreshold = morphLabRevealPatternThreshold(progress);
              float baseMask = smoothstep(
                patternThreshold - safeSoftness * 0.72,
                patternThreshold + safeSoftness * 0.72,
                baseField
              );

              float detailStage = smoothstep(0.25, 0.86, progress);
              vec3 detailCenter = pivot + p * (1.0 + detailStage * 0.86);
              detailCenter.xz += normalize(p.xz + vec2(0.0001, 0.0002)) *
                sin(length(p.xz) * 1.7 + time * 0.6) *
                detailStage *
                0.18;
              float detailField = morphLabExperimentalField(
                mode,
                detailCenter,
                pivot,
                time + detailStage * 3.4
              );
              float detailThreshold = mix(0.92, 0.08, smoothstep(0.25, 0.95, progress));
              float detailMask = smoothstep(
                detailThreshold - safeSoftness * 0.52,
                detailThreshold + safeSoftness * 0.52,
                detailField
              );
              float filament = morphLabLine(
                detailField - baseField + sin(length(p) * 1.4 + time + progress * 5.2) * 0.08,
                0.12
              );

              float fillStage = morphLabRevealFillStage(progress);
              vec3 fillCenter = pivot + p * (0.58 + fillStage * 0.5);
              vec2 fillWarp = vec2(
                morphLabFbm(fillCenter.xz * 0.38 + time * 0.035),
                morphLabFbm(fillCenter.zx * 0.42 - time * 0.03)
              );
              float fillField = mix(
                morphLabFbm(fillCenter.xz * 0.32 + fillWarp * 0.72),
                1.0 - smoothstep(0.0, max(length(p), 0.001), length(fillCenter - pivot)),
                0.22
              );
              float fillMask = smoothstep(
                1.0 - fillStage,
                1.0 - fillStage + safeSoftness * 1.45,
                fillField
              );

              float stagedMask = max(baseMask, detailMask * (0.48 + filament * 0.52));
              stagedMask = max(stagedMask, fillMask * fillStage * 0.92);
              return clamp(mix(baseMask, stagedMask, detailStage), 0.0, 1.0);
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
          experimentalDisplacement: "float",
          experimentalDisplacementEnabled: "float",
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
              targetMask = morphLabFractalRevealMask(
                ${inputs.maskMode},
                ${inputs.gsplat}.center,
                ${inputs.center},
                ${inputs.time},
                ${inputs.progress},
                ${inputs.softness}
              );
              float radiusInfluence = 1.0 - smoothstep(
                ${inputs.radius} - max(${inputs.softness}, 0.0001),
                ${inputs.radius} + max(${inputs.softness}, 0.0001),
                distance(${inputs.gsplat}.center, ${inputs.center})
              );
              targetMask *= radiusInfluence;
            }
            if (${inputs.invert} > 0.5) {
              targetMask = 1.0 - targetMask;
            }
            float startBlend = smoothstep(0.0, 0.04, ${inputs.progress});
            float completionBlend = smoothstep(0.9, 1.0, ${inputs.progress});
            if (${inputs.maskMode} > 0.5) {
              completionBlend = smoothstep(0.96, 1.0, ${inputs.progress});
            }
            targetMask = mix(0.0, targetMask, startBlend);
            targetMask = mix(targetMask, 1.0, completionBlend);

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
            float displacementBand = edgeBand;
            if (${inputs.maskMode} > 0.5) {
              float patternEdge = morphLabLine(
                morphLabExperimentalField(
                  ${inputs.maskMode},
                  ${inputs.gsplat}.center,
                  ${inputs.center},
                  ${inputs.time}
                ) - morphLabRevealPatternThreshold(${inputs.progress}),
                max(${inputs.softness}, 0.0001) * 0.72
              );
              displacementBand = max(
                displacementBand,
                patternEdge * (1.0 - step(0.999, ${inputs.progress}))
              );
              float detailStage = smoothstep(0.25, 0.86, ${inputs.progress});
              float detailEdge = morphLabLine(
                morphLabExperimentalField(
                  ${inputs.maskMode},
                  ${inputs.gsplat}.center + normalize(${inputs.gsplat}.center - ${inputs.center} + vec3(0.0001)) * detailStage * 0.12,
                  ${inputs.center},
                  ${inputs.time} + detailStage * 3.4
                ) - morphLabRevealPatternThreshold(${inputs.progress}),
                max(${inputs.softness}, 0.0001) * 0.72
              );
              edgeBand = max(edgeBand, detailEdge * detailStage * (1.0 - step(0.999, ${inputs.progress})));
            }

            if (${inputs.experimentalDisplacementEnabled} > 0.5 && ${inputs.role} > 0.5) {
              vec3 displacementP = ${inputs.gsplat}.center - ${inputs.center};
              vec3 radialDirection = normalize(displacementP + vec3(0.0001, 0.0002, 0.0003));
              vec3 fractalDirection = normalize(vec3(
                sin(displacementP.y * 2.3 + ${inputs.time}),
                cos(displacementP.z * 1.9 - ${inputs.time} * 0.7),
                sin(displacementP.x * 2.1 + ${inputs.time} * 0.5)
              ) + radialDirection * 0.7);
              float displacementSettle = 1.0 - smoothstep(0.78, 1.0, ${inputs.progress});
              ${outputs.gsplat}.center = ${inputs.gsplat}.center +
                fractalDirection *
                ${inputs.experimentalDisplacement} *
                displacementBand *
                displacementSettle;
            }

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
        experimentalDisplacement: experimentalDisplacementUniform,
        experimentalDisplacementEnabled: experimentalDisplacementEnabledUniform,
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
      experimentalDisplacementEnabledUniform.value = settings.experimentalFractalDisplacementEnabled
        ? 1
        : 0;
      experimentalDisplacementUniform.value = settings.experimentalFractalDisplacementMeters;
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
    case "mandelbulbBloom":
      return 25;
    case "mengerTunnel":
      return 26;
    case "juliaOrbitWeb":
      return 27;
    case "kleinBottleFlow":
      return 28;
    case "hypercubeLattice":
      return 29;
    case "strangeAttractorFog":
      return 30;
    case "lyapunovGarden":
      return 31;
    case "voronoiNebula":
      return 32;
    case "ridgedNoiseTemple":
      return 33;
    case "curlStorm":
      return 34;
    case "quaternionRose":
      return 35;
    case "recursiveTorusKnots":
      return 36;
    case "perlinMarbleVeins":
      return 37;
    case "cellularPulseField":
      return 38;
    case "interferenceMoire":
      return 39;
    case "phyllotaxisVortex":
      return 40;
    case "cantorDustVeil":
      return 41;
    case "dragonCurveLattice":
      return 42;
    case "lissajousKnotField":
      return 43;
    case "reactionDiffusionSkin":
      return 44;
    case "worleyCrackleShells":
      return 45;
    case "simplexAurora":
      return 46;
    case "logarithmicShellCascade":
      return 47;
    case "kaleidoNoiseCathedral":
      return 48;
    case "orbitTrapMandala":
      return 49;
    case "braidedRibbonTunnel":
      return 50;
    case "radialRibbonBloom":
      return 51;
    case "ribbonPortalBloom":
      return 52;
    case "domainRibbonCurl":
      return 53;
    case "ribbonRosetteField":
      return 54;
    case "latticeVortexCurtain":
      return 55;
    case "breathingGirihLattice":
      return 56;
    case "girihBloomTunnel":
      return 57;
    case "girihWaveCascade":
      return 58;
    case "spiralGirihCurtain":
      return 59;
    case "domainTunnelWeave":
      return 60;
    case "echoingRosetteTunnel":
      return 61;
    case "foldedSilkGrid":
      return 62;
    case "doubleHelixLattice":
      return 63;
    case "moebiusBloomLattice":
      return 64;
    case "breathingKleinGrid":
      return 65;
    case "auroraRibbonVeil":
      return 66;
    case "cellularRibbonBloom":
      return 67;
    case "kleinRibbonBloom":
      return 68;
    case "harmonicKleinBloom":
      return 69;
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
