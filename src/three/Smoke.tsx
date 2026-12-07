import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const vert = /* glsl */ `
  uniform float uTime;
  uniform float uScale;
  attribute float aSeed;
  attribute float aSize;
  varying float vSeed;
  varying float vLife;
  void main() {
    float speed = 0.05 + aSeed * 0.07;
    float h = 7.0;
    float y = mod(position.y + uTime * speed * 3.0 + aSeed * h, h) - h * 0.5;
    vec3 p = position;
    p.y = y;
    p.x += sin(uTime * 0.12 + aSeed * 40.0 + y * 0.35) * 0.9;
    p.z += cos(uTime * 0.1 + aSeed * 25.0 + y * 0.3) * 0.9;
    vLife = smoothstep(-h * 0.5, -h * 0.5 + 1.6, y) * (1.0 - smoothstep(h * 0.5 - 2.2, h * 0.5, y));
    vSeed = aSeed;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = aSize * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`
const frag = /* glsl */ `
  uniform float uTime;
  uniform float uAlpha;
  varying float vSeed;
  varying float vLife;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
  }
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float a = vSeed * 6.2831;
    uv = mat2(cos(a), -sin(a), sin(a), cos(a)) * uv;
    float d = length(uv) * 2.0;
    float soft = smoothstep(1.0, 0.1, d);
    float n = noise(uv * 3.2 + vSeed * 20.0 + uTime * 0.05);
    float n2 = noise(uv * 6.5 - vSeed * 11.0 - uTime * 0.04);
    float alpha = soft * (0.35 + 0.65 * n * (0.6 + 0.4 * n2)) * vLife * uAlpha;
    vec3 col = mix(vec3(0.34, 0.35, 0.38), vec3(0.78, 0.79, 0.82), n2);
    gl_FragColor = vec4(col, alpha);
  }
`

/** GPU-animated volumetric-looking smoke: soft noisy billboards drifting upward. Monochrome grey. */
export function Smoke({ count, animate }: { count: number; animate: boolean }) {
  const mat = useRef<THREE.ShaderMaterial>(null)
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    const size = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const r = 1.2 + Math.random() * 3.6
      const a = Math.random() * Math.PI * 2
      pos[i * 3] = Math.cos(a) * r
      pos[i * 3 + 1] = Math.random() * 7
      pos[i * 3 + 2] = Math.sin(a) * r - 1.5
      seed[i] = Math.random()
      size[i] = 260 + Math.random() * 420
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    return g
  }, [count])
  useEffect(() => () => geo.dispose(), [geo])

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uAlpha: { value: 0.14 }, uScale: { value: 1 } }),
    [],
  )
  useFrame((state, delta) => {
    if (!mat.current) return
    if (animate) uniforms.uTime.value += delta
    uniforms.uScale.value = state.size.height * 0.0016 * state.gl.getPixelRatio()
  })
  return (
    <points geometry={geo} frustumCulled={false} renderOrder={-1}>
      <shaderMaterial
        ref={mat}
        vertexShader={vert}
        fragmentShader={frag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  )
}
