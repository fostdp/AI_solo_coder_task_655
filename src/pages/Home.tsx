import { useRef, useState } from 'react'
import ChamberCanvas from '../components/ChamberCanvas'
import Chamber3D from '../components/Chamber3D'
import ControlPanel from '../components/ControlPanel'
import DataPanel from '../components/DataPanel'
import StressChart from '../components/StressChart'
import QualityPanel from '../components/QualityPanel'
import { useSimulationStore } from '../store/simulationStore'
import { processApi, snapshotApi } from '../services/api'
import { Box, Monitor, Layers } from 'lucide-react'

export default function Home() {
  const canvasContainerRef = useRef<HTMLDivElement>(null)
  const { params, plasma, deposition, elapsedTime } = useSimulationStore()
  const [saveStatus, setSaveStatus] = useState<string>('')
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('3d')

  const handleSaveSnapshot = async () => {
    try {
      const canvas = canvasContainerRef.current?.querySelector('canvas')
      if (!canvas) {
        setSaveStatus('未找到Canvas')
        setTimeout(() => setSaveStatus(''), 2000)
        return
      }

      const canvasData = canvas.toDataURL('image/png')

      const processParams = {
        rfPower: params.rfPower,
        silaneFlow: params.silaneFlow,
        ammoniaFlow: params.ammoniaFlow,
        pressure: params.pressure,
        temperature: params.temperature,
        depositionRate: deposition.rate,
        filmStress: deposition.stress,
        electronDensity: plasma.electronDensity,
        ionEnergy: plasma.ionEnergy,
      }

      const savedProcess = await processApi.create(processParams)

      const snapshotName = `沉积快照_${new Date().toLocaleString('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })}`

      await snapshotApi.create({
        processId: savedProcess.id!,
        name: snapshotName,
        canvasData,
        thickness: deposition.thickness,
        duration: elapsedTime,
        filmStress: deposition.stress,
        depositionRate: deposition.rate,
        electronDensity: plasma.electronDensity,
        ionEnergy: plasma.ionEnergy,
        rfPower: params.rfPower,
        pressure: params.pressure,
      })

      setSaveStatus('保存成功！')
      setTimeout(() => setSaveStatus(''), 2000)
    } catch (error) {
      console.error('Failed to save snapshot:', error)
      setSaveStatus('保存失败')
      setTimeout(() => setSaveStatus(''), 2000)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="max-w-[1600px] mx-auto px-4 py-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">PECVD 沉积模拟器</h1>
            <p className="text-slate-400 text-sm">
              三维等离子体可视化 · 实时质量预测 · 智能工艺优化
            </p>
          </div>
          <div className="flex items-center gap-2 bg-slate-800/50 rounded-lg p-1 border border-slate-700/50">
            <button
              onClick={() => setViewMode('2d')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-1.5 ${
                viewMode === '2d'
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              <Monitor className="w-4 h-4" />
              2D
            </button>
            <button
              onClick={() => setViewMode('3d')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-1.5 ${
                viewMode === '3d'
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              <Box className="w-4 h-4" />
              3D
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-3 space-y-4">
            <ControlPanel onSaveSnapshot={handleSaveSnapshot} />
            {saveStatus && (
              <div className="text-center text-sm text-green-400">{saveStatus}</div>
            )}
            <QualityPanel />
          </div>

          <div className="xl:col-span-6 space-y-4">
            <div ref={canvasContainerRef}>
              <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-slate-300 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-cyan-400" />
                    反应腔可视化
                  </h3>
                  <span className="text-xs text-slate-500">
                    {viewMode === '3d' ? '拖拽旋转视角 · 滚轮缩放' : '2D 截面视图'}
                  </span>
                </div>
                <div className="aspect-video">
                  {viewMode === '3d' ? <Chamber3D /> : <ChamberCanvas />}
                </div>

                <div className="mt-4 flex items-center justify-center gap-6 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-cyan-400 shadow-lg shadow-cyan-400/50" />
                    <span className="text-slate-400">等离子体</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-blue-400 shadow-lg shadow-blue-400/50" />
                    <span className="text-slate-400">上电极</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-amber-600 shadow-lg shadow-amber-600/50" />
                    <span className="text-slate-400">基片台</span>
                  </div>
                </div>
              </div>
            </div>

            <StressChart />
          </div>

          <div className="xl:col-span-3">
            <DataPanel />
          </div>
        </div>

        <div className="mt-8 bg-slate-800/30 rounded-xl p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">模型说明</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-sm">
            <div>
              <h4 className="text-cyan-400 font-medium mb-2">等离子体化学模型</h4>
              <p className="text-slate-400 leading-relaxed">
                基于电子密度和离子能量计算气体解离度。电子密度随射频功率增加而增加，随压力升高而降低。
              </p>
            </div>
            <div>
              <h4 className="text-purple-400 font-medium mb-2">气相成核模型</h4>
              <p className="text-slate-400 leading-relaxed">
                高压环境下粉末颗粒生成，导致沉积效率下降。颗粒密度与压力和前驱体浓度正相关。
              </p>
            </div>
            <div>
              <h4 className="text-emerald-400 font-medium mb-2">薄膜应力模型</h4>
              <p className="text-slate-400 leading-relaxed">
                综合本征应力（离子轰击效应）和热应力计算薄膜内应力。包含应力记忆和松弛机制。
              </p>
            </div>
            <div>
              <h4 className="text-orange-400 font-medium mb-2">质量预测模型</h4>
              <p className="text-slate-400 leading-relaxed">
                基于工艺参数预测薄膜均匀性、密度、硬度等关键指标。支持多目标工艺优化。
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
