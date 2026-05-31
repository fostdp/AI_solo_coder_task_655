import type { Request, Response } from 'express'
import {
  predictFilmQuality,
  analyzeProcessWindow,
  optimizeProcess,
  type ProcessParams,
  type OptimizationTarget,
} from '../services/qualityPredictionService.js'

export const predictQuality = (req: Request, res: Response): void => {
  try {
    const { rfPower, pressure, silaneFlow, ammoniaFlow, temperature } = req.body

    if (rfPower === undefined || pressure === undefined || 
        silaneFlow === undefined || ammoniaFlow === undefined || 
        temperature === undefined) {
      res.status(400).json({
        success: false,
        error: 'Missing required parameters: rfPower, pressure, silaneFlow, ammoniaFlow, temperature',
      })
      return
    }

    const params: ProcessParams = {
      rfPower: Number(rfPower),
      pressure: Number(pressure),
      silaneFlow: Number(silaneFlow),
      ammoniaFlow: Number(ammoniaFlow),
      temperature: Number(temperature),
    }

    const quality = predictFilmQuality(params)
    const window = analyzeProcessWindow(params)

    res.status(200).json({
      success: true,
      data: {
        quality,
        processWindow: window,
      },
    })
  } catch (error) {
    console.error('Error predicting film quality:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to predict film quality',
    })
  }
}

export const getProcessWindow = (req: Request, res: Response): void => {
  try {
    const { rfPower, pressure, silaneFlow, ammoniaFlow, temperature } = req.body

    const params: ProcessParams = {
      rfPower: Number(rfPower || 150),
      pressure: Number(pressure || 133),
      silaneFlow: Number(silaneFlow || 50),
      ammoniaFlow: Number(ammoniaFlow || 25),
      temperature: Number(temperature || 300),
    }

    const window = analyzeProcessWindow(params)

    res.status(200).json({
      success: true,
      data: window,
    })
  } catch (error) {
    console.error('Error analyzing process window:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to analyze process window',
    })
  }
}

export const optimizeParameters = (req: Request, res: Response): void => {
  try {
    const { rfPower, pressure, silaneFlow, ammoniaFlow, temperature, targets } = req.body

    if (rfPower === undefined || pressure === undefined || 
        silaneFlow === undefined || ammoniaFlow === undefined || 
        temperature === undefined) {
      res.status(400).json({
        success: false,
        error: 'Missing required parameters: rfPower, pressure, silaneFlow, ammoniaFlow, temperature',
      })
      return
    }

    const currentParams: ProcessParams = {
      rfPower: Number(rfPower),
      pressure: Number(pressure),
      silaneFlow: Number(silaneFlow),
      ammoniaFlow: Number(ammoniaFlow),
      temperature: Number(temperature),
    }

    const optimizationTargets: OptimizationTarget = targets || {}

    const result = optimizeProcess(currentParams, optimizationTargets)

    res.status(200).json({
      success: true,
      data: result,
    })
  } catch (error) {
    console.error('Error optimizing process parameters:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to optimize process parameters',
    })
  }
}

export const getQualityMetricsBatch = (req: Request, res: Response): void => {
  try {
    const { paramSets } = req.body

    if (!Array.isArray(paramSets)) {
      res.status(400).json({
        success: false,
        error: 'paramSets must be an array',
      })
      return
    }

    const results = paramSets.map((params: ProcessParams) => ({
      params,
      quality: predictFilmQuality(params),
    }))

    res.status(200).json({
      success: true,
      data: results,
    })
  } catch (error) {
    console.error('Error in batch quality prediction:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to perform batch quality prediction',
    })
  }
}
