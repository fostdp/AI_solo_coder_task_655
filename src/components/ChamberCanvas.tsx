import { useEffect, useRef, useMemo } from 'react'
import { useSimulationStore } from '../store/simulationStore'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  type: 'electron' | 'ion' | 'precursor' | 'powder'
  life: number
}

export default function ChamberCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const particlesRef = useRef<Particle[]>([])
  const powderParticlesRef = useRef<Particle[]>([])
  const animationRef = useRef<number>(0)

  const { isRunning, params, plasma, deposition, powder } = useSimulationStore()

  const chamberGeometry = useMemo(() => ({
    x: 50,
    y: 50,
    width: 500,
    height: 400,
    electrodeY: 100,
    substrateY: 380,
    electrodeWidth: 400,
    substrateWidth: 300,
  }), [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let lastTime = 0

    const animate = (currentTime: number) => {
      const deltaTime = Math.min((currentTime - lastTime) / 1000, 0.1)
      lastTime = currentTime

      drawScene(ctx, canvas.width, canvas.height, deltaTime)

      animationRef.current = requestAnimationFrame(animate)
    }

    animationRef.current = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(animationRef.current)
    }
  }, [isRunning, params, plasma, deposition, powder, chamberGeometry])

  const drawScene = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    deltaTime: number
  ) => {
    const { x, y, width: w, height: h, electrodeY, substrateY, electrodeWidth, substrateWidth } = chamberGeometry

    ctx.fillStyle = '#0a0e17'
    ctx.fillRect(0, 0, width, height)

    drawChamber(ctx, x, y, w, h)
    drawElectrodes(ctx, x, y, w, electrodeY, electrodeWidth, isRunning, params.rfPower)
    drawSubstrate(ctx, x, y, w, substrateY, substrateWidth, deposition.thickness)

    if (isRunning) {
      updateAndDrawPlasma(ctx, x, y, w, h, electrodeY, substrateY, plasma, deltaTime)
      drawGlowEffect(ctx, x, y, w, h, electrodeY, substrateY, plasma)
      drawGasFlow(ctx, x, y, w, h, params.silaneFlow, params.ammoniaFlow, deltaTime)
      
      if (powder.formationRate > 0) {
        updateAndDrawPowder(ctx, x, y, w, h, electrodeY, substrateY, powder, deltaTime)
      }
    }

    drawLabels(ctx, x, y, w, h, electrodeY, substrateY)
  }

  const drawChamber = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
    const gradient = ctx.createLinearGradient(x, y, x + w, y + h)
    gradient.addColorStop(0, '#1a1f2e')
    gradient.addColorStop(0.5, '#0d1117')
    gradient.addColorStop(1, '#1a1f2e')

    ctx.fillStyle = gradient
    ctx.fillRect(x, y, w, h)

    ctx.strokeStyle = '#3b82f6'
    ctx.lineWidth = 3
    ctx.shadowColor = '#3b82f6'
    ctx.shadowBlur = 10
    ctx.strokeRect(x, y, w, h)
    ctx.shadowBlur = 0

    ctx.strokeStyle = '#2563eb'
    ctx.lineWidth = 1
    ctx.strokeRect(x + 5, y + 5, w - 10, h - 10)
  }

  const drawElectrodes = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    electrodeY: number,
    electrodeWidth: number,
    isOn: boolean,
    power: number
  ) => {
    const electrodeX = x + (w - electrodeWidth) / 2

    const gradient = ctx.createLinearGradient(electrodeX, y + electrodeY - 15, electrodeX, y + electrodeY + 15)
    gradient.addColorStop(0, '#6b7280')
    gradient.addColorStop(0.5, '#9ca3af')
    gradient.addColorStop(1, '#4b5563')

    ctx.fillStyle = gradient
    ctx.fillRect(electrodeX, y + electrodeY - 15, electrodeWidth, 30)

    ctx.strokeStyle = '#d1d5db'
    ctx.lineWidth = 2
    ctx.strokeRect(electrodeX, y + electrodeY - 15, electrodeWidth, 30)

    if (isOn) {
      const glowIntensity = Math.min(power / 500, 1)
      ctx.shadowColor = '#8b5cf6'
      ctx.shadowBlur = 25 * glowIntensity
      ctx.strokeStyle = `rgba(139, 92, 246, ${glowIntensity})`
      ctx.strokeRect(electrodeX, y + electrodeY - 15, electrodeWidth, 30)
      ctx.shadowBlur = 0
    }

    ctx.fillStyle = '#374151'
    ctx.fillRect(electrodeX + electrodeWidth / 2 - 10, y + 10, 20, electrodeY - 25)

    ctx.fillStyle = isOn ? '#10b981' : '#ef4444'
    ctx.beginPath()
    ctx.arc(electrodeX + electrodeWidth / 2, y + 5, 6, 0, Math.PI * 2)
    ctx.fill()
  }

  const drawSubstrate = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    substrateY: number,
    substrateWidth: number,
    thickness: number
  ) => {
    const substrateX = x + (w - substrateWidth) / 2

    ctx.fillStyle = '#1f2937'
    ctx.fillRect(substrateX - 20, y + substrateY, substrateWidth + 40, 20)

    const waferGradient = ctx.createLinearGradient(substrateX, y + substrateY - 8, substrateX, y + substrateY)
    waferGradient.addColorStop(0, '#4a5568')
    waferGradient.addColorStop(1, '#2d3748')

    ctx.fillStyle = waferGradient
    ctx.fillRect(substrateX, y + substrateY - 8, substrateWidth, 8)

    ctx.strokeStyle = '#718096'
    ctx.lineWidth = 1
    ctx.strokeRect(substrateX, y + substrateY - 8, substrateWidth, 8)

    if (thickness > 0) {
      const filmHeight = Math.min(thickness / 5, 10)
      const filmGradient = ctx.createLinearGradient(substrateX, y + substrateY - 8 - filmHeight, substrateX, y + substrateY - 8)
      filmGradient.addColorStop(0, 'rgba(0, 212, 255, 0.8)')
      filmGradient.addColorStop(1, 'rgba(168, 85, 247, 0.6)')

      ctx.fillStyle = filmGradient
      ctx.fillRect(substrateX, y + substrateY - 8 - filmHeight, substrateWidth, filmHeight)

      ctx.strokeStyle = 'rgba(0, 212, 255, 0.8)'
      ctx.lineWidth = 1
      ctx.strokeRect(substrateX, y + substrateY - 8 - filmHeight, substrateWidth, filmHeight)
    }
  }

  const updateAndDrawPlasma = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    electrodeY: number,
    substrateY: number,
    plasmaState: typeof plasma,
    deltaTime: number
  ) => {
    const targetParticleCount = Math.floor(plasmaState.electronDensity / 5e12)

    while (particlesRef.current.length < targetParticleCount) {
      const type = Math.random() < 0.4 ? 'electron' : Math.random() < 0.7 ? 'ion' : 'precursor'
      particlesRef.current.push({
        x: x + (w - 400) / 2 + Math.random() * 400,
        y: y + electrodeY + 30 + Math.random() * (substrateY - electrodeY - 50),
        vx: (Math.random() - 0.5) * 100,
        vy: (Math.random() - 0.5) * 100,
        type,
        life: 1,
      })
    }

    while (particlesRef.current.length > targetParticleCount) {
      particlesRef.current.pop()
    }

    particlesRef.current = particlesRef.current.filter((p) => {
      p.x += p.vx * deltaTime
      p.y += p.vy * deltaTime

      if (Math.random() < 0.1) {
        p.vx += (Math.random() - 0.5) * 50
        p.vy += (Math.random() - 0.5) * 50
      }

      const bounds = {
        left: x + (w - 400) / 2,
        right: x + (w + 400) / 2,
        top: y + electrodeY + 30,
        bottom: y + substrateY - 10,
      }

      if (p.x < bounds.left || p.x > bounds.right) p.vx *= -0.8
      if (p.y < bounds.top || p.y > bounds.bottom) p.vy *= -0.8

      p.x = Math.max(bounds.left, Math.min(bounds.right, p.x))
      p.y = Math.max(bounds.top, Math.min(bounds.bottom, p.y))

      return p.life > 0
    })

    particlesRef.current.forEach((p) => {
      let color = '#ffffff'
      let size = 2

      switch (p.type) {
        case 'electron':
          color = '#00d4ff'
          size = 2
          break
        case 'ion':
          color = '#a855f7'
          size = 3
          break
        case 'precursor':
          color = '#f97316'
          size = 4
          break
      }

      ctx.beginPath()
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()

      ctx.shadowColor = color
      ctx.shadowBlur = 8
      ctx.fill()
      ctx.shadowBlur = 0
    })
  }

  const drawGlowEffect = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    electrodeY: number,
    substrateY: number,
    plasmaState: typeof plasma
  ) => {
    const intensity = Math.min(plasmaState.electronDensity / 2e15, 1)
    const glowY = y + (electrodeY + substrateY) / 2
    const glowHeight = (substrateY - electrodeY) * 0.8

    const gradient = ctx.createRadialGradient(
      x + w / 2, glowY, 0,
      x + w / 2, glowY, w / 2
    )
    gradient.addColorStop(0, `rgba(139, 92, 246, ${0.4 * intensity})`)
    gradient.addColorStop(0.3, `rgba(59, 130, 246, ${0.3 * intensity})`)
    gradient.addColorStop(0.6, `rgba(0, 212, 255, ${0.2 * intensity})`)
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')

    ctx.fillStyle = gradient
    ctx.fillRect(x, y + electrodeY, w, glowHeight + 50)

    const darkSpace = 0.15
    const sheathGradient = ctx.createLinearGradient(x, y + electrodeY + 20, x, y + electrodeY + 50)
    sheathGradient.addColorStop(0, 'rgba(0, 0, 0, 0.5)')
    sheathGradient.addColorStop(darkSpace, 'rgba(0, 0, 0, 0.8)')
    sheathGradient.addColorStop(1, 'rgba(0, 0, 0, 0)')

    ctx.fillStyle = sheathGradient
    ctx.fillRect(x + 50, y + electrodeY + 20, w - 100, 60)
  }

  const drawGasFlow = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    silaneFlow: number,
    ammoniaFlow: number,
    deltaTime: number
  ) => {
    const flowIntensity = (silaneFlow + ammoniaFlow) / 200

    for (let i = 0; i < 5; i++) {
      const streamX = x + 100 + i * 80
      const progress = ((Date.now() / 1000 + i * 0.2) * flowIntensity) % 1
      const streamY = y + 100 + progress * 250

      ctx.beginPath()
      ctx.moveTo(streamX, y + 100)
      ctx.quadraticCurveTo(streamX + 20, streamY, streamX, streamY + 20)
      ctx.strokeStyle = `rgba(249, 115, 22, ${flowIntensity * 0.5})`
      ctx.lineWidth = 2
      ctx.stroke()
    }

    ctx.fillStyle = '#374151'
    ctx.fillRect(x + w - 30, y + h / 2 - 20, 25, 40)
    ctx.fillStyle = '#1f2937'
    ctx.fillRect(x + w - 25, y + h / 2 - 15, 15, 30)

    if (flowIntensity > 0.2) {
      ctx.strokeStyle = `rgba(59, 130, 246, ${flowIntensity * 0.5})`
      ctx.lineWidth = 2
      for (let i = 0; i < 3; i++) {
        ctx.beginPath()
        ctx.moveTo(x + w - 20, y + h / 2 - 10 + i * 10)
        ctx.lineTo(x + w + 10, y + h / 2 - 10 + i * 10)
        ctx.stroke()
      }
    }
  }

  const updateAndDrawPowder = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    electrodeY: number,
    substrateY: number,
    powderState: typeof powder,
    deltaTime: number
  ) => {
    const targetPowderCount = Math.floor(powderState.formationRate * 500)

    while (powderParticlesRef.current.length < targetPowderCount) {
      powderParticlesRef.current.push({
        x: x + (w - 300) / 2 + Math.random() * 300,
        y: y + electrodeY + 50 + Math.random() * (substrateY - electrodeY - 100),
        vx: (Math.random() - 0.5) * 20,
        vy: (Math.random() - 0.5) * 20,
        type: 'powder',
        life: 1,
      })
    }

    while (powderParticlesRef.current.length > targetPowderCount) {
      powderParticlesRef.current.pop()
    }

    powderParticlesRef.current = powderParticlesRef.current.filter((p) => {
      p.x += p.vx * deltaTime
      p.y += p.vy * deltaTime

      if (Math.random() < 0.05) {
        p.vx += (Math.random() - 0.5) * 10
        p.vy += (Math.random() - 0.5) * 10
      }

      const bounds = {
        left: x + (w - 350) / 2,
        right: x + (w + 350) / 2,
        top: y + electrodeY + 30,
        bottom: y + substrateY - 20,
      }

      if (p.x < bounds.left || p.x > bounds.right) p.vx *= -0.8
      if (p.y < bounds.top || p.y > bounds.bottom) p.vy *= -0.8

      p.x = Math.max(bounds.left, Math.min(bounds.right, p.x))
      p.y = Math.max(bounds.top, Math.min(bounds.bottom, p.y))

      return true
    })

    powderParticlesRef.current.forEach((p) => {
      const size = 3 + Math.random() * 4
      
      ctx.beginPath()
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255, 200, 100, 0.7)'
      ctx.fill()

      ctx.shadowColor = 'rgba(255, 150, 50, 0.8)'
      ctx.shadowBlur = 10
      ctx.fill()
      ctx.shadowBlur = 0
    })

    if (powderParticlesRef.current.length > 0) {
      ctx.fillStyle = 'rgba(255, 150, 50, 0.1)'
      ctx.fillRect(x + 100, y + electrodeY + 30, w - 200, substrateY - electrodeY - 50)
    }
  }

  const drawLabels = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    electrodeY: number,
    substrateY: number
  ) => {
    ctx.fillStyle = '#9ca3af'
    ctx.font = '12px monospace'

    ctx.fillText('RF 电极', x + w / 2 - 25, y + electrodeY - 25)
    ctx.fillText('基片台', x + w / 2 - 20, y + substrateY + 35)

    ctx.fillStyle = '#6b7280'
    ctx.font = '10px monospace'
    ctx.fillText('SiH₄ + NH₃', x + 20, y + h - 20)
    ctx.fillText('真空泵', x + w - 60, y + h / 2 + 40)
  }

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        width={600}
        height={500}
        className="rounded-lg border border-slate-700"
      />
      <div className="absolute top-2 left-2 bg-slate-900/80 px-3 py-1 rounded text-xs text-slate-300">
        PECVD 反应腔
      </div>
    </div>
  )
}
