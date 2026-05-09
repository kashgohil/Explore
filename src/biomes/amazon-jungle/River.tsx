import { useMemo } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * Rio Negro — "black water" river. Real Rio Negro is stained dark by tannins
 * from decaying leaves; almost like over-steeped tea. We approximate this
 * with a near-black base, a high specular highlight, and a sampled water
 * normal map blended with cheap sin-noise so the surface is animated and
 * detailed without paying the price of a full Gerstner sim.
 *
 * Normal map source: the standard three.js examples water normal — a
 * high-res tileable wave normal map used in countless demos.
 */
const NORMAL_URL = 'https://threejs.org/examples/textures/waternormals.jpg'

export function River() {
  const normalMap = useLoader(THREE.TextureLoader, NORMAL_URL)
  useMemo(() => {
    normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping
  }, [normalMap])

  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(220, 9, 1, 1)
    g.rotateX(-Math.PI / 2)
    return g
  }, [])

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(0.3, 0.9, 0.2).normalize() },
        uSunColor: { value: new THREE.Color('#fff2d6') },
        uBase: { value: new THREE.Color('#070905') }, // tannin-stained near-black
        uFogColor: { value: new THREE.Color('#7da37a') },
        uFogNear: { value: 8 },
        uFogFar: { value: 95 },
        uNormalMap: { value: normalMap },
      },
      vertexShader: /* glsl */`
        varying vec3 vWorld;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorld = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */`
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uBase;
        uniform vec3 uFogColor;
        uniform float uFogNear;
        uniform float uFogFar;
        uniform sampler2D uNormalMap;
        varying vec3 vWorld;

        // Sample the normal map at two scales/scrolls and combine — gives a
        // rich tessellated wave pattern without obvious tiling.
        vec3 sampleN(vec2 uv) {
          vec2 uvA = uv * 0.05 + vec2(uTime * 0.012, uTime * 0.008);
          vec2 uvB = uv * 0.11 + vec2(-uTime * 0.009, uTime * 0.014);
          vec3 nA = texture2D(uNormalMap, uvA).xyz * 2.0 - 1.0;
          vec3 nB = texture2D(uNormalMap, uvB).xyz * 2.0 - 1.0;
          // Tangent-space normals are around (0,0,1) — blend XY only and
          // re-normalize so the surface stays mostly upward facing.
          return normalize(vec3((nA.xy + nB.xy) * 0.6, 1.0));
        }

        void main() {
          vec2 uv = vWorld.xz;
          vec3 N = sampleN(uv);
          // Bring world-up back: tangent-space N has Z=up, but our plane is
          // in XZ — swap so Y is up in world.
          N = normalize(vec3(N.x, N.z, N.y));

          vec3 V = normalize(cameraPosition - vWorld);
          vec3 H = normalize(uSunDir + V);
          float spec = pow(max(dot(N, H), 0.0), 110.0);
          float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);

          vec3 col = uBase
            + uSunColor * spec * 1.8
            + vec3(0.05, 0.08, 0.07) * fres;
          col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, length(cameraPosition - vWorld)));
          gl_FragColor = vec4(col, 0.97);
        }
      `,
    })
  }, [normalMap])

  useFrame((_, dt) => {
    material.uniforms.uTime.value += dt
  })

  return <mesh geometry={geometry} material={material} position={[0, -0.9, 0]} />
}
