import { addDays } from '../lib/date.ts'
import type { DrinkLog, DrinkType, FoodItem, FoodLog, Settings } from '../types.ts'
import { dailyTotals, loadLevel, type DailyTotals, type LoadLevel } from './daily.ts'

export interface DayResult extends DailyTotals {
  date: string
}

export interface PeriodScore {
  startDate: string
  endDate: string
  days: number
  alcoholPctAvg: number // 日次アルコール負荷%の平均
  purinePctAvg: number // 日次プリン体負荷%の平均
  totalPct: number // 総合負荷% = (アルコール平均 + プリン体平均) / 2
  level: LoadLevel
  alcoholGAvg: number
  purineMgAvg: number
  alcoholFreeDays: number // 休肝日数（純アルコール 0g の日）
  overLimitDays: number // アルコールかプリン体のどちらかが上限を超えた日数
  daily: DayResult[] // 古い順
}

/** 期間の開始日（endDate を含めて days 日間） */
export function periodStart(endDate: string, days: number): string {
  return addDays(endDate, -(days - 1))
}

/**
 * SPEC.md §5.3 期間スコア。
 * endDate を含む直近 days 日について日次負荷%を平均する。記録のない日は0として扱う。
 * 期間外の記録が渡されても無視する。
 */
export function periodScore(params: {
  endDate: string
  days: number
  drinks: DrinkLog[]
  foods: FoodLog[]
  drinkTypes: DrinkType[]
  foodItems: FoodItem[]
  settings: Settings
}): PeriodScore {
  const { endDate, days, drinks, foods, drinkTypes, foodItems, settings } = params
  if (!Number.isInteger(days) || days < 1) throw new RangeError('days must be a positive integer')

  const drinksByDate = groupByDate(drinks)
  const foodsByDate = groupByDate(foods)
  const startDate = periodStart(endDate, days)

  const daily: DayResult[] = []
  for (let i = 0; i < days; i++) {
    const date = addDays(startDate, i)
    const t = dailyTotals(drinksByDate.get(date) ?? [], foodsByDate.get(date) ?? [], drinkTypes, foodItems, settings)
    daily.push({ date, ...t })
  }

  const avg = (f: (d: DayResult) => number) => daily.reduce((s, d) => s + f(d), 0) / days
  const alcoholPctAvg = avg((d) => d.alcoholPct)
  const purinePctAvg = avg((d) => d.purinePct)
  const totalPct = (alcoholPctAvg + purinePctAvg) / 2

  return {
    startDate,
    endDate,
    days,
    alcoholPctAvg,
    purinePctAvg,
    totalPct,
    level: loadLevel(totalPct),
    alcoholGAvg: avg((d) => d.alcoholG),
    purineMgAvg: avg((d) => d.purineMg),
    alcoholFreeDays: daily.filter((d) => d.alcoholG === 0).length,
    overLimitDays: daily.filter((d) => loadLevel(d.alcoholPct) === 'over' || loadLevel(d.purinePct) === 'over').length,
    daily,
  }
}

function groupByDate<T extends { date: string }>(logs: T[]): Map<string, T[]> {
  const m = new Map<string, T[]>()
  for (const l of logs) {
    const list = m.get(l.date)
    if (list) list.push(l)
    else m.set(l.date, [l])
  }
  return m
}
