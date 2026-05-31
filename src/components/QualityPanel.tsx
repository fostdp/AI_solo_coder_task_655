import React, { useEffect, useState } from 'react'
import { useSimulationStore } from '../store/simulationStore'
import { qualityApi } from '../services/api'
import type { FilmQualityMetrics, ProcessWindow, OptimizationTarget } from '../../shared/types'
import { TrendingUp, AlertTriangle, Sparkles, Target, Zap, Gauge } from 'lucide-react'

const QualityPanel: React.FC = () => {
  const { params, setParams } = useSimulationStore()
  const [quality, setQuality] = useState<FilmQualityMetrics | null>(null)
  const [processWindow, setProcessWindow] = useState<ProcessWindow | null>(null)
  const [loading, setLoading] = useState(false)
  const [optimizationTargets, setOptimizationTargets] = useState<OptimizationTarget>({
    minimizeStress: false,
    maximizeRate: false,
    maximizeUniformity: true,
  })
  const [isOptimizing, setIsOptimizing] = useState(false)

  useEffect(() => {
    const fetchQuality = async () => {
      setLoading(true)
      try {
        const result = await qualityApi.predict({
          rfPower: params.rfPower,
          pressure: params.pressure,
          silaneFlow: params.silaneFlow,
          ammoniaFlow: params.ammoniaFlow,
          temperature: params.temperature,
        })
        setQuality(result.quality)
        setProcessWindow(result.processWindow)
      } catch (error) {
        console.error('Failed to fetch quality prediction:', error)
      } finally {
        setLoading(false)
      }
    }

    const debounce = setTimeout(fetchQuality, 300)
    return () => clearTimeout(debounce)
  }, [params])

  const handleOptimize = async () => {
    setIsOptimizing(true)
    try {
      const result = await qualityApi.optimize({
        rfPower: params.rfPower,
        pressure: params.pressure,
        silaneFlow: params.silaneFlow,
        ammoniaFlow: params.ammoniaFlow,
        temperature: params.temperature,
        targets: optimizationTargets,
      })
      setParams({
        rfPower: result.optimalParams.rfPower,
        pressure: result.optimalParams.pressure,
        silaneFlow: result.optimalParams.silaneFlow,
        ammoniaFlow: result.optimalParams.ammoniaFlow,
        temperature: result.optimalParams.temperature,
      })
      setQuality(result.qualityMetrics)
    } catch (error) {
      console.error('Failed to optimize:', error)
    } finally {
      setIsOptimizing(false)
    }
  }

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A': return 'text-green-400 bg-green-500/20 border-green-500/30'
      case 'B': return 'text-blue-400 bg-blue-500/20 border-blue-500/30'
      case 'C': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30'
      case 'D': return 'text-red-400 bg-red-500/20 border-red-500/30'
      default: return 'text-slate-400 bg-slate-500/20 border-slate-500/30'
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-green-400'
    if (score >= 70) return 'text-blue-400'
    if (score >= 55) return 'text-yellow-400'
    return 'text-red-400'
  }

  if (loading && !quality) {
    return (
      <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-slate-700 rounded w-1/3"></div>
          <div className="h-20 bg-slate-700 rounded"></div>
          <div className="h-32 bg-slate-700 rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-cyan-400" />
          薄膜质量预测
        </h3>
        {quality && (
          <span className={`px-3 py-1 rounded-full text-sm font-bold border ${getGradeColor(quality.qualityGrade)}`}>
            {quality.qualityGrade}级
          </span>
        )}
      </div>

      {quality && (
        <>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-400">综合质量评分</span>
              <span className={`text-2xl font-bold ${getScoreColor(quality.overallScore)}`}>
                {quality.overallScore.toFixed(1)}
              </span>
            </div>
            <div className="w-full bg-slate-700 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-500 ${
                  quality.overallScore >= 85 ? 'bg-green-500' :
                  quality.overallScore >= 70 ? 'bg-blue-500' :
                  quality.overallScore >= 55 ? 'bg-yellow-500' : 'bg-red-500'
                }`}
                style={{ width: `${quality.overallScore}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-900/50 rounded-lg p-3">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <Target className="w-4 h-4" />
                均匀性
              </div>
              <div className="text-xl font-bold text-cyan-400">{quality.uniformity.toFixed(1)}%</div>
            </div>
            <div className="bg-slate-900/50 rounded-lg p-3">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <Gauge className="w-4 h-4" />
                薄膜密度
              </div>
              <div className="text-xl font-bold text-purple-400">{quality.density.toFixed(3)} g/cm³</div>
            </div>
            <div className="bg-slate-900/50 rounded-lg p-3">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <Zap className="w-4 h-4" />
                硬度
              </div>
              <div className="text-xl font-bold text-orange-400">{quality.hardness.toFixed(1)} GPa</div>
            </div>
            <div className="bg-slate-900/50 rounded-lg p-3">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <TrendingUp className="w-4 h-4" />
                折射率
              </div>
              <div className="text-xl font-bold text-green-400">{quality.refractiveIndex.toFixed(3)}</div>
            </div>
          </div>

          {processWindow && processWindow.recommendations.length > 0 && (
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
              <div className="flex items-center gap-2 text-yellow-400 text-sm font-medium mb-2">
                <AlertTriangle className="w-4 h-4" />
                工艺建议
              </div>
              <ul className="space-y-1">
                {processWindow.recommendations.map((rec, index) => (
                  <li key={index} className="text-sm text-slate-300 flex items-start gap-2">
                    <span className="text-yellow-500 mt-1">•</span>
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="border-t border-slate-700/50 pt-4">
            <div className="text-sm font-medium text-slate-300 mb-3">优化目标</div>
            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { key: 'maximizeUniformity', label: '最大化均匀性', icon: Target },
                { key: 'minimizeStress', label: '最小化应力', icon: Gauge },
                { key: 'maximizeRate', label: '最大化速率', icon: TrendingUp },
              ].map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setOptimizationTargets(prev => ({
                    ...prev,
                    [key]: !prev[key as keyof OptimizationTarget]
                  }))}
                  className={`px-3 py-1.5 rounded-lg text-sm flex items-center gap-1.5 transition-all ${
                    optimizationTargets[key as keyof OptimizationTarget]
                      ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                      : 'bg-slate-700/50 text-slate-400 border border-slate-600/30 hover:border-slate-500/50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>
            <button
              onClick={handleOptimize}
              disabled={isOptimizing}
              className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white font-medium rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {isOptimizing ? '优化中...' : '智能优化工艺参数'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default QualityPanel
