import db from '../db/index.js'
import type { Snapshot } from '../../shared/types.js'

export function getAllSnapshots(): (Snapshot & { processName?: string })[] {
  const stmt = db.prepare(`
    SELECT 
      s.id,
      s.process_id as processId,
      s.name,
      s.canvas_data as canvasData,
      s.thickness,
      s.duration,
      s.film_stress as filmStress,
      s.deposition_rate as depositionRate,
      s.electron_density as electronDensity,
      s.ion_energy as ionEnergy,
      s.rf_power as rfPower,
      s.pressure,
      s.created_at as createdAt
    FROM snapshots s
    ORDER BY s.created_at DESC
  `)
  return stmt.all() as (Snapshot & { processName?: string })[]
}

export function getSnapshotById(id: number): (Snapshot & { processName?: string }) | undefined {
  const stmt = db.prepare(`
    SELECT 
      s.id,
      s.process_id as processId,
      s.name,
      s.canvas_data as canvasData,
      s.thickness,
      s.duration,
      s.film_stress as filmStress,
      s.deposition_rate as depositionRate,
      s.electron_density as electronDensity,
      s.ion_energy as ionEnergy,
      s.rf_power as rfPower,
      s.pressure,
      s.created_at as createdAt
    FROM snapshots s
    WHERE s.id = ?
  `)
  return stmt.get(id) as (Snapshot & { processName?: string }) | undefined
}

export function createSnapshot(snapshot: Omit<Snapshot, 'id' | 'createdAt'>): number {
  const stmt = db.prepare(`
    INSERT INTO snapshots (
      process_id, name, canvas_data, thickness, duration,
      film_stress, deposition_rate, electron_density, ion_energy, rf_power, pressure
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const result = stmt.run(
    snapshot.processId,
    snapshot.name,
    snapshot.canvasData,
    snapshot.thickness,
    snapshot.duration,
    snapshot.filmStress,
    snapshot.depositionRate,
    snapshot.electronDensity,
    snapshot.ionEnergy,
    snapshot.rfPower,
    snapshot.pressure
  )
  return Number(result.lastInsertRowid)
}

export function deleteSnapshot(id: number): boolean {
  const stmt = db.prepare('DELETE FROM snapshots WHERE id = ?')
  const result = stmt.run(id)
  return result.changes > 0
}
