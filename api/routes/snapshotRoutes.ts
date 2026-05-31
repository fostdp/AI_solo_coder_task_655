import { Router } from 'express'
import * as snapshotController from '../controllers/snapshotController.js'

const router = Router()

router.get('/', snapshotController.getSnapshots)
router.get('/:id', snapshotController.getSnapshot)
router.post('/', snapshotController.createSnapshot)
router.delete('/:id', snapshotController.deleteSnapshot)

export default router
