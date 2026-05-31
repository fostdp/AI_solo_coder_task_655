import type { ProcessParams, Snapshot, ApiResponse, QualityPredictionResult, ProcessWindow, OptimizationResult, OptimizationTarget } from '../../shared/types'

const API_BASE = '/api'

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  })

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`)
  }

  const data = (await response.json()) as ApiResponse<T>
  if (!data.success) {
    throw new Error(data.error || 'Request failed')
  }

  return data.data as T
}

export const processApi = {
  getAll: () => request<ProcessParams[]>('/processes'),
  getById: (id: number) => request<ProcessParams>(`/processes/${id}`),
  create: (params: Omit<ProcessParams, 'id' | 'createdAt'>) =>
    request<ProcessParams>('/processes', {
      method: 'POST',
      body: JSON.stringify(params),
    }),
  delete: (id: number) => request<null>(`/processes/${id}`, { method: 'DELETE' }),
}

export const snapshotApi = {
  getAll: () => request<(Snapshot & { processName?: string })[]>('/snapshots'),
  getById: (id: number) => request<Snapshot & { processName?: string }>(`/snapshots/${id}`),
  create: (snapshot: Omit<Snapshot, 'id' | 'createdAt'>) =>
    request<Snapshot>('/snapshots', {
      method: 'POST',
      body: JSON.stringify(snapshot),
    }),
  delete: (id: number) => request<null>(`/snapshots/${id}`, { method: 'DELETE' }),
}

export const qualityApi = {
  predict: (params: {
    rfPower: number
    pressure: number
    silaneFlow: number
    ammoniaFlow: number
    temperature: number
  }) =>
    request<QualityPredictionResult>('/quality/predict', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  getProcessWindow: (params?: {
    rfPower?: number
    pressure?: number
    silaneFlow?: number
    ammoniaFlow?: number
    temperature?: number
  }) =>
    request<ProcessWindow>('/quality/window', {
      method: 'POST',
      body: JSON.stringify(params || {}),
    }),

  optimize: (params: {
    rfPower: number
    pressure: number
    silaneFlow: number
    ammoniaFlow: number
    temperature: number
    targets?: OptimizationTarget
  }) =>
    request<OptimizationResult>('/quality/optimize', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  batchPredict: (paramSets: Array<{
    rfPower: number
    pressure: number
    silaneFlow: number
    ammoniaFlow: number
    temperature: number
  }>) =>
    request<Array<{ params: typeof paramSets[0]; quality: any }>>('/quality/batch', {
      method: 'POST',
      body: JSON.stringify({ paramSets }),
    }),
}
