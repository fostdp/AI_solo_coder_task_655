import { describe, it, expect, beforeEach } from 'vitest'
import {
  PECVDDepositionFramework,
  updateSimulation,
  SimulationParams,
  DepositionResult,
} from '../src/utils/depositionFramework'

const defaultParams: SimulationParams = {
  rfPower: 100,
  silaneFlow: 50,
  ammoniaFlow: 50,
  pressure: 100,
  temperature: 300,
}

describe('PECVDDepositionFramework', () => {
  let framework: PECVDDepositionFramework

  beforeEach(() => {
    framework = new PECVDDepositionFramework(defaultParams)
  })

  describe('模块架构完整性', () => {
    it('应正确初始化所有物理模块', () => {
      const result = framework.compute()
      expect(result).toBeDefined()
      expect(result.plasma).toBeDefined()
      expect(result.deposition).toBeDefined()
      expect(result.powder).toBeDefined()
      expect(result.stress).toBeDefined()
    })

    it('应包含等离子体化学模块', () => {
      const result = framework.compute()
      expect(result.plasma.electronDensity).toBeGreaterThan(0)
      expect(result.plasma.ionEnergy).toBeGreaterThan(0)
      expect(result.plasma.dissociationRate).toBeGreaterThan(0)
      expect(result.plasma.precursorConcentration).toBeGreaterThan(0)
    })

    it('应包含气相成核模块', () => {
      const result = framework.compute()
      expect(result.powder.formationRate).toBe(0)
      expect(result.powder.particleDensity).toBe(0)
      expect(result.powder.efficiencyLoss).toBe(0)

      const highPressureParams = { ...defaultParams, pressure: 400 }
      const fw2 = new PECVDDepositionFramework(highPressureParams)
      const result2 = fw2.compute()
      expect(result2.powder.formationRate).toBeGreaterThan(0)
      expect(result2.powder.efficiencyLoss).toBeGreaterThan(0)
    })

    it('应包含应力存储模块', () => {
      const result = framework.compute()
      expect(result.stress.instantaneous).not.toBe(0)
      expect(result.stress.memory).toBeInstanceOf(Array)
      expect(result.stress.memory.length).toBeGreaterThan(0)
    })
  })

  describe('功率相关的多级饱和效应', () => {
    it('150W以下应为线性增长区', () => {
      const fw1 = new PECVDDepositionFramework({ ...defaultParams, rfPower: 50 })
      const fw2 = new PECVDDepositionFramework({ ...defaultParams, rfPower: 100 })

      const r1 = fw1.compute()
      const r2 = fw2.compute()

      const ratio100_50 = r2.plasma.electronDensity / r1.plasma.electronDensity
      expect(ratio100_50).toBeGreaterThan(1.8)
      expect(ratio100_50).toBeLessThan(2.2)
    })

    it('150-200W应为过渡区，增长放缓', () => {
      const fw1 = new PECVDDepositionFramework({ ...defaultParams, rfPower: 150 })
      const fw2 = new PECVDDepositionFramework({ ...defaultParams, rfPower: 200 })

      const r1 = fw1.compute()
      const r2 = fw2.compute()

      const ratio200_150 = r2.plasma.electronDensity / r1.plasma.electronDensity
      expect(ratio200_150).toBeGreaterThan(1.0)
      expect(ratio200_150).toBeLessThan(1.5)
    })

    it('200W以上应为饱和区，增长趋于平稳', () => {
      const fw1 = new PECVDDepositionFramework({ ...defaultParams, rfPower: 200 })
      const fw2 = new PECVDDepositionFramework({ ...defaultParams, rfPower: 350 })
      const fw3 = new PECVDDepositionFramework({ ...defaultParams, rfPower: 500 })

      const r1 = fw1.compute()
      const r2 = fw2.compute()
      const r3 = fw3.compute()

      const ratio350_200 = r2.plasma.electronDensity / r1.plasma.electronDensity
      const ratio500_350 = r3.plasma.electronDensity / r2.plasma.electronDensity

      expect(ratio350_200).toBeLessThan(1.4)
      expect(ratio500_350).toBeLessThan(1.2)

      const satFactors1 = fw1.getSaturationFactors()
      const satFactors3 = fw3.getSaturationFactors()

      expect(satFactors3.electronDensity - satFactors1.electronDensity).toBeLessThan(0.3)
    })

    it('500W时沉积速率增量比应小于50%', () => {
      const fw100 = new PECVDDepositionFramework({ ...defaultParams, rfPower: 100 })
      const fw200 = new PECVDDepositionFramework({ ...defaultParams, rfPower: 200 })
      const fw300 = new PECVDDepositionFramework({ ...defaultParams, rfPower: 300 })
      const fw500 = new PECVDDepositionFramework({ ...defaultParams, rfPower: 500 })

      const r100 = fw100.compute()
      const r200 = fw200.compute()
      const r300 = fw300.compute()
      const r500 = fw500.compute()

      const deltaLow = r200.deposition.rate - r100.deposition.rate
      const deltaHigh = r500.deposition.rate - r300.deposition.rate
      const saturationRatio = deltaHigh / deltaLow

      expect(saturationRatio).toBeLessThan(0.5)
      expect(deltaLow).toBeGreaterThan(0)
      expect(deltaHigh).toBeGreaterThan(0)
    })

    it('300W-500W效率比应小于60%', () => {
      const fw200 = new PECVDDepositionFramework({ ...defaultParams, rfPower: 200 })
      const fw300 = new PECVDDepositionFramework({ ...defaultParams, rfPower: 300 })
      const fw500 = new PECVDDepositionFramework({ ...defaultParams, rfPower: 500 })

      const r200 = fw200.compute()
      const r300 = fw300.compute()
      const r500 = fw500.compute()

      const delta200_300 = r300.deposition.rate - r200.deposition.rate
      const delta300_500 = r500.deposition.rate - r300.deposition.rate
      const efficiencyRatio = delta300_500 / (delta200_300 * 2)

      expect(efficiencyRatio).toBeLessThan(0.6)
    })
  })

  describe('应力存储机制', () => {
    it('应记录最近20个应力历史点', () => {
      for (let i = 0; i < 25; i++) {
        framework.step(0.1)
      }

      const result = framework.compute()
      expect(result.stress.memory.length).toBe(20)
    })

    it('累积应力应随时间变化', () => {
      const r1 = framework.compute()

      for (let i = 0; i < 5; i++) {
        framework.step(0.1)
      }

      const r2 = framework.compute()

      expect(r2.stress.accumulated).not.toBe(r1.stress.accumulated)
      expect(r2.stress.relaxed).not.toBe(r1.stress.relaxed)
    })

    it('松弛应力应小于累积应力的绝对值', () => {
      for (let i = 0; i < 10; i++) {
        framework.step(0.1)
      }

      const result = framework.compute()

      expect(Math.abs(result.stress.relaxed)).toBeLessThanOrEqual(
        Math.abs(result.stress.accumulated)
      )
    })

    it('应计算应力趋势和波动率', () => {
      const fwStress = new PECVDDepositionFramework(defaultParams)
      for (let i = 0; i < 15; i++) {
        fwStress.step(0.1)
      }

      const trend = fwStress.getStressTrend()
      expect(trend).toHaveProperty('slope')
      expect(trend).toHaveProperty('volatility')
      expect(trend.volatility).toBeGreaterThanOrEqual(0)
    })

    it('重置后应清空应力历史', () => {
      for (let i = 0; i < 5; i++) {
        framework.step(0.1)
      }

      framework.reset()

      const result = framework.compute()
      expect(result.stress.accumulated).toBe(0)
      expect(result.stress.relaxed).toBe(0)
      expect(result.stress.memory.length).toBe(1)
    })
  })

  describe('气压-应力关系', () => {
    it('1-5Torr应力变化应大于10MPa', () => {
      const torrToPa = 133.322

      const fw1 = new PECVDDepositionFramework({ ...defaultParams, pressure: 1 * torrToPa })
      const fw5 = new PECVDDepositionFramework({ ...defaultParams, pressure: 5 * torrToPa })

      const r1 = fw1.compute()
      const r5 = fw5.compute()

      const stressChange = Math.abs(r5.deposition.stress - r1.deposition.stress)
      expect(stressChange).toBeGreaterThan(10)
    })

    it('不同气压应产生不同的应力值', () => {
      const stressValues: number[] = []

      for (let torr = 1; torr <= 5; torr++) {
        const fw = new PECVDDepositionFramework({
          ...defaultParams,
          pressure: torr * 133.322,
        })
        const result = fw.compute()
        stressValues.push(result.deposition.stress)
      }

      const uniqueValues = new Set(stressValues.map((v) => Math.round(v * 10) / 10))
      expect(uniqueValues.size).toBeGreaterThanOrEqual(3)
    })

    it('高气压下沉积效率应降低', () => {
      const fw100 = new PECVDDepositionFramework({ ...defaultParams, pressure: 100 })
      const fw500 = new PECVDDepositionFramework({ ...defaultParams, pressure: 500 })

      const r100 = fw100.compute()
      const r500 = fw500.compute()

      const reductionPercent = ((r100.deposition.rate - r500.deposition.rate) / r100.deposition.rate) * 100
      expect(reductionPercent).toBeGreaterThan(15)
    })
  })

  describe('updateSimulation辅助函数', () => {
    it('应返回完整的沉积结果', () => {
      const result = updateSimulation(defaultParams, 10)
      expect(result).toBeDefined()
      expect(result.deposition.rate).toBeGreaterThan(0)
      expect(result.deposition.stress).not.toBe(0)
      expect(result.deposition.thickness).toBeGreaterThan(0)
    })

    it('不同时间应返回不同厚度', () => {
      const r1 = updateSimulation(defaultParams, 1)
      const r2 = updateSimulation(defaultParams, 10)

      expect(r2.deposition.thickness).toBeGreaterThan(r1.deposition.thickness)
    })
  })

  describe('模块间数据流', () => {
    it('等离子体状态应影响气相成核', () => {
      const lowPower = { ...defaultParams, pressure: 400, rfPower: 50 }
      const highPower = { ...defaultParams, pressure: 400, rfPower: 300 }

      const fwLow = new PECVDDepositionFramework(lowPower)
      const fwHigh = new PECVDDepositionFramework(highPower)

      const rLow = fwLow.compute()
      const rHigh = fwHigh.compute()

      expect(rHigh.powder.formationRate).toBeGreaterThan(rLow.powder.formationRate)
    })

    it('粉末形成应降低沉积效率', () => {
      const paramsLowP = { ...defaultParams, pressure: 200 }
      const paramsHighP = { ...defaultParams, pressure: 600 }

      const fwLowP = new PECVDDepositionFramework(paramsLowP)
      const fwHighP = new PECVDDepositionFramework(paramsHighP)

      const rLowP = fwLowP.compute()
      const rHighP = fwHighP.compute()

      expect(rHighP.powder.efficiencyLoss).toBeGreaterThan(rLowP.powder.efficiencyLoss)
      expect(rHighP.deposition.rate).toBeLessThan(rLowP.deposition.rate)
    })

    it('压力应直接影响应力', () => {
      const fw1 = new PECVDDepositionFramework({ ...defaultParams, pressure: 100 })
      const fw2 = new PECVDDepositionFramework({ ...defaultParams, pressure: 200 })
      const fw3 = new PECVDDepositionFramework({ ...defaultParams, pressure: 400 })

      const r1 = fw1.compute()
      const r2 = fw2.compute()
      const r3 = fw3.compute()

      expect(r3.deposition.stress).toBeGreaterThan(r2.deposition.stress)
      expect(r2.deposition.stress).toBeGreaterThan(r1.deposition.stress)
    })
  })

  describe('参数更新', () => {
    it('更新参数后结果应变化', () => {
      const r1 = framework.compute()

      framework.updateParams({ rfPower: 300, pressure: 300 })
      const r2 = framework.compute()

      expect(r2.plasma.electronDensity).not.toBe(r1.plasma.electronDensity)
      expect(r2.deposition.stress).not.toBe(r1.deposition.stress)
    })

    it('应返回当前参数的副本', () => {
      const params = framework.getParams()
      expect(params).toEqual(defaultParams)

      params.rfPower = 999
      const params2 = framework.getParams()
      expect(params2.rfPower).toBe(100)
    })
  })

  describe('时间步进', () => {
    it('step应增加时间并更新状态', () => {
      framework.setTime(0)
      const r1 = framework.compute()

      framework.step(1)
      const r2 = framework.compute()

      expect(r2.deposition.thickness).toBeGreaterThan(r1.deposition.thickness)
    })
  })
})
