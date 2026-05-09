import * as THREE from 'three'

/**
 * Returns a vertex-shader chunk that sways geometry based on world position
 * and a vertex-color "stiffness" channel (red = trunk = rigid, green = leaves
 * = flexible). Uses a sum-of-sines + low-frequency noise for natural motion.
 *
 * Usage with onBeforeCompile to inject into a MeshStandardMaterial.
 */
export function createWindMaterial(base: THREE.MeshStandardMaterial, opts: {
  amplitude: number
  frequency: number
}): THREE.MeshStandardMaterial {
  const uniforms = {
    uTime: { value: 0 },
    uAmplitude: { value: opts.amplitude },
    uFrequency: { value: opts.frequency },
  }

  base.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime
    shader.uniforms.uAmplitude = uniforms.uAmplitude
    shader.uniforms.uFrequency = uniforms.uFrequency

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uAmplitude;
        uniform float uFrequency;
        `,
      )
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = vec3( position );
         // Stiffness from vertex color: instance trunks paint red, leaves paint green
         float flex = 1.0 - color.r;
         vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
         float t = uTime * uFrequency;
         float sway =
            sin(t + wp.x * 0.35) * 0.6 +
            sin(t * 1.3 + wp.z * 0.27) * 0.4 +
            sin(t * 2.1 + wp.x * 0.9 + wp.z * 0.7) * 0.15;
         float h = clamp(transformed.y * 0.12, 0.0, 1.0);
         transformed.x += sway * uAmplitude * flex * h;
         transformed.z += sway * 0.6 * uAmplitude * flex * h;
        `,
      )
  }
  // Tag so we can find and tick uniforms each frame
  ;(base as unknown as { __wind?: typeof uniforms }).__wind = uniforms
  base.vertexColors = true
  return base
}

export function tickWindMaterial(mat: THREE.Material, time: number) {
  const u = (mat as unknown as { __wind?: { uTime: { value: number } } }).__wind
  if (u) u.uTime.value = time
}
