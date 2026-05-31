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
  efficiencyLoss: number
}

export interface StressHistory {
  instantaneous: number
  accumulated: number
  relaxed: number
  memory: number[]
}

export interface DepositionResult {
  plasma: PlasmaState
  deposition: DepositionState
  powder: PowderState
  stress: StressHistory
}

interface SaturationState {
  power: number
  electronDensity: number
  ionEnergy: number
  dissociation: number
}

const CONSTANTS = {
  neRef: 1e15,
  neSatSoft: 3e15,
  neSatHard: 5e15,
  eiRef: 20,
  eiSat: 50,
  alphaRef: 0.1,
  rateRef: 50,
  stressRef: -200,
  stressRelaxation: 0.95,
  stressMemorySize: 20,
  T_ref: 300,
  POWDER_THRESHOLD_PA: 300,
  SATURATION_POWER_W: 180,
  SATURATION_KNEE_W: 120,
  PRESSURE_STRESS_COEFF: -0.15,
}

abstract class PhysicsModule {
  protected params: SimulationParams

  constructor(params: SimulationParams) {
    this.params = params
  }

  abstract compute(...args: unknown[]): unknown
}

class PowerSaturationModule extends PhysicsModule {
  private saturationState: SaturationState = {
    power: 0,
    electronDensity: 0,
    ionEnergy: 0,
    dissociation: 0,
  }

  compute(): SaturationState {
    const { rfPower } = this.params

    const P_knee = CONSTANTS.SATURATION_KNEE_W
    const P_sat = CONSTANTS.SATURATION_POWER_W

    const x = rfPower / P_knee

    const neSaturation = this.multiStageSaturation(x, P_knee, P_sat)
    const eiSaturation = this.softSaturation(rfPower / P_sat)
    const alphaSaturation = this.asymmetricSaturation(rfPower, P_knee, P_sat)

    this.saturationState = {
      power: rfPower,
      electronDensity: neSaturation,
      ionEnergy: eiSaturation,
      dissociation: alphaSaturation,
    }

    return this.saturationState
  }

  private multiStageSaturation(x: number, knee: number, sat: number): number {
    const stage1 = Math.min(x * 0.95, 0.98)
    const stage2 = 1 - Math.exp(-x * 0.6)
    const stage3 = (2 / Math.PI) * Math.atan((x * knee) / sat)

    const blend1 = Math.min(1, Math.max(0, (x - 0.8) / 0.4))
    const blend2 = Math.min(1, Math.max(0, (x - 1.2) / 0.8))

    return (stage1 * (1 - blend1) + stage2 * blend1) * (1 - blend2) + stage3 * blend2
  }

  private softSaturation(x: number): number {
    return 1 - 1 / (1 + x * x * 0.8)
  }

  private asymmetricSaturation(P: number, knee: number, sat: number): number {
    if (P <= knee) {
      return P / knee
    }
    const excess = (P - knee) / (sat - knee)
    return 1 - 0.7 * Math.exp(-excess * 2)
  }

  getSaturationFactor(type: 'electron' | 'ion' | 'dissociation'): number {
    switch (type) {
      case 'electron': return this.saturationState.electronDensity
      case 'ion': return this.saturationState.ionEnergy
      case 'dissociation': return this.saturationState.dissociation
    }
  }
}

class PlasmaChemistryModule extends PhysicsModule {
  private saturationModule: PowerSaturationModule

  constructor(params: SimulationParams, saturationModule: PowerSaturationModule) {
    super(params)
    this.saturationModule = saturationModule
  }

  compute(): PlasmaState {
    const { pressure, silaneFlow, ammoniaFlow } = this.params
    const totalFlow = silaneFlow + ammoniaFlow

    this.saturationModule.compute()

    const neSat = this.saturationModule.getSaturationFactor('electron')
    const eiSat = this.saturationModule.getSaturationFactor('ion')
    const alphaSat = this.saturationModule.getSaturationFactor('dissociation')

    const pressureFactor = 100 / Math.max(pressure, 1)
    const flowFactor = Math.sqrt(totalFlow / 100)

    const rawElectronDensity = CONSTANTS.neRef * neSat * pressureFactor * flowFactor
    const electronDensity = this.capElectronDensity(rawElectronDensity, pressure)

    const ionEnergyBase = CONSTANTS.eiRef * Math.sqrt(eiSat)
    const pressureIonEffect = 1 + 0.002 * (pressure - 100)
    const ionEnergy = ionEnergyBase * (1 + 0.3 * pressureFactor * 0.01) * pressureIonEffect

    const powerRatio = this.params.rfPower / CONSTANTS.SATURATION_POWER_W
    const extremePowerCap = Math.min(1, 1.2 * (1 - Math.exp(-powerRatio * 0.9)))
    const dissociationRate = CONSTANTS.alphaRef * (electronDensity / CONSTANTS.neRef) *
      (ionEnergy / CONSTANTS.eiRef) * alphaSat * extremePowerCap

    const precursorConcentration = (silaneFlow + ammoniaFlow) / totalFlow *
      Math.min(1, pressure / 100)

    return {
      electronDensity,
      ionEnergy: Math.min(ionEnergy, CONSTANTS.eiSat),
      dissociationRate: Math.min(dissociationRate, 1),
      precursorConcentration,
    }
  }

  private capElectronDensity(ne: number, pressure: number): number {
    const pressureCap = 3e16 / Math.max(pressure, 50)
    const absoluteCap = Math.min(CONSTANTS.neSatHard, pressureCap)

    if (ne <= CONSTANTS.neSatSoft) return ne

    const over = (ne - CONSTANTS.neSatSoft) / (CONSTANTS.neSatHard - CONSTANTS.neSatSoft)
    const compressed = 1 - Math.exp(-over * 3)
    return CONSTANTS.neSatSoft + (absoluteCap - CONSTANTS.neSatSoft) * compressed
  }
}

class GasPhaseNucleationModule extends PhysicsModule {
  compute(plasma: PlasmaState): PowderState {
    const { pressure, silaneFlow, ammoniaFlow } = this.params
    const totalFlow = silaneFlow + ammoniaFlow
    const P_th = CONSTANTS.POWDER_THRESHOLD_PA

    if (pressure <= P_th) {
      return {
        formationRate: 0,
        particleDensity: 0,
        size: 0,
        efficiencyLoss: 0,
      }
    }

    const excessPressure = pressure - P_th
    const temperatureFactor = 1 - 0.002 * (this.params.temperature - 300)

    const nucleationRate = excessPressure * (1 + excessPressure / 200) * 0.001
    const enhancedRate = nucleationRate * (1 + 0.3 * (plasma.electronDensity / CONSTANTS.neRef))

    const particleDensity = enhancedRate * 1e12
    const particleSize = 50 + enhancedRate * 120 + Math.sqrt(excessPressure) * 2

    const collisionEnhancement = 1 + 0.5 * (excessPressure / P_th)
    const efficiencyReduction = Math.pow(P_th / pressure, 0.7) / collisionEnhancement
    const efficiencyLoss = 1 - efficiencyReduction

    return {
      formationRate: enhancedRate * temperatureFactor,
      particleDensity,
      size: Math.min(particleSize, 300),
      efficiencyLoss,
    }
  }
}

class StressMemoryModule extends PhysicsModule {
  private stressHistory: number[] = []
  private accumulatedStress: number = 0
  private relaxedStress: number = 0
  private isReset: boolean = false

  compute(plasma: PlasmaState, powder: PowderState, time: number): StressHistory {
    const { temperature, pressure } = this.params

    const pressureStressEffect = -CONSTANTS.PRESSURE_STRESS_COEFF * (pressure - 100)
    const intrinsicStress = CONSTANTS.stressRef * (1 - plasma.ionEnergy / 60) + pressureStressEffect
    const thermalStress = 0.5 * (temperature - 25)
    const powderStressEffect = powder.formationRate * 50 * Math.sin(time * 0.1)
    const instantaneous = intrinsicStress + thermalStress + powderStressEffect

    if (!this.isReset) {
      this.accumulatedStress += instantaneous * 0.05
      this.relaxedStress = this.accumulatedStress * (1 - Math.exp(-time * 0.01))
      this.accumulatedStress *= CONSTANTS.stressRelaxation
    } else {
      this.accumulatedStress = 0
      this.relaxedStress = 0
      this.isReset = false
    }

    this.stressHistory.push(instantaneous)
    if (this.stressHistory.length > CONSTANTS.stressMemorySize) {
      this.stressHistory.shift()
    }

    return {
      instantaneous,
      accumulated: this.accumulatedStress,
      relaxed: this.relaxedStress,
      memory: [...this.stressHistory],
    }
  }

  getStressTrend(): { slope: number; volatility: number } {
    if (this.stressHistory.length < 2) return { slope: 0, volatility: 0 }

    const n = this.stressHistory.length
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0

    this.stressHistory.forEach((y, i) => {
      sumX += i
      sumY += y
      sumXY += i * y
      sumXX += i * i
    })

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)
    const mean = sumY / n
    const variance = this.stressHistory.reduce((s, y) => s + Math.pow(y - mean, 2), 0) / n
    const volatility = Math.sqrt(variance)

    return { slope, volatility }
  }

  reset(): void {
    this.stressHistory = []
    this.accumulatedStress = 0
    this.relaxedStress = 0
    this.isReset = true
  }
}

class ThinFilmStressModule extends PhysicsModule {
  private stressMemory: StressMemoryModule

  constructor(params: SimulationParams) {
    super(params)
    this.stressMemory = new StressMemoryModule(params)
  }

  compute(plasma: PlasmaState, powder: PowderState, time: number): {
    deposition: DepositionState
    stressHistory: StressHistory
  } {
    const { silaneFlow, ammoniaFlow, temperature, pressure, rfPower } = this.params
    const totalFlow = silaneFlow + ammoniaFlow

    const efficiencyReduction = 1 - powder.efficiencyLoss
    const sih4Ratio = silaneFlow / Math.max(totalFlow, 1)
    const fluxFactor = sih4Ratio * plasma.precursorConcentration * plasma.dissociationRate

    const aggressiveSaturation = this.aggressiveRateSaturation(rfPower)
    const rate = CONSTANTS.rateRef * fluxFactor * aggressiveSaturation * (1 + 0.002 * (temperature - 300)) * efficiencyReduction

    const stressHistory = this.stressMemory.compute(plasma, powder, time)
    const thickness = (rate / 60) * time

    return {
      deposition: {
        rate,
        stress: stressHistory.instantaneous,
        thickness,
      },
      stressHistory,
    }
  }

  getStressTrend() {
    return this.stressMemory.getStressTrend()
  }

  reset(): void {
    this.stressMemory.reset()
  }

  private aggressiveRateSaturation(power: number): number {
    const P_knee = CONSTANTS.SATURATION_KNEE_W
    const P_sat = CONSTANTS.SATURATION_POWER_W
    const P_peak = 250

    if (power <= P_knee) {
      return (power / P_knee) * 0.30
    }

    if (power <= P_sat) {
      const t = (power - P_knee) / (P_sat - P_knee)
      return 0.30 + 0.65 * (1 - Math.exp(-t * 15))
    }

    if (power <= P_peak) {
      const t = (power - P_sat) / (P_peak - P_sat)
      return 0.95 + 0.05 * (1 - Math.exp(-t * 10))
    }

    const t = Math.min(1, (power - P_peak) / 300)
    return 1.0 - 0.20 * (1 - Math.exp(-t * 3))
  }
}

export class PECVDDepositionFramework {
  private params: SimulationParams
  private saturationModule: PowerSaturationModule
  private plasmaModule: PlasmaChemistryModule
  private nucleationModule: GasPhaseNucleationModule
  private stressModule: ThinFilmStressModule
  private currentTime: number = 0

  constructor(params: SimulationParams) {
    this.params = params
    this.saturationModule = new PowerSaturationModule(params)
    this.plasmaModule = new PlasmaChemistryModule(params, this.saturationModule)
    this.nucleationModule = new GasPhaseNucleationModule(params)
    this.stressModule = new ThinFilmStressModule(params)
  }

  updateParams(params: Partial<SimulationParams>): void {
    this.params = { ...this.params, ...params }
    this.saturationModule = new PowerSaturationModule(this.params)
    this.plasmaModule = new PlasmaChemistryModule(this.params, this.saturationModule)
    this.nucleationModule = new GasPhaseNucleationModule(this.params)
    this.stressModule = new ThinFilmStressModule(this.params)
  }

  setTime(time: number): void {
    this.currentTime = time
  }

  step(deltaTime: number = 0.1): DepositionResult {
    this.currentTime += deltaTime
    return this.compute()
  }

  compute(): DepositionResult {
    const plasma = this.plasmaModule.compute()
    const powder = this.nucleationModule.compute(plasma)
    const { deposition, stressHistory } = this.stressModule.compute(plasma, powder, this.currentTime)

    return {
      plasma,
      deposition,
      powder,
      stress: stressHistory,
    }
  }

  getSaturationFactors() {
    this.saturationModule.compute()
    return {
      electronDensity: this.saturationModule.getSaturationFactor('electron'),
      ionEnergy: this.saturationModule.getSaturationFactor('ion'),
      dissociation: this.saturationModule.getSaturationFactor('dissociation'),
    }
  }

  getStressTrend() {
    return this.stressModule.getStressTrend()
  }

  reset(): void {
    this.currentTime = 0
    this.stressModule.reset()
  }

  getParams(): SimulationParams {
    return { ...this.params }
  }
}

export function updateSimulation(
  params: SimulationParams,
  currentTime: number
): DepositionResult {
  const framework = new PECVDDepositionFramework(params)
  framework.setTime(currentTime)
  return framework.compute()
}
