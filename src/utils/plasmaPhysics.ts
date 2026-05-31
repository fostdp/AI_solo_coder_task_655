import type { PlasmaState, DepositionState } from '../../shared/types'

export interface SimulationParams {
  rfPower: number
  silaneFlow: number
  ammoniaFlow: number
  pressure: number
  temperature: number
}

export interface PowderState {
  formationRate: number
  particleDensity: number
  size: number
}

const CONSTANTS = {
  neRef: 1e15,
  neSat: 5e15,
  eiRef: 20,
  alphaRef: 0.1,
  rateRef: 50,
  stressRef: -200,
  T_ref: 300,
  POWDER_THRESHOLD_PA: 300,
  SATURATION_POWER_W: 200,
}

function powerSaturationFunction(power: number): number {
  const P_sat = CONSTANTS.SATURATION_POWER_W
  const normalizedPower = power / P_sat
  return (2 / Math.PI) * Math.atan(normalizedPower * 1.5)
}

function powderFormationFactor(pressure: number, totalFlow: number): {
  powderRate: number
  efficiencyReduction: number
} {
  const P_th = CONSTANTS.POWDER_THRESHOLD_PA

  if (pressure <= P_th) {
    return { powderRate: 0, efficiencyReduction: 1 }
  }

  const excessPressure = pressure - P_th
  const powderRate = 0.001 * excessPressure * (totalFlow / 100)
  const efficiencyReduction = Math.pow(P_th / pressure, 0.7)

  return { powderRate, efficiencyReduction }
}

export function calculatePowderState(
  params: SimulationParams
): PowderState {
  const { pressure, silaneFlow, ammoniaFlow } = params
  const totalFlow = silaneFlow + ammoniaFlow
  const { powderRate } = powderFormationFactor(pressure, totalFlow)

  return {
    formationRate: powderRate,
    particleDensity: powderRate * 1e12,
    size: 50 + powderRate * 100,
  }
}

export function calculatePlasmaState(params: SimulationParams): PlasmaState {
  const { rfPower, pressure, silaneFlow, ammoniaFlow } = params

  const totalFlow = silaneFlow + ammoniaFlow

  const powerFactor = powerSaturationFunction(rfPower)

  const pressureFactor = 100 / Math.max(pressure, 1)
  const flowFactor = Math.sqrt(totalFlow / 100)

  const rawElectronDensity = CONSTANTS.neRef * powerFactor * pressureFactor * flowFactor
  const electronDensity = Math.min(rawElectronDensity, CONSTANTS.neSat)

  const ionEnergyBase = CONSTANTS.eiRef * Math.pow(powerFactor, 0.5)
  const pressureIonEffect = 1 + 0.002 * (pressure - 100)
  const ionEnergy = ionEnergyBase * (1 + 0.3 * pressureFactor * 0.01) * pressureIonEffect

  const dissociationRate = CONSTANTS.alphaRef * (electronDensity / CONSTANTS.neRef) * (ionEnergy / CONSTANTS.eiRef)

  const precursorConcentration = (silaneFlow + ammoniaFlow) / totalFlow * Math.min(1, pressure / 100)

  return {
    electronDensity,
    ionEnergy,
    dissociationRate: Math.min(dissociationRate, 1),
    precursorConcentration,
  }
}

export function calculateBoundaryLayerThickness(flowRate: number, pressure: number, temperature: number): number {
  const T = temperature + 273.15
  const viscosity = 1e-5 * Math.pow(T / 273, 0.75)
  const density = pressure * 28e-3 / (8.314 * T)
  const velocity = flowRate * 1e-6 / 60 / (0.01 * 0.3)
  const reynolds = density * velocity * 0.1 / viscosity

  return 0.001 + 0.01 / (1 + reynolds * 0.01)
}

export function calculateDepositionState(
  params: SimulationParams,
  plasma: PlasmaState,
  time: number
): DepositionState {
  const { silaneFlow, ammoniaFlow, temperature, pressure } = params
  const totalFlow = silaneFlow + ammoniaFlow

  const { efficiencyReduction } = powderFormationFactor(pressure, totalFlow)

  const sih4Ratio = silaneFlow / Math.max(totalFlow, 1)

  const fluxFactor = sih4Ratio * plasma.precursorConcentration * plasma.dissociationRate

  const rate = CONSTANTS.rateRef * fluxFactor * (1 + 0.002 * (temperature - 300)) * efficiencyReduction

  const pressureStressEffect = -0.05 * (pressure - 100)
  const intrinsicStress = CONSTANTS.stressRef * (1 - plasma.ionEnergy / 60) + pressureStressEffect
  const thermalStress = 0.5 * (temperature - 25)
  const filmStress = intrinsicStress + thermalStress

  const thickness = (rate / 60) * time

  return {
    rate,
    stress: filmStress,
    thickness,
  }
}

export function updateSimulation(
  params: SimulationParams,
  currentTime: number
): { plasma: PlasmaState; deposition: DepositionState; powder: PowderState } {
  const plasma = calculatePlasmaState(params)
  const deposition = calculateDepositionState(params, plasma, currentTime)
  const powder = calculatePowderState(params)
  return { plasma, deposition, powder }
}
