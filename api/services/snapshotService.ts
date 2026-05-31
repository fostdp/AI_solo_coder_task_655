import * as snapshotRepository from '../repositories/snapshotRepository.js'
import type { Snapshot } from '../../shared/types.js'

export function getAllSnapshots(): (Snapshot & { processName?: string })[] {
  return snapshotRepository.getAllSnapshots()
}

export function getSnapshotById(id: number): (Snapshot & { processName?: string }) | undefined {
  return snapshotRepository.getSnapshotById(id)
}

export function createSnapshot(snapshot: Omit<Snapshot, 'id' | 'createdAt'>): Snapshot {
  const id = snapshotRepository.createSnapshot(snapshot)
  const created = snapshotRepository.getSnapshotById(id)
  if (!created) {
    throw new Error('Failed to create snapshot')
  }
  return created as Snapshot
}

export function deleteSnapshot(id: number): boolean {
  return snapshotRepository.deleteSnapshot(id)
}
