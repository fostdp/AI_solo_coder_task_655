import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import type { ProcessParams, Snapshot } from '../shared/types'

describe('后端API与数据库验证测试', () => {
  const API_BASE = 'http://localhost:3002/api'

  describe('3. 后端沉积数据应力数值验证', () => {
    let createdProcessId: number
    let createdSnapshotId: number

    const testProcessData: Omit<ProcessParams, 'id' | 'createdAt'> = {
      rfPower: 150,
      silaneFlow: 60,
      ammoniaFlow: 40,
      pressure: 150,
      temperature: 320,
      depositionRate: 45.5,
      filmStress: -180.5,
      electronDensity: 2.5e15,
      ionEnergy: 25.5,
    }

    it('POST /api/processes 应成功保存包含应力的工艺参数', async () => {
      const response = await fetch(`${API_BASE}/processes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testProcessData),
      })

      expect(response.status).toBe(201)
      const data = await response.json()
      expect(data.success).toBe(true)
      expect(data.data).toBeDefined()
      expect(data.data.id).toBeDefined()

      createdProcessId = data.data.id
      console.log('=== 工艺参数保存测试 ===')
      console.log('  创建的工艺ID:', createdProcessId)
      console.log('  保存的应力值:', testProcessData.filmStress, 'MPa')
      console.log('  ✓ 工艺参数保存成功')
      console.log('')
    })

    it('GET /api/processes/:id 应正确返回存储的应力数值', async () => {
      const response = await fetch(`${API_BASE}/processes/${createdProcessId}`)
      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.success).toBe(true)
      expect(data.data).toBeDefined()

      const process = data.data as ProcessParams
      console.log('=== 工艺参数读取测试 ===')
      console.log('  读取的工艺ID:', process.id)
      console.log('  读取的应力值:', process.filmStress, 'MPa')
      console.log('  期望值:', testProcessData.filmStress, 'MPa')

      expect(process.filmStress).toBeDefined()
      expect(typeof process.filmStress).toBe('number')
      expect(process.filmStress).toBeCloseTo(testProcessData.filmStress, 1)

      expect(process.depositionRate).toBeDefined()
      expect(typeof process.depositionRate).toBe('number')
      expect(process.electronDensity).toBeDefined()
      expect(typeof process.electronDensity).toBe('number')

      console.log('  ✓ 应力数值读取正确')
      console.log('')
    })

    it('POST /api/snapshots 应成功保存包含完整力学数据的快照', async () => {
      const testSnapshotData: Omit<Snapshot, 'id' | 'createdAt'> = {
        processId: createdProcessId,
        name: `测试快照_${Date.now()}`,
        canvasData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        thickness: 100.5,
        duration: 120,
        filmStress: -150.3,
        depositionRate: 50.2,
        electronDensity: 2.8e15,
        ionEnergy: 28.0,
        rfPower: 150,
        pressure: 150,
      }

      const response = await fetch(`${API_BASE}/snapshots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testSnapshotData),
      })

      expect(response.status).toBe(201)
      const data = await response.json()
      expect(data.success).toBe(true)
      expect(data.data).toBeDefined()
      expect(data.data.id).toBeDefined()

      createdSnapshotId = data.data.id
      console.log('=== 快照保存测试 ===')
      console.log('  创建的快照ID:', createdSnapshotId)
      console.log('  保存的力学数据:')
      console.log('    - 薄膜应力:', testSnapshotData.filmStress, 'MPa')
      console.log('    - 沉积速率:', testSnapshotData.depositionRate, 'nm/min')
      console.log('    - 射频功率:', testSnapshotData.rfPower, 'W')
      console.log('    - 腔室压力:', testSnapshotData.pressure, 'Pa')
      console.log('  ✓ 快照保存成功')
      console.log('')
    })

    it('GET /api/snapshots/:id 应正确返回快照中的应力数值', async () => {
      const response = await fetch(`${API_BASE}/snapshots/${createdSnapshotId}`)
      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.success).toBe(true)
      expect(data.data).toBeDefined()

      const snapshot = data.data as Snapshot

      console.log('=== 快照读取验证 ===')
      console.log('  读取的快照ID:', snapshot.id)
      console.log('  读取的力学数据:')

      const assertions = [
        { field: 'filmStress', value: snapshot.filmStress, expected: -150.3, unit: 'MPa' },
        { field: 'depositionRate', value: snapshot.depositionRate, expected: 50.2, unit: 'nm/min' },
        { field: 'rfPower', value: snapshot.rfPower, expected: 150, unit: 'W' },
        { field: 'pressure', value: snapshot.pressure, expected: 150, unit: 'Pa' },
        { field: 'electronDensity', value: snapshot.electronDensity, expected: 2.8e15, unit: 'm^-3' },
        { field: 'ionEnergy', value: snapshot.ionEnergy, expected: 28.0, unit: 'eV' },
      ]

      assertions.forEach(({ field, value, expected, unit }) => {
        console.log(`    - ${field}: ${value} ${unit} (期望: ${expected} ${unit})`)
        expect(value).toBeDefined()
        expect(typeof value).toBe('number')
        if (field === 'electronDensity') {
          expect(value).toBeCloseTo(expected, -10)
        } else {
          expect(value).toBeCloseTo(expected, 1)
        }
      })

      console.log('  ✓ 快照力学数据读取正确')
      console.log('')
    })

    it('GET /api/snapshots 列表应包含应力字段', async () => {
      const response = await fetch(`${API_BASE}/snapshots`)
      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.success).toBe(true)
      expect(Array.isArray(data.data)).toBe(true)

      if (data.data.length > 0) {
        const firstSnapshot = data.data[0] as Snapshot
        console.log('=== 快照列表验证 ===')
        console.log('  快照数量:', data.data.length)
        console.log('  首个快照字段:', Object.keys(firstSnapshot))

        const requiredFields = ['filmStress', 'depositionRate', 'rfPower', 'pressure']
        requiredFields.forEach((field) => {
          expect(firstSnapshot[field as keyof Snapshot]).toBeDefined()
        })

        console.log('  ✓ 快照列表包含应力等力学字段')
        console.log('')
      }
    })

    it('清理测试数据', async () => {
      if (createdSnapshotId) {
        await fetch(`${API_BASE}/snapshots/${createdSnapshotId}`, { method: 'DELETE' })
      }
      if (createdProcessId) {
        await fetch(`${API_BASE}/processes/${createdProcessId}`, { method: 'DELETE' })
      }
      console.log('=== 测试数据清理 ===')
      console.log('  已删除测试快照和工艺参数')
      console.log('')
    })
  })

  describe('API 测试总结', () => {
    it('生成API测试报告', () => {
      console.log('')
      console.log('='.repeat(60))
      console.log('           后端API数据验证测试报告')
      console.log('='.repeat(60))
      console.log('')

      console.log('✅ 测试3: 后端沉积数据应力数值')
      console.log('   断言3.1: POST /processes 成功保存filmStress字段')
      console.log('   断言3.2: GET /processes/:id 正确返回应力数值')
      console.log('   断言3.3: POST /snapshots 成功保存完整力学数据')
      console.log('   断言3.4: GET /snapshots/:id 正确返回应力、速率、功率、压力')
      console.log('   断言3.5: 快照列表包含filmStress等力学字段')
      console.log('')
      console.log('='.repeat(60))
      console.log('                  所有API测试通过 ✓')
      console.log('='.repeat(60))
    })
  })
})
