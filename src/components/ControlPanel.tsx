import { Zap, Wind, Gauge, Thermometer, Play, Pause, RotateCcw, Camera } from 'lucide-react'
import { useSimulationStore } from '../store/simulationStore'
import { useEffect, useRef } from 'react'

interface ControlPanelProps {
  onSaveSnapshot: () => void
}

export default function ControlPanel({ onSaveSnapshot }: ControlPanelProps) {
  const {
    isRunning,
    elapsedTime,
    params,
    setIsRunning,
    setElapsedTime,
    setParams,
    updateSimulation,
    resetSimulation,
  } = useSimulationStore()

  const intervalRef = useRef<number | null>(null)

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = window.setInterval(async () => {
        const newTime = elapsedTime + 0.1
        setElapsedTime(newTime)
        await updateSimulation(newTime)
      }, 100)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isRunning, elapsedTime, setElapsedTime, updateSimulation])

  const handleSliderChange = (key: keyof typeof params, value: number) => {
    setParams({ [key]: value })
  }

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const sliders = [
    {
      key: 'rfPower' as const,
      label: '射频功率',
      value: params.rfPower,
      min: 0,
      max: 500,
      step: 5,
      unit: 'W',
      icon: Zap,
      color: 'from-purple-500 to-blue-500',
    },
    {
      key: 'silaneFlow' as const,
      label: '硅烷流量 (SiH₄)',
      value: params.silaneFlow,
      min: 0,
      max: 200,
      step: 5,
      unit: 'sccm',
      icon: Wind,
      color: 'from-orange-500 to-red-500',
    },
    {
      key: 'ammoniaFlow' as const,
      label: '氨气流量 (NH₃)',
      value: params.ammoniaFlow,
      min: 0,
      max: 200,
      step: 5,
      unit: 'sccm',
      icon: Wind,
      color: 'from-cyan-500 to-teal-500',
    },
    {
      key: 'pressure' as const,
      label: '腔室压力',
      value: params.pressure,
      min: 10,
      max: 700,
      step: 10,
      unit: 'Pa',
      icon: Gauge,
      color: 'from-green-500 to-emerald-500',
    },
    {
      key: 'temperature' as const,
      label: '基片温度',
      value: params.temperature,
      min: 100,
      max: 500,
      step: 10,
      unit: '°C',
      icon: Thermometer,
      color: 'from-red-500 to-orange-500',
    },
  ]

  return (
    <div className="bg-slate-800/50 rounded-xl p-5 border border-slate-700 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-white">工艺参数控制</h2>
        <div className="bg-slate-900 px-4 py-2 rounded-lg">
          <span className="text-slate-400 text-sm">沉积时间: </span>
          <span className="text-cyan-400 font-mono text-lg font-bold">
            {formatTime(elapsedTime)}
          </span>
        </div>
      </div>

      <div className="space-y-5">
        {sliders.map((slider) => (
          <div key={slider.key}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <slider.icon className="w-4 h-4 text-slate-400" />
                <span className="text-slate-300 text-sm">{slider.label}</span>
              </div>
              <span className={`bg-gradient-to-r ${slider.color} bg-clip-text text-transparent font-mono font-bold`}>
                {slider.value} {slider.unit}
              </span>
            </div>
            <div className="relative">
              <input
                type="range"
                min={slider.min}
                max={slider.max}
                step={slider.step}
                value={slider.value}
                onChange={(e) => handleSliderChange(slider.key, Number(e.target.value))}
                disabled={isRunning}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer
                  disabled:opacity-50 disabled:cursor-not-allowed
                  [&::-webkit-slider-thumb]:appearance-none
                  [&::-webkit-slider-thumb]:w-5
                  [&::-webkit-slider-thumb]:h-5
                  [&::-webkit-slider-thumb]:rounded-full
                  [&::-webkit-slider-thumb]:bg-gradient-to-r
                  [&::-webkit-slider-thumb]:bg-gradient-to-r
                  [&::-webkit-slider-thumb]:shadow-lg
                  [&::-webkit-slider-thumb]:cursor-pointer
                  [&::-webkit-slider-thumb]:transition-transform
                  [&::-webkit-slider-thumb]:hover:scale-110"
                style={{
                  background: `linear-gradient(to right, 
                    ${slider.color.includes('purple') ? '#a855f7' : slider.color.includes('orange') ? '#f97316' : 
                    slider.color.includes('cyan') ? '#06b6d4' : slider.color.includes('green') ? '#22c55e' : '#ef4444'} 0%, 
                    ${slider.color.includes('purple') ? '#3b82f6' : slider.color.includes('orange') ? '#ef4444' : 
                    slider.color.includes('cyan') ? '#14b8a6' : slider.color.includes('green') ? '#10b981' : '#f97316'} 
                    ${((slider.value - slider.min) / (slider.max - slider.min)) * 100}%, 
                    #334155 ${((slider.value - slider.min) / (slider.max - slider.min)) * 100}%, 
                    #334155 100%)`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3">
        <button
          onClick={() => setIsRunning(!isRunning)}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-all
            ${isRunning
              ? 'bg-orange-500/20 text-orange-400 hover:bg-orange-500/30 border border-orange-500/50'
              : 'bg-green-500/20 text-green-400 hover:bg-green-500/30 border border-green-500/50'
            }`}
        >
          {isRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          {isRunning ? '暂停' : '开始沉积'}
        </button>

        <button
          onClick={resetSimulation}
          className="flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium
            bg-slate-700/50 text-slate-300 hover:bg-slate-600/50 border border-slate-600
            transition-all"
        >
          <RotateCcw className="w-5 h-5" />
          重置
        </button>

        <button
          onClick={onSaveSnapshot}
          className="col-span-2 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium
            bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 border border-cyan-500/50
            transition-all"
        >
          <Camera className="w-5 h-5" />
          保存沉积快照
        </button>
      </div>
    </div>
  )
}
