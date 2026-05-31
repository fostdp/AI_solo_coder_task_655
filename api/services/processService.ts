import * as processRepository from '../repositories/processRepository.js'
import type { ProcessParams } from '../../shared/types.js'

export function getAllProcesses(): ProcessParams[] {
  return processRepository.getAllProcesses()
}

export function getProcessById(id: number): ProcessParams | undefined {
  return processRepository.getProcessById(id)
}

export function createProcess(params: Omit<ProcessParams, 'id' | 'createdAt'>): ProcessParams {
  const id = processRepository.createProcess(params)
  const created = processRepository.getProcessById(id)
  if (!created) {
    throw new Error('Failed to create process')
  }
  return created
}

export function deleteProcess(id: number): boolean {
  return processRepository.deleteProcess(id)
}
