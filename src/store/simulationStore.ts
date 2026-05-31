import { create } from 'zustand'
import type { PECVDDepositionFramework, DepositionResult, StressHistory, PowderState } from '../utils/depositionFramework'
import type { PlasmaState, DepositionState } from '../../shared/types'

let frameworkInstance: PECVDDepositionFramework | null = null

async function getFramework(params: SimulationParams) {
  if (!frameworkInstance) {
    const { PECVDDepositionFramework } = await import('../utils/depositionFramework')
    frameworkInstance = new PECVDDepositionFramework(params)
  }
  return frameworkInstance
}

export interface SimulationParams {
  rfPower: number
  silaneFlow: number
  ammoniaFlow: number
  pressure: number
  temperature: number
}

interface SimulationStore {
  isRunning: boolean
  elapsedTime: number
  params: SimulationParams
  plasma: PlasmaState
  deposition: DepositionState
  powder: PowderState
  stressHistory: StressHistory
  setIsRunning: (running: boolean) => void
  setElapsedTime: (time: number) => void
  setParams: (params: Partial<SimulationParams>) => void
  updateSimulation: (time: number) => Promise<DepositionResult>
  setPowder: (powder: PowderState) => void
  setStressHistory: (stress: StressHistory) => void
  getFramework: () => typeof frameworkInstance
  resetSimulation: () => void
}

const defaultParams: SimulationParams = {
  rfPower: 100,
  silaneFlow: 50,
  ammoniaFlow: 50,
  pressure: 100,
  temperature: 300,
}

const defaultPlasma: PlasmaState = {
  electronDensity: 0,
  ionEnergy: 0,
  dissociationRate: 0,
  precursorConcentration: 0,
}

const defaultDeposition: DepositionState = {
  rate: 0,
  stress: 0,
  thickness: 0,
}

const defaultPowder: PowderState = {
  formationRate: 0,
  particleDensity: 0,
  size: 0,
  efficiencyLoss: 0,
}

const defaultStressHistory: StressHistory = {
  instantaneous: 0,
  accumulated: 0,
  relaxed: 0,
  memory: [],
}

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  isRunning: false,
  elapsedTime: 0,
  params: defaultParams,
  plasma: defaultPlasma,
  deposition: defaultDeposition,
  powder: defaultPowder,
  stressHistory: defaultStressHistory,

  setIsRunning: (running) => set({ isRunning: running }),

  setElapsedTime: (time) => set({ elapsedTime: time }),

  setParams: async (newParams) => {
    const updated = { ...get().params, ...newParams }
    set({ params: updated })

    try {
      const fw = await getFramework(updated)
      fw.updateParams(updated)
      const result = fw.compute()
      set({
        plasma: result.plasma,
        deposition: result.deposition,
        powder: result.powder,
        stressHistory: result.stress,
      })
    } catch (e) {
      console.error('Failed to update framework params:', e)
    }
  },

  updateSimulation: async (time: number) => {
    const { params } = get()
    const fw = await getFramework(params)
    fw.setTime(time)
    const result = fw.compute()

    set({
      plasma: result.plasma,
      deposition: result.deposition,
      powder: result.powder,
      stressHistory: result.stress,
    })

    return result
  },

  setPowder: (powder) => set({ powder }),

  setStressHistory: (stress) => set({ stressHistory: stress }),

  getFramework: () => frameworkInstance,

  resetSimulation: () => {
    if (frameworkInstance) {
      frameworkInstance.reset()
    }
    set({
      isRunning: false,
      elapsedTime: 0,
      plasma: defaultPlasma,
      deposition: defaultDeposition,
      powder: defaultPowder,
      stressHistory: defaultStressHistory,
    })
  },
}))
