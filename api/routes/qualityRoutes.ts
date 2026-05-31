import { Router } from 'express'
import {
  predictQuality,
  getProcessWindow,
  optimizeParameters,
  getQualityMetricsBatch,
} from '../controllers/qualityController.js'

const router = Router()

router.post('/predict', predictQuality)
router.post('/window', getProcessWindow)
router.post('/optimize', optimizeParameters)
router.post('/batch', getQualityMetricsBatch)

export default router
