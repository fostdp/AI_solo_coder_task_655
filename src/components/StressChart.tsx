import React from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart, ComposedChart, ReferenceLine } from 'recharts'
import { useSimulationStore } from '../store/simulationStore'

interface StressDataPoint {
  time: number
  instantaneous: number
  accumulated: number
  relaxed: number
}

const StressChart: React.FC = () => {
  const { stressHistory, elapsedTime } = useSimulationStore()

  const chartData: StressDataPoint[] = React.useMemo(() => {
    return stressHistory.memory.map((stress, index) => ({
      time: Math.max(0, elapsedTime - (stressHistory.memory.length - index) * 0.5),
      instantaneous: stress,
      accumulated: stressHistory.accumulated * 0.1 + stress * 0.9,
      relaxed: stressHistory.relaxed,
    }))
  }, [stressHistory, elapsedTime])

  const formatYAxisTick = (value: number) => {
    return value.toFixed(0)
  }

  const formatTooltipValue = (value: number) => {
    return value.toFixed(2)
  }

  const getStressStatus = () => {
    const stress = stressHistory.instantaneous
    if (stress < -200) return { label: '高张应力', color: 'text-red-400', bg: 'bg-red-500/20' }
    if (stress < -100) return { label: '张应力', color: 'text-orange-400', bg: 'bg-orange-500/20' }
    if (stress < 0) return { label: '轻微张应力', color: 'text-yellow-400', bg: 'bg-yellow-500/20' }
    if (stress < 100) return { label: '轻微压应力', color: 'text-green-400', bg: 'bg-green-500/20' }
    return { label: '压应力', color: 'text-blue-400', bg: 'bg-blue-500/20' }
  }

  const status = getStressStatus()

  return (
    <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-slate-200">应力实时监测</h3>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${status.color} ${status.bg} border border-current/30`}>
          {status.label}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="bg-slate-900/50 rounded-lg p-3">
          <div className="text-xs text-slate-400 mb-1">瞬时应力</div>
          <div className="text-xl font-bold text-cyan-400">
            {formatTooltipValue(stressHistory.instantaneous)} MPa
          </div>
        </div>
        <div className="bg-slate-900/50 rounded-lg p-3">
          <div className="text-xs text-slate-400 mb-1">累积应力</div>
          <div className="text-xl font-bold text-orange-400">
            {formatTooltipValue(stressHistory.accumulated)} MPa
          </div>
        </div>
        <div className="bg-slate-900/50 rounded-lg p-3">
          <div className="text-xs text-slate-400 mb-1">松弛应力</div>
          <div className="text-xl font-bold text-green-400">
            {formatTooltipValue(stressHistory.relaxed)} MPa
          </div>
        </div>
      </div>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData}>
            <defs>
              <linearGradient id="colorInstant" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis 
              dataKey="time" 
              stroke="#64748b"
              tick={{ fill: '#94a3b8', fontSize: 10 }}
              tickLine={{ stroke: '#475569' }}
              label={{ value: '时间 (s)', position: 'insideBottom', offset: -5, fill: '#94a3b8', fontSize: 10 }}
            />
            <YAxis 
              stroke="#64748b"
              tick={{ fill: '#94a3b8', fontSize: 10 }}
              tickFormatter={formatYAxisTick}
              label={{ value: '应力 (MPa)', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 10 }}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#1e293b', 
                border: '1px solid #334155', 
                borderRadius: '8px',
                color: '#e2e8f0'
              }}
              formatter={(value: number) => [`${value.toFixed(2)} MPa`]}
              labelFormatter={(label) => `时间: ${label.toFixed(1)}s`}
            />
            <Legend 
              wrapperStyle={{ paddingTop: '10px' }}
              iconType="line"
            />
            <ReferenceLine y={0} stroke="#64748b" strokeDasharray="5 5" />
            <Area 
              type="monotone" 
              dataKey="instantaneous" 
              stroke="#06b6d4" 
              strokeWidth={2}
              fill="url(#colorInstant)"
              name="瞬时应力"
            />
            <Line 
              type="monotone" 
              dataKey="accumulated" 
              stroke="#f97316" 
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
              name="累积应力"
            />
            <Line 
              type="monotone" 
              dataKey="relaxed" 
              stroke="#22c55e" 
              strokeWidth={2}
              strokeDasharray="3 3"
              dot={false}
              name="松弛应力"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default StressChart
