import type { Request, Response } from 'express'
import * as processService from '../services/processService.js'
import type { ProcessParams, ApiResponse } from '../../shared/types.js'

export const getProcesses = (req: Request, res: Response<ApiResponse<ProcessParams[]>>): void => {
  try {
    const processes = processService.getAllProcesses()
    res.json({ success: true, data: processes })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch processes' })
  }
}

export const getProcess = (req: Request, res: Response<ApiResponse<ProcessParams>>): void => {
  try {
    const id = parseInt(req.params.id)
    const process = processService.getProcessById(id)
    if (!process) {
      res.status(404).json({ success: false, error: 'Process not found' })
      return
    }
    res.json({ success: true, data: process })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch process' })
  }
}

export const createProcess = (req: Request, res: Response<ApiResponse<ProcessParams>>): void => {
  try {
    const params = req.body as Omit<ProcessParams, 'id' | 'createdAt'>
    const process = processService.createProcess(params)
    res.status(201).json({ success: true, data: process })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create process' })
  }
}

export const deleteProcess = (req: Request, res: Response<ApiResponse<null>>): void => {
  try {
    const id = parseInt(req.params.id)
    const deleted = processService.deleteProcess(id)
    if (!deleted) {
      res.status(404).json({ success: false, error: 'Process not found' })
      return
    }
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete process' })
  }
}
