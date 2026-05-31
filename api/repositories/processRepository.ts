import db from '../db/index.js'
import type { ProcessParams } from '../../shared/types.js'

export function getAllProcesses(): ProcessParams[] {
  const stmt = db.prepare(`
    SELECT 
      id,
      rf_power as rfPower,
      silane_flow as silaneFlow,
      ammonia_flow as ammoniaFlow,
      pressure,
      temperature,
      deposition_rate as depositionRate,
      film_stress as filmStress,
      electron_density as electronDensity,
      ion_energy as ionEnergy,
      created_at as createdAt
    FROM process_params
    ORDER BY created_at DESC
  `)
  return stmt.all() as ProcessParams[]
}

export function getProcessById(id: number): ProcessParams | undefined {
  const stmt = db.prepare(`
    SELECT 
      id,
      rf_power as rfPower,
      silane_flow as silaneFlow,
      ammonia_flow as ammoniaFlow,
      pressure,
      temperature,
      deposition_rate as depositionRate,
      film_stress as filmStress,
      electron_density as electronDensity,
      ion_energy as ionEnergy,
      created_at as createdAt
    FROM process_params
    WHERE id = ?
  `)
  return stmt.get(id) as ProcessParams | undefined
}

export function createProcess(params: Omit<ProcessParams, 'id' | 'createdAt'>): number {
  const stmt = db.prepare(`
    INSERT INTO process_params (
      rf_power, silane_flow, ammonia_flow, pressure, temperature,
      deposition_rate, film_stress, electron_density, ion_energy
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const result = stmt.run(
    params.rfPower,
    params.silaneFlow,
    params.ammoniaFlow,
    params.pressure,
    params.temperature,
    params.depositionRate,
    params.filmStress,
    params.electronDensity,
    params.ionEnergy
  )
  return Number(result.lastInsertRowid)
}

export function deleteProcess(id: number): boolean {
  const stmt = db.prepare('DELETE FROM process_params WHERE id = ?')
  const result = stmt.run(id)
  return result.changes > 0
}
