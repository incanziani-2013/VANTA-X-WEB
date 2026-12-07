import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { heroStore, ZOOM_MAX, ZOOM_MIN } from './heroStore'
import { Smoke } from './Smoke'
import { useSettings } from '../state/SettingsContext'
import { unlockEgg } from '../utils/eggs'

interface SceneProps {
  quality: 'high' | 'low'
  animate: boolean
}

const chrome = {
  color: '#d9dadd',
  metalness: 1,
  roughness: 0.14,
  envMapIntensity: 1.35,
} as const

function Sculpture({ quality, animate }: SceneProps) {
  const group = useRef<THREE.Group>(null)
  const knob = useRef<THREE.Mesh>(null)
  const core = useRef<THREE.Mesh>(null)
  const hover = useRef(false)
  const geo = useMemo(
    () => new THREE.TorusKnotGeometry(0.95, 0.3, quality === 'high' ? 280 : 140, quality === 'high' ? 36 : 18, 2, 3),
    [quality],
  )
  useEffect(() => () => geo.dispose(), [geo])

  useFrame((_, delta) => {
    const g = group.current
    if (!g) return
    const s = heroStore
    if (!s.dragging) {
      if (animate) {
        s.rotY += (0.12 + s.velY) * delta
        s.rotX += s.velX * delta
      } else {
        s.rotY += s.velY * delta
        s.rotX += s.velX * delta
      }
      s.velX *= 0.93
      s.velY *= 0.93
    }
    s.rotX = Math.max(-1.1, Math.min(1.1, s.rotX))
    g.rotation.set(s.rotX, s.rotY, 0)
    s.burst *= 0.95
    const target = (hover.current ? 1.06 : 1) * (1 + s.burst * 0.18) * (1 - s.scroll * 0.35)
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, target, 0.08))
    if (core.current) core.current.rotation.y += delta * 0.8
    if (knob.current) {
      const m = knob.current.material as THREE.MeshStandardMaterial
      m.roughness = THREE.MathUtils.lerp(m.roughness, hover.current ? 0.05 : 0.14, 0.1)
    }
  })

  return (
    <group
      ref={group}
      onPointerOver={() => {
        hover.current = true
        document.body.dataset.heroHover = '1'
        heroStore.invalidate()
      }}
      onPointerOut={() => {
        hover.current = false
        delete document.body.dataset.heroHover
      }}
      onDoubleClick={() => {
        heroStore.burst = 1.6
        unlockEgg('sculpture', 'Resonance. The object remembers.')
      }}
    >
      <mesh ref={knob} geometry={geo}>
        <meshStandardMaterial {...chrome} />
      </mesh>
      <mesh ref={core} scale={0.28}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1.6} wireframe />
      </mesh>
    </group>
  )
}

function Rings({ animate, quality }: SceneProps) {
  const refs = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)]
  const beads = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)]
  const radii = [2.1, 2.7, 3.35]
  const seg = quality === 'high' ? 220 : 100
  useFrame((state, delta) => {
    const s = heroStore
    const spread = 1 + s.scroll * 0.55 + s.burst * 0.25
    refs.forEach((r, i) => {
      const m = r.current
      if (!m) return
      if (animate) {
        m.rotation.x += delta * (0.07 + i * 0.03) * (i % 2 ? -1 : 1)
        m.rotation.y += delta * (0.05 + i * 0.02)
      }
      m.scale.setScalar(THREE.MathUtils.lerp(m.scale.x, spread, 0.08))
      const b = beads[i].current
      if (b) {
        const a = (animate ? state.clock.elapsedTime : 0) * (0.5 - i * 0.12) + i * 2
        b.position.set(Math.cos(a) * radii[i], Math.sin(a) * radii[i], 0)
      }
    })
  })
  return (
    <>
      {radii.map((r, i) => (
        <mesh key={r} ref={refs[i]} rotation={[Math.PI / 2 + i * 0.5, i * 0.7, i * 0.3]}>
          <torusGeometry args={[r, i === 1 ? 0.014 : 0.009, 12, seg]} />
          <meshStandardMaterial color="#c8cacf" metalness={1} roughness={0.22} envMapIntensity={1.2} />
          <mesh ref={beads[i]}>
            <sphereGeometry args={[0.05 + i * 0.01, 20, 20]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1.4} />
          </mesh>
        </mesh>
      ))}
    </>
  )
}

function CameraRig({ animate }: { animate: boolean }) {
  const { camera, pointer, size } = useThree()
  const aspect = size.width / Math.max(1, size.height)
  const fit = aspect < 1.1 ? 1 + (1.1 - aspect) * 1.7 : 1 // keep the sculpture inside narrow (mobile) viewports
  const look = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const s = heroStore
    s.zoom = THREE.MathUtils.clamp(s.zoom, ZOOM_MIN, ZOOM_MAX)
    const dist = (7.2 / s.zoom) * fit + s.scroll * 2.4
    const px = animate ? pointer.x * 0.9 : 0
    const py = animate ? pointer.y * 0.5 : 0
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, px, 0.045)
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0.4 + py - s.scroll * 0.6, 0.045)
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, dist, 0.06)
    look.set(0, 0, 0)
    camera.lookAt(look)
  })
  return null
}

function Invalidator() {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    heroStore.invalidate = invalidate
    return () => {
      heroStore.invalidate = () => {}
    }
  }, [invalidate])
  return null
}

function Lights({ quality }: { quality: 'high' | 'low' }) {
  return (
    <>
      <ambientLight intensity={0.12} />
      <spotLight position={[4, 6, 5]} angle={0.5} penumbra={1} intensity={90} color="#ffffff" />
      <pointLight position={[-5, -2, -3]} intensity={18} color="#b8bbc2" />
      <Environment resolution={quality === 'high' ? 256 : 128} frames={1}>
        <color attach="background" args={['#050506']} />
        <Lightformer form="rect" intensity={7} position={[0, 5, -6]} scale={[14, 2.2, 1]} />
        <Lightformer form="rect" intensity={4} position={[-6, 1, 2]} rotation-y={Math.PI / 2} scale={[8, 1.2, 1]} />
        <Lightformer form="rect" intensity={3.2} position={[6, -1, 3]} rotation-y={-Math.PI / 2} scale={[6, 4, 1]} />
        <Lightformer form="ring" intensity={4} position={[0, 0, 7]} scale={4} />
        <Lightformer form="circle" intensity={2} position={[0, -5, 0]} rotation-x={Math.PI / 2} scale={6} />
      </Environment>
    </>
  )
}

export default function HeroScene({ visible }: { visible: boolean }) {
  const { quality, reducedMotion } = useSettings()
  const animate = !reducedMotion
  const wrap = useRef<HTMLDivElement>(null)

  // Mouse/touch drag rotation + ctrl/pinch wheel zoom (plain wheel keeps scrolling the page).
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    let last: { x: number; y: number } | null = null
    const down = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY }
      heroStore.dragging = true
      el.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!last) return
      const dx = e.clientX - last.x
      const dy = e.clientY - last.y
      last = { x: e.clientX, y: e.clientY }
      heroStore.rotY += dx * 0.008
      heroStore.rotX += dy * 0.008
      heroStore.velY = dx * 0.35
      heroStore.velX = dy * 0.35
      heroStore.invalidate()
    }
    const up = (e: PointerEvent) => {
      last = null
      heroStore.dragging = false
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
      heroStore.invalidate()
    }
    const wheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return
      e.preventDefault()
      heroStore.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, heroStore.zoom - e.deltaY * 0.004))
      heroStore.invalidate()
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
      heroStore.dragging = false
    }
  }, [])

  const low = quality === 'low'
  return (
    <div ref={wrap} className="hero-canvas" data-cursor="drag">
      <Canvas
        frameloop={!visible ? 'never' : animate ? 'always' : 'demand'}
        dpr={low ? [1, 1.25] : [1, 1.75]}
        camera={{ position: [0, 0.4, 7.2], fov: 38, near: 0.1, far: 40 }}
        gl={{ antialias: !low, powerPreference: 'high-performance', alpha: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
        }}
      >
        <fog attach="fog" args={['#050506', 7, 17]} />
        <Invalidator />
        <CameraRig animate={animate} />
        <Suspense fallback={null}>
          <Lights quality={quality} />
          <Sculpture quality={quality} animate={animate} />
          <Rings quality={quality} animate={animate} />
          <Smoke count={low ? 46 : 110} animate={animate} />
          <Sparkles count={low ? 50 : 140} scale={[11, 7, 7]} size={low ? 2 : 2.4} speed={animate ? 0.25 : 0} opacity={0.55} color="#ffffff" />
        </Suspense>
      </Canvas>
    </div>
  )
}
