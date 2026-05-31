import type { Request, Response } from 'express'
import * as snapshotService from '../services/snapshotService.js'
import type { Snapshot, ApiResponse } from '../../shared/types.js'

export const getSnapshots = (
  req: Request,
  res: Response<ApiResponse<(Snapshot & { processName?: string })[]>>
): void => {
  try {
    const snapshots = snapshotService.getAllSnapshots()
    res.json({ success: true, data: snapshots })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch snapshots' })
  }
}

export const getSnapshot = (
  req: Request,
  res: Response<ApiResponse<Snapshot & { processName?: string }>>
): void => {
  try {
    const id = parseInt(req.params.id)
    const snapshot = snapshotService.getSnapshotById(id)
    if (!snapshot) {
      res.status(404).json({ success: false, error: 'Snapshot not found' })
      return
    }
    res.json({ success: true, data: snapshot })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch snapshot' })
  }
}

export const createSnapshot = (req: Request, res: Response<ApiResponse<Snapshot>>): void => {
  try {
    const snapshot = req.body as Omit<Snapshot, 'id' | 'createdAt'>
    const created = snapshotService.createSnapshot(snapshot)
    res.status(201).json({ success: true, data: created })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create snapshot' })
  }
}

export const deleteSnapshot = (req: Request, res: Response<ApiResponse<null>>): void => {
  try {
    const id = parseInt(req.params.id)
    const deleted = snapshotService.deleteSnapshot(id)
    if (!deleted) {
      res.status(404).json({ success: false, error: 'Snapshot not found' })
      return
    }
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete snapshot' })
  }
}
