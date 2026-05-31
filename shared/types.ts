export interface ProcessParams {
  id?: number
  rfPower: number
  silaneFlow: number
  ammoniaFlow: number
  pressure: number
  temperature: number
  depositionRate: number
  filmStress: number
  electronDensity: number
  ionEnergy: number
  createdAt?: string
}

export interface Snapshot {
  id?: number
  processId: number
  name: string
  canvasData: string
  thickness: number
  duration: number
  filmStress: number
  depositionRate: number
  electronDensity: number
  ionEnergy: number
  rfPower: number
  pressure: number
  createdAt?: string
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

export interface PlasmaState {
  electronDensity: number
  ionEnergy: number
  dissociationRate: number
  precursorConcentration: number
}

export interface DepositionState {
  rate: number
  stress: number
  thickness: number
}

export interface FilmQualityMetrics {
  uniformity: number
  density: number
  stress: number
  depositionRate: number
  hardness: number
  refractiveIndex: number
  overallScore: number
  qualityGrade: 'A' | 'B' | 'C' | 'D'
}

export interface ProcessWindow {
  valid: boolean
  powerRange: { min: number; max: number }
  pressureRange: { min: number; max: number }
  tempRange: { min: number; max: number }
  recommendations: string[]
}

export interface OptimizationTarget {
  minimizeStress?: boolean
  maximizeRate?: boolean
  maximizeUniformity?: boolean
}

export interface OptimizationResult {
  optimalParams: {
    rfPower: number
    pressure: number
    silaneFlow: number
    ammoniaFlow: number
    temperature: number
  }
  qualityMetrics: FilmQualityMetrics
  improvement: number
  iterations: number
}

export interface QualityPredictionResult {
  quality: FilmQualityMetrics
  processWindow: ProcessWindow
}
