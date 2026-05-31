import { Activity, Layers, Gauge, Atom, Zap, ChevronDown, ChevronUp, Sparkles, Database } from 'lucide-react'
import { useSimulationStore } from '../store/simulationStore'
import { useState } from 'react'

export default function DataPanel() {
  const { plasma, deposition, params, isRunning, powder, stressHistory, getFramework } = useSimulationStore()
  const [showPlasmaDetails, setShowPlasmaDetails] = useState(false)
  const [showPowderWarning, setShowPowderWarning] = useState(false)
  const [showStressHistory, setShowStressHistory] = useState(false)
  const [showSaturation, setShowSaturation] = useState(false)

  const framework = getFramework()
  const saturationFactors = framework?.getSaturationFactors?.()

  const formatScientific = (value: number): string => {
    if (value >= 1e12) {
      return (value / 1e15).toFixed(2) + ' × 10¹⁵'
    }
    return value.toFixed(2)
  }

  const getStressColor = (stress: number): string => {
    if (stress < -300) return 'text-red-400'
    if (stress < -100) return 'text-orange-400'
    if (stress > 100) return 'text-orange-400'
    return 'text-green-400'
  }

  const getStressStatus = (stress: number): string => {
    if (stress < -300) return '高张应力'
    if (stress < -100) return '中等张应力'
    if (stress > 100) return '压应力'
    return '低应力'
  }

  const stressTrend = framework?.getStressTrend?.()

  return (
    <div className="bg-slate-800/50 rounded-xl p-5 border border-slate-700 backdrop-blur-sm">
      <h2 className="text-lg font-semibold text-white mb-5 flex items-center gap-2">
        <Activity className="w-5 h-5 text-cyan-400" />
        实时数据监测
      </h2>

      <div className="space-y-4">
        <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span className="text-slate-300 text-sm">沉积速率</span>
            </div>
            <span className="text-xs text-slate-500">nm/min</span>
          </div>
          <div className="flex items-end gap-2">
            <span className="text-3xl font-bold text-cyan-400 font-mono">
              {deposition.rate.toFixed(2)}
            </span>
            <span className={`text-xs mb-1 ${isRunning ? 'text-green-400' : 'text-slate-500'}`}>
              {isRunning ? '● 沉积中' : '○ 待机'}
            </span>
          </div>
          <div className="mt-2 h-2 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-300"
              style={{ width: `${Math.min((deposition.rate / 100) * 100, 100)}%` }}
            />
          </div>
          {powder.efficiencyLoss > 0 && (
            <div className="mt-1 text-xs text-red-400">
              粉末损失: {(powder.efficiencyLoss * 100).toFixed(1)}%
            </div>
          )}
        </div>

        <div
          className="bg-slate-900/50 rounded-lg border border-slate-700 overflow-hidden cursor-pointer"
          onClick={() => setShowStressHistory(!showStressHistory)}
        >
          <div className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-purple-400" />
                <span className="text-slate-300 text-sm">薄膜应力</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">MPa</span>
                {showStressHistory ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </div>
            </div>
            <div className="flex items-end gap-2">
              <span className={`text-3xl font-bold font-mono ${getStressColor(deposition.stress)}`}>
                {deposition.stress.toFixed(1)}
              </span>
              <span className={`text-xs mb-1 ${getStressColor(deposition.stress)}`}>
                {getStressStatus(deposition.stress)}
              </span>
            </div>
            <div className="mt-2 h-2 bg-slate-700 rounded-full overflow-hidden relative">
              <div className="absolute left-1/2 w-0.5 h-full bg-slate-500" />
              <div
                className="h-full bg-gradient-to-r from-red-500 via-slate-600 to-orange-500 transition-all duration-300"
                style={{
                  width: `${50 + (deposition.stress / 600) * 50}%`,
                  marginLeft: `${Math.max(0, 50 - (deposition.stress / -600) * 50)}%`,
                }}
              />
            </div>
            <div className="flex justify-between mt-1 text-xs text-slate-500">
              <span>-300</span>
              <span>0</span>
              <span>300</span>
            </div>
          </div>

          {showStressHistory && (
            <div className="px-4 pb-4 space-y-3 border-t border-slate-700 pt-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-400 text-xs">瞬时应力</span>
                  <div className={`font-mono text-sm ${getStressColor(stressHistory.instantaneous)}`}>
                    {stressHistory.instantaneous.toFixed(1)} MPa
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 text-xs">累积应力</span>
                  <div className={`font-mono text-sm ${getStressColor(stressHistory.accumulated)}`}>
                    {stressHistory.accumulated.toFixed(1)} MPa
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 text-xs">松弛应力</span>
                  <div className="font-mono text-sm text-yellow-400">
                    {stressHistory.relaxed.toFixed(1)} MPa
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 text-xs">记忆点数</span>
                  <div className="font-mono text-sm text-blue-400">
                    {stressHistory.memory.length} / 20
                  </div>
                </div>
              </div>
              {stressTrend && (
                <div className="bg-slate-800/50 rounded p-2 mt-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">趋势斜率:</span>
                    <span className={stressTrend.slope > 0 ? 'text-green-400' : 'text-red-400'}>
                      {stressTrend.slope.toFixed(3)} MPa/step
                    </span>
                  </div>
                  <div className="flex justify-between text-xs mt-1">
                    <span className="text-slate-400">波动率:</span>
                    <span className="text-purple-400">
                      {stressTrend.volatility.toFixed(2)} MPa
                    </span>
                  </div>
                </div>
              )}
              <div className="flex gap-1 h-8 items-end">
                {stressHistory.memory.map((s, i) => (
                  <div
                    key={i}
                    className="flex-1 bg-gradient-to-t from-cyan-500 to-purple-500 rounded-t"
                    style={{
                      height: `${Math.max(10, Math.min(100, 50 + (s / 400) * 50))}%`,
                      opacity: 0.4 + (i / stressHistory.memory.length) * 0.6,
                    }}
                  />
                ))}
              </div>
              <p className="text-xs text-slate-500 text-center">
                应力记忆曲线（最近{stressHistory.memory.length}点）
              </p>
            </div>
          )}
        </div>

        <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Atom className="w-4 h-4 text-emerald-400" />
              <span className="text-slate-300 text-sm">薄膜厚度</span>
            </div>
            <span className="text-xs text-slate-500">nm</span>
          </div>
          <div className="flex items-end gap-2">
            <span className="text-3xl font-bold text-emerald-400 font-mono">
              {deposition.thickness.toFixed(1)}
            </span>
          </div>
          <div className="mt-2 h-2 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300"
              style={{ width: `${Math.min((deposition.thickness / 500) * 100, 100)}%` }}
            />
          </div>
        </div>

        <div
          className="bg-slate-900/50 rounded-lg border border-slate-700 overflow-hidden cursor-pointer"
          onClick={() => setShowSaturation(!showSaturation)}
        >
          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-yellow-400" />
              <span className="text-slate-300 text-sm">功率饱和因子</span>
            </div>
            {showSaturation ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </div>

          {showSaturation && saturationFactors && (
            <div className="px-4 pb-4 space-y-3 border-t border-slate-700 pt-3">
              <div className="space-y-2">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">电子密度饱和</span>
                    <span className="text-purple-400 font-mono">
                      {(saturationFactors.electronDensity * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
                      style={{ width: `${saturationFactors.electronDensity * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">离子能量饱和</span>
                    <span className="text-blue-400 font-mono">
                      {(saturationFactors.ionEnergy * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-cyan-500"
                      style={{ width: `${saturationFactors.ionEnergy * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">解离度饱和</span>
                    <span className="text-green-400 font-mono">
                      {(saturationFactors.dissociation * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-green-500 to-emerald-500"
                      style={{ width: `${saturationFactors.dissociation * 100}%` }}
                    />
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                {params.rfPower < 150
                  ? '线性区：功率增加，等离子体参数快速增长'
                  : params.rfPower < 200
                  ? '过渡区：功率增加，饱和效应开始显现'
                  : '饱和区：功率继续增加，等离子体参数趋于稳定'}
              </p>
            </div>
          )}
        </div>

        <div
          className="bg-slate-900/50 rounded-lg border border-slate-700 overflow-hidden cursor-pointer"
          onClick={() => setShowPlasmaDetails(!showPlasmaDetails)}
        >
          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-purple-400" />
              <span className="text-slate-300 text-sm">等离子体参数</span>
            </div>
            {showPlasmaDetails ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </div>

          {showPlasmaDetails && (
            <div className="px-4 pb-4 space-y-3 border-t border-slate-700 pt-3">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm">电子密度</span>
                <span className="text-purple-400 font-mono text-sm">
                  {formatScientific(plasma.electronDensity)} m⁻³
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm">离子能量</span>
                <span className="text-purple-400 font-mono text-sm">
                  {plasma.ionEnergy.toFixed(2)} eV
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm">解离度</span>
                <span className="text-purple-400 font-mono text-sm">
                  {(plasma.dissociationRate * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm">前驱体浓度</span>
                <span className="text-purple-400 font-mono text-sm">
                  {(plasma.precursorConcentration * 100).toFixed(1)}%
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
          <h3 className="text-slate-300 text-sm mb-3">工艺配比</h3>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 w-16">SiH₄</span>
              <div className="flex-1 h-3 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-orange-500 to-red-500"
                  style={{ width: `${(params.silaneFlow / Math.max(params.silaneFlow + params.ammoniaFlow, 1)) * 100}%` }}
                />
              </div>
              <span className="text-xs text-slate-400 w-10 text-right">
                {params.silaneFlow}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 w-16">NH₃</span>
              <div className="flex-1 h-3 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-teal-500"
                  style={{ width: `${(params.ammoniaFlow / Math.max(params.silaneFlow + params.ammoniaFlow, 1)) * 100}%` }}
                />
              </div>
              <span className="text-xs text-slate-400 w-10 text-right">
                {params.ammoniaFlow}
              </span>
            </div>
          </div>
          <div className="mt-2 text-center text-xs text-slate-500">
            Si/N 比 = {(params.silaneFlow / Math.max(params.ammoniaFlow, 1)).toFixed(2)}
          </div>
        </div>

        {powder.formationRate > 0 && (
          <div className="bg-red-900/30 rounded-lg p-4 border border-red-500/50">
            <div
              className="flex items-center justify-between cursor-pointer"
              onClick={() => setShowPowderWarning(!showPowderWarning)}
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-red-400 animate-pulse" />
                <span className="text-red-400 text-sm font-medium">气相成核警告</span>
              </div>
              {showPowderWarning ? (
                <ChevronUp className="w-4 h-4 text-red-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-red-400" />
              )}
            </div>
            {showPowderWarning && (
              <div className="mt-3 pt-3 border-t border-red-500/30 space-y-2">
                <p className="text-red-300 text-xs">
                  ⚠️ 压力超过300Pa时，气相成核现象显著，会产生粉末颗粒，降低薄膜质量
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400">粉末生成率:</span>
                    <span className="text-red-400 font-mono ml-1">
                      {powder.formationRate.toFixed(4)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">颗粒尺寸:</span>
                    <span className="text-red-400 font-mono ml-1">
                      {powder.size.toFixed(1)} nm
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">颗粒密度:</span>
                    <span className="text-red-400 font-mono ml-1">
                      {formatScientific(powder.particleDensity)} m⁻³
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">效率损失:</span>
                    <span className="text-red-400 font-mono ml-1">
                      {(powder.efficiencyLoss * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
                <p className="text-yellow-400/70 text-xs mt-2">
                  💡 建议：降低压力至300Pa以下以减少粉末生成
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
