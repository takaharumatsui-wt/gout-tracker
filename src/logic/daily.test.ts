import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, SEED_DRINK_TYPES, SEED_FOOD_ITEMS } from '../db/seed.ts'
import type { DrinkLog, FoodLog } from '../types.ts'
import { dailyTotals, drinkPurineMg, foodPurineMg, loadLevel } from './daily.ts'

const drink = (drinkTypeId: string, volumeMl: number): DrinkLog => ({
  id: crypto.randomUUID(),
  date: '2026-12-06',
  drinkTypeId,
  volumeMl,
  createdAt: 0,
})
const food = (foodId: string, grams: number): FoodLog => ({
  id: crypto.randomUUID(),
  date: '2026-12-06',
  foodId,
  grams,
  createdAt: 0,
})

describe('プリン体', () => {
  it('ビール350mlは21mg', () => expect(drinkPurineMg(350, 6)).toBeCloseTo(21))
  it('鶏レバー50gは156mg', () => expect(foodPurineMg(50, 312)).toBeCloseTo(156))
})

describe('dailyTotals', () => {
  const totals = (d: DrinkLog[], f: FoodLog[], s = DEFAULT_SETTINGS) =>
    dailyTotals(d, f, SEED_DRINK_TYPES, SEED_FOOD_ITEMS, s)

  it('記録がなければすべて0', () => {
    expect(totals([], [])).toEqual({ alcoholG: 0, purineMg: 0, alcoholPct: 0, purinePct: 0 })
  })

  it('ビール2本＋鶏レバー50g', () => {
    const t = totals([drink('beer', 350), drink('beer', 350)], [food('chicken-liver', 50)])
    expect(t.alcoholG).toBeCloseTo(28) // 14g × 2
    expect(t.purineMg).toBeCloseTo(42 + 156)
    expect(t.alcoholPct).toBeCloseTo(140) // 28 / 20
    expect(t.purinePct).toBeCloseTo(49.5) // 198 / 400
  })

  it('上限値の設定を反映する', () => {
    const t = totals([drink('sake', 180)], [], { ...DEFAULT_SETTINGS, alcoholLimitG: 40 })
    expect(t.alcoholPct).toBeCloseTo(54) // 21.6 / 40
  })

  it('マスタにない記録は無視する', () => {
    expect(totals([drink('unknown', 350)], [food('unknown', 100)]).purineMg).toBe(0)
  })

  it('上限0でも割り算で壊れない', () => {
    const t = totals([drink('beer', 350)], [], { ...DEFAULT_SETTINGS, alcoholLimitG: 0 })
    expect(t.alcoholPct).toBe(0)
  })
})

describe('loadLevel', () => {
  it.each([
    [0, 'ok'],
    [79, 'ok'],
    [79.4, 'ok'],
    [80, 'near'],
    [100, 'near'],
    [100.4, 'near'],
    [101, 'over'],
    [250, 'over'],
  ] as const)('%d%% → %s', (pct, level) => expect(loadLevel(pct)).toBe(level))
})
