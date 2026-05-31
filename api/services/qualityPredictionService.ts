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

export interface ProcessParams {
  rfPower: number
  pressure: number
  silaneFlow: number
  ammoniaFlow: number
  temperature: number
}

export interface OptimizationTarget {
  minimizeStress?: boolean
  maximizeRate?: boolean
  maximizeUniformity?: boolean
}

const QUALITY_CONSTANTS = {
  OPTIMAL_POWER: 150,
  OPTIMAL_PRESSURE: 133,
  OPTIMAL_TEMP: 300,
  OPTIMAL_SIH4_NH3_RATIO: 2,
  POWER_WEIGHT: 0.3,
  PRESSURE_WEIGHT: 0.25,
  TEMP_WEIGHT: 0.2,
  RATIO_WEIGHT: 0.25,
}

export function predictFilmQuality(params: ProcessParams): FilmQualityMetrics {
  const { rfPower, pressure, silaneFlow, ammoniaFlow, temperature } = params

  const powerDeviation = Math.abs(rfPower - QUALITY_CONSTANTS.OPTIMAL_POWER) / QUALITY_CONSTANTS.OPTIMAL_POWER
  const pressureDeviation = Math.abs(pressure - QUALITY_CONSTANTS.OPTIMAL_PRESSURE) / QUALITY_CONSTANTS.OPTIMAL_PRESSURE
  const tempDeviation = Math.abs(temperature - QUALITY_CONSTANTS.OPTIMAL_TEMP) / QUALITY_CONSTANTS.OPTIMAL_TEMP

  const totalFlow = silaneFlow + ammoniaFlow
  const actualRatio = totalFlow > 0 ? silaneFlow / ammoniaFlow : QUALITY_CONSTANTS.OPTIMAL_SIH4_NH3_RATIO
  const ratioDeviation = Math.abs(actualRatio - QUALITY_CONSTANTS.OPTIMAL_SIH4_NH3_RATIO) / QUALITY_CONSTANTS.OPTIMAL_SIH4_NH3_RATIO

  const uniformityScore = 1 - (
    powerDeviation * QUALITY_CONSTANTS.POWER_WEIGHT +
    pressureDeviation * QUALITY_CONSTANTS.PRESSURE_WEIGHT +
    tempDeviation * QUALITY_CONSTANTS.TEMP_WEIGHT +
    ratioDeviation * QUALITY_CONSTANTS.RATIO_WEIGHT
  )

  const density = 2.2 + (rfPower / 500) * 0.3 - (pressure / 700) * 0.2

  const stressBase = -200
  const powerStressEffect = (rfPower - 150) * 0.5
  const pressureStressEffect = (pressure - 133) * 0.3
  const tempStressEffect = (temperature - 300) * 0.8
  const stress = stressBase + powerStressEffect + pressureStressEffect + tempStressEffect

  const rateBase = 0.5
  const powerRateEffect = Math.min(1, rfPower / 200) * 1.5
  const pressureRateEffect = Math.min(1, pressure / 200) * 0.8
  const tempRateEffect = 1 + (temperature - 300) * 0.005
  const depositionRate = rateBase * powerRateEffect * pressureRateEffect * tempRateEffect

  const hardness = 18 + (rfPower / 500) * 8 + uniformityScore * 4

  const refractiveIndex = 1.9 + (density - 2.2) * 0.5 + uniformityScore * 0.1

  const stressFactor = 1 - Math.abs(stress) / 500
  const rateFactor = Math.min(1, depositionRate / 2)
  const overallScore = (
    uniformityScore * 0.35 +
    stressFactor * 0.3 +
    rateFactor * 0.2 +
    (hardness / 30) * 0.15
  ) * 100

  let qualityGrade: 'A' | 'B' | 'C' | 'D'
  if (overallScore >= 85) qualityGrade = 'A'
  else if (overallScore >= 70) qualityGrade = 'B'
  else if (overallScore >= 55) qualityGrade = 'C'
  else qualityGrade = 'D'

  return {
    uniformity: Math.max(0, Math.min(100, uniformityScore * 100)),
    density,
    stress,
    depositionRate,
    hardness,
    refractiveIndex,
    overallScore: Math.max(0, Math.min(100, overallScore)),
    qualityGrade,
  }
}

export interface ProcessWindow {
  valid: boolean
  powerRange: { min: number; max: number }
  pressureRange: { min: number; max: number }
  tempRange: { min: number; max: number }
  recommendations: string[]
}

export function analyzeProcessWindow(params: ProcessParams): ProcessWindow {
  const recommendations: string[] = []
  let valid = true

  if (params.rfPower < 50 || params.rfPower > 400) {
    recommendations.push('射频功率应在50-400W范围内以确保稳定等离子体')
    valid = false
  } else if (params.rfPower < 100) {
    recommendations.push('建议增加功率至100W以上以提高沉积速率')
  } else if (params.rfPower > 300) {
    recommendations.push('高功率可能导致薄膜应力增加，建议监测应力水平')
  }

  if (params.pressure < 50 || params.pressure > 500) {
    recommendations.push('压力应在50-500Pa范围内以确保工艺稳定性')
    valid = false
  } else if (params.pressure > 300) {
    recommendations.push('高压环境可能产生粉末颗粒，建议监测粉末生成')
  }

  if (params.temperature < 200 || params.temperature > 400) {
    recommendations.push('衬底温度应在200-400°C范围内')
    valid = false
  }

  const totalFlow = params.silaneFlow + params.ammoniaFlow
  if (totalFlow < 20 || totalFlow > 200) {
    recommendations.push('总气体流量建议在20-200sccm范围内')
    valid = false
  }

  if (params.ammoniaFlow > 0) {
    const ratio = params.silaneFlow / params.ammoniaFlow
    if (ratio < 1 || ratio > 4) {
      recommendations.push('SiH4/NH3比例建议在1-4范围内以获得最佳薄膜成分')
      valid = false
    }
  }

  return {
    valid,
    powerRange: { min: 100, max: 300 },
    pressureRange: { min: 100, max: 250 },
    tempRange: { min: 250, max: 350 },
    recommendations,
  }
}

export interface OptimizationResult {
  optimalParams: ProcessParams
  qualityMetrics: FilmQualityMetrics
  improvement: number
  iterations: number
}

export function optimizeProcess(
  currentParams: ProcessParams,
  target: OptimizationTarget = {}
): OptimizationResult {
  let bestParams = { ...currentParams }
  let bestQuality = predictFilmQuality(currentParams)
  let iterations = 0

  const powerSteps = [-20, -10, 0, 10, 20]
  const pressureSteps = [-10, -5, 0, 5, 10]
  const tempSteps = [-10, -5, 0, 5, 10]

  for (let iter = 0; iter < 3; iter++) {
    let improved = false

    for (const dp of powerSteps) {
      for (const dpr of pressureSteps) {
        for (const dt of tempSteps) {
          iterations++
          const testParams: ProcessParams = {
            ...bestParams,
            rfPower: Math.max(50, Math.min(400, bestParams.rfPower + dp)),
            pressure: Math.max(50, Math.min(500, bestParams.pressure + dpr)),
            temperature: Math.max(200, Math.min(400, bestParams.temperature + dt)),
          }

          const testQuality = predictFilmQuality(testParams)
          let testScore = testQuality.overallScore

          if (target.minimizeStress) {
            testScore += (1 - Math.abs(testQuality.stress) / 500) * 20
          }
          if (target.maximizeRate) {
            testScore += Math.min(20, testQuality.depositionRate * 10)
          }
          if (target.maximizeUniformity) {
            testScore += testQuality.uniformity * 0.2
          }

          let bestScore = bestQuality.overallScore
          if (target.minimizeStress) {
            bestScore += (1 - Math.abs(bestQuality.stress) / 500) * 20
          }
          if (target.maximizeRate) {
            bestScore += Math.min(20, bestQuality.depositionRate * 10)
          }
          if (target.maximizeUniformity) {
            bestScore += bestQuality.uniformity * 0.2
          }

          if (testScore > bestScore + 0.1) {
            bestParams = testParams
            bestQuality = testQuality
            improved = true
          }
        }
      }
    }

    if (!improved) break
  }

  const improvement = bestQuality.overallScore - predictFilmQuality(currentParams).overallScore

  return {
    optimalParams: bestParams,
    qualityMetrics: bestQuality,
    improvement: Math.max(0, improvement),
    iterations,
  }
}
