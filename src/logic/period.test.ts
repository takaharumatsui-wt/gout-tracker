import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, SEED_DRINK_TYPES, SEED_FOOD_ITEMS } from '../db/seed.ts'
import type { DrinkLog, FoodLog } from '../types.ts'
import { periodScore, periodStart } from './period.ts'

let seq = 0
const drink = (date: string, drinkTypeId: string, volumeMl: number): DrinkLog => ({
  id: `d${seq++}`,
  date,
  drinkTypeId,
  volumeMl,
  createdAt: 0,
})
const food = (date: string, foodId: string, grams: number): FoodLog => ({
  id: `f${seq++}`,
  date,
  foodId,
  grams,
  createdAt: 0,
})

const score = (days: number, drinks: DrinkLog[], foods: FoodLog[] = [], settings = DEFAULT_SETTINGS) =>
  periodScore({
    endDate: '2026-12-07',
    days,
    drinks,
    foods,
    drinkTypes: SEED_DRINK_TYPES,
    foodItems: SEED_FOOD_ITEMS,
    settings,
  })

describe('periodStart', () => {
  it('7日間は6日前から', () => expect(periodStart('2026-12-07', 7)).toBe('2026-12-01'))
  it('30日間は月をまたぐ', () => expect(periodStart('2026-12-07', 30)).toBe('2026-11-08'))
  it('年をまたぐ', () => expect(periodStart('2027-01-03', 7)).toBe('2026-12-28'))
})

describe('periodScore', () => {
  it('記録がなければ0%・全日休肝日・超過0日', () => {
    const s = score(7, [])
    expect(s.totalPct).toBe(0)
    expect(s.level).toBe('ok')
    expect(s.alcoholFreeDays).toBe(7)
    expect(s.overLimitDays).toBe(0)
    expect(s.daily).toHaveLength(7)
    expect(s.daily[0].date).toBe('2026-12-01')
    expect(s.daily[6].date).toBe('2026-12-07')
  })

  it('記録のない日は0として平均する', () => {
    // 1日だけビール2本（28g = 140%）→ 7日平均 20%
    const s = score(7, [drink('2026-12-03', 'beer', 350), drink('2026-12-03', 'beer', 350)])
    expect(s.alcoholPctAvg).toBeCloseTo(20)
    expect(s.alcoholGAvg).toBeCloseTo(4)
    expect(s.alcoholFreeDays).toBe(6)
    expect(s.overLimitDays).toBe(1)
  })

  it('総合負荷はアルコールとプリン体の平均の平均', () => {
    // 毎日ビール1本（14g=70%, 21mg）＋鶏レバー50g（156mg）→ プリン体 177mg = 44.25%
    const dates = Array.from({ length: 7 }, (_, i) => `2026-12-0${i + 1}`)
    const s = score(
      7,
      dates.map((d) => drink(d, 'beer', 350)),
      dates.map((d) => food(d, 'chicken-liver', 50)),
    )
    expect(s.alcoholPctAvg).toBeCloseTo(70)
    expect(s.purinePctAvg).toBeCloseTo(44.25)
    expect(s.totalPct).toBeCloseTo((70 + 44.25) / 2)
    expect(s.level).toBe('ok')
    expect(s.alcoholFreeDays).toBe(0)
    expect(s.overLimitDays).toBe(0)
  })

  it('期間外の記録は含めない', () => {
    const s = score(7, [drink('2026-11-30', 'beer', 3500), drink('2026-12-08', 'beer', 3500)])
    expect(s.totalPct).toBe(0)
    expect(s.alcoholFreeDays).toBe(7)
  })

  it('30日と7日で平均の分母が違う', () => {
    const d = [drink('2026-12-07', 'sake', 180)] // 21.6g = 108%
    expect(score(7, d).alcoholPctAvg).toBeCloseTo(108 / 7)
    expect(score(30, d).alcoholPctAvg).toBeCloseTo(108 / 30)
  })

  it('プリン体だけ超過した日も上限超過日に数える', () => {
    const s = score(7, [], [food('2026-12-05', 'chirimen', 60)]) // 447.6mg = 111.9%
    expect(s.overLimitDays).toBe(1)
    expect(s.alcoholFreeDays).toBe(7)
  })

  it('ちょうど上限（100%）は超過に数えない', () => {
    // 焼酎25度 100ml = 20g ちょうど
    const s = score(7, [drink('2026-12-05', 'shochu', 100)])
    expect(s.daily[4].alcoholPct).toBeCloseTo(100)
    expect(s.overLimitDays).toBe(0)
  })

  it('総合負荷の区分（黄・赤）', () => {
    const everyDay = (ml: number) =>
      Array.from({ length: 7 }, (_, i) => drink(`2026-12-0${i + 1}`, 'chuhai', ml)) // チューハイはプリン体0
    // 20g/日 → アルコール100%・プリン体0% → 総合50%
    expect(score(7, everyDay(500)).level).toBe('ok')
    // 32g/日 → 160% → 総合80%
    expect(score(7, everyDay(800)).level).toBe('near')
    // 44g/日 → 220% → 総合110%
    expect(score(7, everyDay(1100)).level).toBe('over')
  })

  it('days が不正なら例外', () => {
    expect(() => score(0, [])).toThrow(RangeError)
  })
})
