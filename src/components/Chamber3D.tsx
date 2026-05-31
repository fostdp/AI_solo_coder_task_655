import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { useSimulationStore } from '../store/simulationStore'

const Chamber3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const plasmaParticlesRef = useRef<THREE.Points | null>(null)
  const substrateRef = useRef<THREE.Mesh | null>(null)
  const glowRef = useRef<THREE.Mesh | null>(null)
  const animationRef = useRef<number | null>(null)

  const { params, plasma, deposition, powder } = useSimulationStore()

  useEffect(() => {
    if (!containerRef.current) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0a0a1a)
    scene.fog = new THREE.Fog(0x0a0a1a, 5, 15)
    sceneRef.current = scene

    const camera = new THREE.PerspectiveCamera(
      60,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      1000
    )
    camera.position.set(3, 2.5, 4)
    cameraRef.current = camera

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    containerRef.current.appendChild(renderer.domElement)
    rendererRef.current = renderer

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.minDistance = 2
    controls.maxDistance = 10
    controls.maxPolarAngle = Math.PI / 2.1
    controlsRef.current = controls

    const ambientLight = new THREE.AmbientLight(0x404050, 0.5)
    scene.add(ambientLight)

    const mainLight = new THREE.DirectionalLight(0xffffff, 1)
    mainLight.position.set(5, 10, 5)
    mainLight.castShadow = true
    mainLight.shadow.mapSize.width = 2048
    mainLight.shadow.mapSize.height = 2048
    scene.add(mainLight)

    const chamberGroup = new THREE.Group()
    scene.add(chamberGroup)

    const chamberGeometry = new THREE.BoxGeometry(4, 3.5, 3)
    const chamberEdges = new THREE.EdgesGeometry(chamberGeometry)
    const chamberLine = new THREE.LineSegments(
      chamberEdges,
      new THREE.LineBasicMaterial({ color: 0x4a90d9, transparent: true, opacity: 0.6 })
    )
    chamberGroup.add(chamberLine)

    const wallMaterial = new THREE.MeshPhongMaterial({
      color: 0x1a1a2e,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
    })
    const chamberWalls = new THREE.Mesh(chamberGeometry, wallMaterial)
    chamberGroup.add(chamberWalls)

    const topElectrodeGeometry = new THREE.BoxGeometry(3, 0.08, 2)
    const topElectrodeMaterial = new THREE.MeshStandardMaterial({
      color: 0x5a5a6a,
      metalness: 0.8,
      roughness: 0.2,
    })
    const topElectrode = new THREE.Mesh(topElectrodeGeometry, topElectrodeMaterial)
    topElectrode.position.y = 1.2
    topElectrode.castShadow = true
    chamberGroup.add(topElectrode)

    const showerHeadGeometry = new THREE.CylinderGeometry(1.2, 1.2, 0.05, 32)
    const showerHeadMaterial = new THREE.MeshStandardMaterial({
      color: 0x7a7a8a,
      metalness: 0.9,
      roughness: 0.1,
    })
    const showerHead = new THREE.Mesh(showerHeadGeometry, showerHeadMaterial)
    showerHead.position.y = 0.9
    showerHead.castShadow = true
    chamberGroup.add(showerHead)

    const substrateGeometry = new THREE.BoxGeometry(2, 0.1, 1.5)
    const substrateMaterial = new THREE.MeshStandardMaterial({
      color: 0x2a4a6a,
      metalness: 0.3,
      roughness: 0.5,
    })
    const substrate = new THREE.Mesh(substrateGeometry, substrateMaterial)
    substrate.position.y = -1.2
    substrate.castShadow = true
    substrate.receiveShadow = true
    chamberGroup.add(substrate)
    substrateRef.current = substrate

    const susceptorGeometry = new THREE.CylinderGeometry(1.3, 1.3, 0.15, 32)
    const susceptorMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b4513,
      metalness: 0.2,
      roughness: 0.7,
    })
    const susceptor = new THREE.Mesh(susceptorGeometry, susceptorMaterial)
    susceptor.position.y = -1.35
    susceptor.castShadow = true
    susceptor.receiveShadow = true
    chamberGroup.add(susceptor)

    const particleCount = 2000
    const particleGeometry = new THREE.BufferGeometry()
    const positions = new Float32Array(particleCount * 3)
    const colors = new Float32Array(particleCount * 3)
    const sizes = new Float32Array(particleCount)

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3
      positions[i3] = (Math.random() - 0.5) * 2.5
      positions[i3 + 1] = (Math.random() - 0.3) * 1.8
      positions[i3 + 2] = (Math.random() - 0.5) * 2

      const color = new THREE.Color()
      color.setHSL(0.55 + Math.random() * 0.15, 0.8 + Math.random() * 0.2, 0.5 + Math.random() * 0.3)
      colors[i3] = color.r
      colors[i3 + 1] = color.g
      colors[i3 + 2] = color.b

      sizes[i] = Math.random() * 2 + 1
    }

    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    particleGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

    const particleMaterial = new THREE.PointsMaterial({
      size: 0.03,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    })

    const plasmaParticles = new THREE.Points(particleGeometry, particleMaterial)
    chamberGroup.add(plasmaParticles)
    plasmaParticlesRef.current = plasmaParticles

    const glowGeometry = new THREE.CylinderGeometry(1.5, 1.5, 1.5, 32, 1, true)
    const glowMaterial = new THREE.ShaderMaterial({
      uniforms: {
        glowColor: { value: new THREE.Color(0x00aaff) },
        power: { value: 0.5 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        uniform float power;
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          float intensity = pow(0.7 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
          float heightFactor = 1.0 - abs(vPosition.y) / 1.0;
          gl_FragColor = vec4(glowColor, intensity * power * heightFactor * 0.5);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })

    const glow = new THREE.Mesh(glowGeometry, glowMaterial)
    glow.position.y = 0
    chamberGroup.add(glow)
    glowRef.current = glow

    const animate = () => {
      animationRef.current = requestAnimationFrame(animate)
      controls.update()

      if (plasmaParticlesRef.current) {
        const positions = plasmaParticlesRef.current.geometry.attributes.position.array as Float32Array
        const time = Date.now() * 0.001

        for (let i = 0; i < particleCount; i++) {
          const i3 = i * 3
          positions[i3] += Math.sin(time + i * 0.1) * 0.002
          positions[i3 + 1] += Math.cos(time + i * 0.15) * 0.003
          positions[i3 + 2] += Math.sin(time + i * 0.2) * 0.002

          positions[i3] = Math.max(-1.25, Math.min(1.25, positions[i3]))
          positions[i3 + 1] = Math.max(-0.9, Math.min(0.9, positions[i3 + 1]))
          positions[i3 + 2] = Math.max(-1, Math.min(1, positions[i3 + 2]))
        }
        plasmaParticlesRef.current.geometry.attributes.position.needsUpdate = true
      }

      if (glowRef.current) {
        const material = glowRef.current.material as THREE.ShaderMaterial
        const targetPower = Math.min(1, params.rfPower / 300)
        material.uniforms.power.value += (targetPower - material.uniforms.power.value) * 0.05
      }

      renderer.render(scene, camera)
    }
    animate()

    const handleResize = () => {
      if (!containerRef.current || !camera || !renderer) return
      camera.aspect = containerRef.current.clientWidth / containerRef.current.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
      renderer.dispose()
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement)
      }
    }
  }, [])

  useEffect(() => {
    if (plasmaParticlesRef.current) {
      const material = plasmaParticlesRef.current.material as THREE.PointsMaterial
      const targetOpacity = 0.3 + (plasma.electronDensity / 1e16) * 0.7
      material.opacity = Math.min(0.9, targetOpacity)
    }

    if (glowRef.current) {
      const material = glowRef.current.material as THREE.ShaderMaterial
      const hue = 0.55 - (plasma.ionEnergy / 50) * 0.2
      material.uniforms.glowColor.value.setHSL(hue, 0.9, 0.6)
    }

    if (substrateRef.current) {
      const material = substrateRef.current.material as THREE.MeshStandardMaterial
      const thicknessFactor = Math.min(1, deposition.thickness / 100)
      material.color.setHSL(0.58, 0.4 + thicknessFactor * 0.3, 0.3 + thicknessFactor * 0.2)
    }
  }, [plasma, deposition])

  return (
    <div
      ref={containerRef}
      className="w-full h-full rounded-xl overflow-hidden border border-slate-700/50 bg-slate-900/50"
    />
  )
}

export default Chamber3D
