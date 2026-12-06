import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { parseBackup } from '../logic/backup.ts'
import { exportAll, replaceAll, resetAll } from './backup.ts'
import { GoutDB } from './db.ts'
import { SEED_DRINK_TYPES, SEED_FOOD_ITEMS } from './seed.ts'

let db: GoutDB
afterEach(async () => {
  db.close()
  await GoutDB.delete(db.name)
})

async function populated() {
  db = new GoutDB(`test-${crypto.randomUUID()}`)
  await db.checkups.add({ id: 'c1', date: '2026-04-01', uricAcid: 7.6, onMedication: true, memo: 'memo' })
  await db.drinkLogs.add({ id: 'd1', date: '2026-12-01', drinkTypeId: 'beer', volumeMl: 350, createdAt: 1 })
  await db.foodLogs.add({ id: 'f1', date: '2026-12-01', foodId: 'u1', grams: 40, createdAt: 2 })
  await db.foodItems.add({ id: 'u1', name: '白子', purineMgPer100g: 305, defaultPortionG: 50, isUserDefined: true, sortOrder: 13 })
  await db.drinkTypes.update('beer', { purineMgPer100ml: 7 })
  await db.settings.update('app', { alcoholLimitG: 30, hasComplication: true })
  return db
}

describe('書き出し・読み込み（IndexedDB）', () => {
  it('書き出し → 全削除 → 読み込みで完全に復元される', async () => {
    await populated()
    const file = JSON.stringify(await exportAll(db))

    await resetAll(db)
    expect(await db.checkups.count()).toBe(0)
    expect(await db.drinkLogs.count()).toBe(0)
    expect((await db.settings.get('app'))?.alcoholLimitG).toBe(20)

    await replaceAll(parseBackup(JSON.parse(file)), db)
    const again = await exportAll(db)
    expect(again.data).toEqual(JSON.parse(file).data)
    expect(await db.drinkTypes.get('beer')).toMatchObject({ purineMgPer100ml: 7 })
    expect(await db.foodItems.get('u1')).toMatchObject({ name: '白子' })
  })

  it('全削除で初期マスタと既定の設定に戻る', async () => {
    await populated()
    await resetAll(db)
    expect(await db.drinkTypes.orderBy('sortOrder').toArray()).toEqual(SEED_DRINK_TYPES)
    expect(await db.foodItems.orderBy('sortOrder').toArray()).toEqual(SEED_FOOD_ITEMS)
    expect(await db.settings.get('app')).toEqual({ id: 'app', alcoholLimitG: 20, purineLimitMg: 400, hasComplication: false })
  })

  it('読み込みが途中で失敗したら元のデータのまま', async () => {
    await populated()
    const before = await exportAll(db)
    const bad = { ...before.data, drinkLogs: [...before.data.drinkLogs, { ...before.data.drinkLogs[0] }] } // ID 重複
    await expect(replaceAll(bad, db)).rejects.toThrow()
    expect((await exportAll(db)).data).toEqual(before.data)
  })
})
