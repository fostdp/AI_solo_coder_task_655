import { useEffect, useState } from 'react'
import { Trash2, Clock, Layers, Zap, Thermometer, Wind, Gauge, X } from 'lucide-react'
import { snapshotApi, processApi } from '../services/api'
import type { Snapshot, ProcessParams } from '../../shared/types'

export default function History() {
  const [snapshots, setSnapshots] = useState<(Snapshot & { processName?: string })[]>([])
  const [processes, setProcesses] = useState<ProcessParams[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedSnapshot, setSelectedSnapshot] = useState<Snapshot | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [snapshotsData, processesData] = await Promise.all([
        snapshotApi.getAll(),
        processApi.getAll(),
      ])
      setSnapshots(snapshotsData)
      setProcesses(processesData)
    } catch (error) {
      console.error('Failed to load data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteSnapshot = async (id: number) => {
    try {
      await snapshotApi.delete(id)
      setSnapshots(snapshots.filter((s) => s.id !== id))
    } catch (error) {
      console.error('Failed to delete snapshot:', error)
    }
  }

  const handleDeleteProcess = async (id: number) => {
    try {
      await processApi.delete(id)
      setProcesses(processes.filter((p) => p.id !== id))
    } catch (error) {
      console.error('Failed to delete process:', error)
    }
  }

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">加载中...</div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-white mb-8">历史记录</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            沉积快照 ({snapshots.length})
          </h2>

          {snapshots.length === 0 ? (
            <div className="bg-slate-800/50 rounded-xl p-8 border border-slate-700 text-center">
              <Layers className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400">暂无沉积快照</p>
              <p className="text-slate-500 text-sm mt-1">在模拟器中保存快照后将显示在这里</p>
            </div>
          ) : (
            <div className="space-y-3">
              {snapshots.map((snapshot) => (
                <div
                  key={snapshot.id}
                  className="bg-slate-800/50 rounded-xl p-4 border border-slate-700 hover:border-slate-600 transition-all cursor-pointer"
                  onClick={() => setSelectedSnapshot(snapshot)}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-20 h-16 bg-slate-900 rounded-lg overflow-hidden flex-shrink-0">
                      <img
                        src={snapshot.canvasData}
                        alt={snapshot.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-white font-medium truncate">{snapshot.name}</h3>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteSnapshot(snapshot.id!)
                          }}
                          className="p-1 text-slate-500 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center gap-3 mt-2 text-sm flex-wrap">
                        <span className="text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDate(snapshot.createdAt)}
                        </span>
                        <span className="text-cyan-400">
                          {snapshot.thickness.toFixed(1)} nm
                        </span>
                        <span className={`font-mono ${snapshot.filmStress < -200 ? 'text-red-400' : snapshot.filmStress < -100 ? 'text-orange-400' : 'text-green-400'}`}>
                          应力: {snapshot.filmStress?.toFixed(1) || 0} MPa
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-purple-400" />
            工艺参数记录 ({processes.length})
          </h2>

          {processes.length === 0 ? (
            <div className="bg-slate-800/50 rounded-xl p-8 border border-slate-700 text-center">
              <Zap className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400">暂无工艺参数记录</p>
              <p className="text-slate-500 text-sm mt-1">保存工艺参数后将显示在这里</p>
            </div>
          ) : (
            <div className="space-y-3">
              {processes.map((process) => (
                <div
                  key={process.id}
                  className="bg-slate-800/50 rounded-xl p-4 border border-slate-700"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-slate-400 text-sm flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDate(process.createdAt)}
                    </span>
                    <button
                      onClick={() => handleDeleteProcess(process.id!)}
                      className="p-1 text-slate-500 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <Zap className="w-3 h-3 text-purple-400" />
                      <span className="text-slate-400">功率:</span>
                      <span className="text-white font-mono">{process.rfPower}W</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Wind className="w-3 h-3 text-orange-400" />
                      <span className="text-slate-400">流量:</span>
                      <span className="text-white font-mono">
                        {process.silaneFlow + process.ammoniaFlow}sccm
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Gauge className="w-3 h-3 text-green-400" />
                      <span className="text-slate-400">压力:</span>
                      <span className="text-white font-mono">{process.pressure}Pa</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Thermometer className="w-3 h-3 text-red-400" />
                      <span className="text-slate-400">温度:</span>
                      <span className="text-white font-mono">{process.temperature}°C</span>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-700 flex items-center justify-between text-sm">
                    <span className="text-cyan-400">
                      速率: {process.depositionRate.toFixed(2)} nm/min
                    </span>
                    <span className="text-purple-400">
                      应力: {process.filmStress.toFixed(1)} MPa
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedSnapshot && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedSnapshot(null)}
        >
          <div
            className="bg-slate-800 rounded-2xl p-6 max-w-2xl w-full border border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">{selectedSnapshot.name}</h3>
              <button
                onClick={() => setSelectedSnapshot(null)}
                className="p-2 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={selectedSnapshot.canvasData}
              alt={selectedSnapshot.name}
              className="w-full rounded-lg mb-4"
            />
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
              <div className="bg-slate-900/50 rounded-lg p-3">
                <div className="text-slate-400 text-xs mb-1">薄膜厚度</div>
                <div className="text-cyan-400 font-mono font-bold">{selectedSnapshot.thickness.toFixed(1)} nm</div>
              </div>
              <div className="bg-slate-900/50 rounded-lg p-3">
                <div className="text-slate-400 text-xs mb-1">沉积速率</div>
                <div className="text-emerald-400 font-mono font-bold">{selectedSnapshot.depositionRate?.toFixed(2) || 0} nm/min</div>
              </div>
              <div className="bg-slate-900/50 rounded-lg p-3">
                <div className="text-slate-400 text-xs mb-1">薄膜应力</div>
                <div className={`font-mono font-bold ${(selectedSnapshot.filmStress || 0) < -200 ? 'text-red-400' : (selectedSnapshot.filmStress || 0) < -100 ? 'text-orange-400' : 'text-green-400'}`}>
                  {selectedSnapshot.filmStress?.toFixed(1) || 0} MPa
                </div>
              </div>
              <div className="bg-slate-900/50 rounded-lg p-3">
                <div className="text-slate-400 text-xs mb-1">射频功率</div>
                <div className="text-purple-400 font-mono font-bold">{selectedSnapshot.rfPower || 0} W</div>
              </div>
              <div className="bg-slate-900/50 rounded-lg p-3">
                <div className="text-slate-400 text-xs mb-1">腔室压力</div>
                <div className="text-green-400 font-mono font-bold">{selectedSnapshot.pressure || 0} Pa</div>
              </div>
              <div className="bg-slate-900/50 rounded-lg p-3">
                <div className="text-slate-400 text-xs mb-1">沉积时间</div>
                <div className="text-white font-mono font-bold">{selectedSnapshot.duration.toFixed(0)} s</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
