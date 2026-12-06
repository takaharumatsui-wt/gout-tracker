import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, SEED_DRINK_TYPES, SEED_FOOD_ITEMS } from '../db/seed.ts'
import type { Checkup, DrinkLog, FoodLog } from '../types.ts'
import { bucketX, checkupsInWindow, trendBuckets, trendWindow, type TrendWindow } from './trend.ts'

const drink = (date: string, drinkTypeId: string, volumeMl: number): DrinkLog => ({
  id: `${date}-${drinkTypeId}-${volumeMl}`,
  date,
  drinkTypeId,
  volumeMl,
  createdAt: 0,
})
const food = (date: string, foodId: string, grams: number): FoodLog => ({
  id: `${date}-${foodId}`,
  date,
  foodId,
  grams,
  createdAt: 0,
})

const buckets = (window: TrendWindow, drinks: DrinkLog[], foods: FoodLog[] = []) =>
  trendBuckets({ window, drinks, foods, drinkTypes: SEED_DRINK_TYPES, foodItems: SEED_FOOD_ITEMS, settings: DEFAULT_SETTINGS })

describe('trendWindow', () => {
  const today = '2026-12-06'
  it('3カ月は週ごと', () => expect(trendWindow('3m', today)).toEqual({ start: '2026-09-06', end: today, granularity: 'week' }))
  it('1年は月ごと', () => expect(trendWindow('1y', today)).toEqual({ start: '2025-12-06', end: today, granularity: 'month' }))
  it('全期間：1年未満なら週ごと', () =>
    expect(trendWindow('all', today, '2026-06-01')).toEqual({ start: '2026-06-01', end: today, granularity: 'week' }))
  it('全期間：1年以上なら月ごと', () =>
    expect(trendWindow('all', today, '2024-04-01')).toEqual({ start: '2024-04-01', end: today, granularity: 'month' }))
  it('全期間：記録がなければ3カ月', () => expect(trendWindow('all', today).start).toBe('2026-09-06'))
})

describe('trendBuckets', () => {
  it('週ごと（月曜始まり）、端の週は期間内の日数で平均する', () => {
    // 2026-12-03(木)〜2026-12-13(日)：12/3-12/6 の4日、12/7-12/13 の7日
    const w: TrendWindow = { start: '2026-12-03', end: '2026-12-13', granularity: 'week' }
    const b = buckets(w, [drink('2026-12-05', 'beer', 350)]) // 14g
    expect(b).toHaveLength(2)
    expect(b[0]).toMatchObject({
      periodStart: '2026-11-30',
      periodEnd: '2026-12-06',
      start: '2026-12-03',
      end: '2026-12-06',
      days: 4,
    })
    expect(b[0].alcoholGAvg).toBeCloseTo(14 / 4)
    expect(b[0].purineMgAvg).toBeCloseTo(21 / 4)
    expect(b[1]).toMatchObject({ start: '2026-12-07', end: '2026-12-13', days: 7, alcoholGAvg: 0 })
  })

  it('月ごと', () => {
    const w: TrendWindow = { start: '2026-10-15', end: '2026-12-06', granularity: 'month' }
    const b = buckets(w, [drink('2026-11-10', 'sake', 180)], [food('2026-11-20', 'chicken-liver', 50)])
    expect(b.map((x) => [x.start, x.end, x.days])).toEqual([
      ['2026-10-15', '2026-10-31', 17],
      ['2026-11-01', '2026-11-30', 30],
      ['2026-12-01', '2026-12-06', 6],
    ])
    expect(b.map((x) => [x.periodStart, x.periodEnd])).toEqual([
      ['2026-10-01', '2026-10-31'],
      ['2026-11-01', '2026-11-30'],
      ['2026-12-01', '2026-12-31'],
    ])
    expect(b[1].alcoholGAvg).toBeCloseTo(21.6 / 30)
    expect(b[1].purineMgAvg).toBeCloseTo((2.16 + 156) / 30)
  })

  it('日数の合計は期間の日数と一致する', () => {
    const w: TrendWindow = { start: '2025-12-06', end: '2026-12-06', granularity: 'month' }
    expect(buckets(w, []).reduce((s, x) => s + x.days, 0)).toBe(366)
  })

  it('開始が終了より後なら空', () => {
    expect(buckets({ start: '2026-12-07', end: '2026-12-06', granularity: 'week' }, [])).toEqual([])
  })
})

describe('checkupsInWindow', () => {
  const c = (date: string): Checkup => ({ id: date, date, uricAcid: 7 })
  it('期間内だけを古い順に', () => {
    const w: TrendWindow = { start: '2026-01-01', end: '2026-12-06', granularity: 'month' }
    expect(checkupsInWindow([c('2026-10-01'), c('2025-10-01'), c('2026-04-01')], w).map((x) => x.date)).toEqual([
      '2026-04-01',
      '2026-10-01',
    ])
  })
})

describe('bucketX', () => {
  it('週：月曜が整数、1日 = 1/7', () => {
    expect(bucketX('week', '2026-11-30', '2026-11-30')).toBe(0)
    expect(bucketX('week', '2026-11-30', '2026-12-07')).toBe(1)
    expect(bucketX('week', '2026-11-30', '2026-12-10')).toBeCloseTo(10 / 7)
  })
  it('月：1日が整数、月の長さに比例', () => {
    expect(bucketX('month', '2025-12-01', '2025-12-01')).toBe(0)
    expect(bucketX('month', '2025-12-01', '2026-02-01')).toBe(2)
    expect(bucketX('month', '2025-12-01', '2026-02-15')).toBeCloseTo(2 + 14 / 28)
  })
})
