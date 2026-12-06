import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { GoutDB } from './db.ts'
import { SEED_DRINK_TYPES, SEED_FOOD_ITEMS } from './seed.ts'

describe('GoutDB', () => {
  let name = ''
  afterEach(async () => {
    await GoutDB.delete(name)
  })

  it('初回作成時に初期マスタと設定が入り、閉じて開き直しても記録が残る', async () => {
    name = `test-${crypto.randomUUID()}`
    const db1 = new GoutDB(name)
    expect(await db1.drinkTypes.count()).toBe(SEED_DRINK_TYPES.length)
    expect(await db1.foodItems.count()).toBe(SEED_FOOD_ITEMS.length)
    expect((await db1.settings.get('app'))?.alcoholLimitG).toBe(20)
    await db1.drinkLogs.add({ id: 'x', date: '2026-12-06', drinkTypeId: 'beer', volumeMl: 350, createdAt: 1 })
    db1.close()

    const db2 = new GoutDB(name)
    expect(await db2.drinkLogs.get('x')).toMatchObject({ volumeMl: 350 })
    // 再オープンで初期データが二重に入らない
    expect(await db2.drinkTypes.count()).toBe(SEED_DRINK_TYPES.length)
    db2.close()
  })
})
