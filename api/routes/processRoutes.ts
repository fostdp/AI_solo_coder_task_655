import { Router } from 'express'
import * as processController from '../controllers/processController.js'

const router = Router()

router.get('/', processController.getProcesses)
router.get('/:id', processController.getProcess)
router.post('/', processController.createProcess)
router.delete('/:id', processController.deleteProcess)

export default router
