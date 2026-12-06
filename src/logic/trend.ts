import { addDays, addMonths, daysBetween, startOfMonth, startOfWeek } from '../lib/date.ts'
import type { Checkup, DrinkLog, DrinkType, FoodItem, FoodLog, Settings } from '../types.ts'
import { periodScore } from './period.ts'

export type TrendRange = '3m' | '1y' | 'all'
export type Granularity = 'week' | 'month'

export interface TrendWindow {
  start: string
  end: string
  granularity: Granularity
}

/**
 * 表示期間を決める。SPEC.md §6.3：1年以上の表示では月ごと、それ以外は週ごと。
 * 全期間は最も古い記録（飲食・健診）から。記録がなければ3カ月表示と同じにする。
 */
export function trendWindow(range: TrendRange, today: string, earliest?: string): TrendWindow {
  if (range === '3m') return { start: addMonths(today, -3), end: today, granularity: 'week' }
  if (range === '1y') return { start: addMonths(today, -12), end: today, granularity: 'month' }
  const start = earliest && earliest < today ? earliest : addMonths(today, -3)
  return { start, end: today, granularity: daysBetween(start, today) >= 365 ? 'month' : 'week' }
}

export interface TrendBucket {
  periodStart: string // 週（月曜）または月（1日）の初日。期間の端で切れていても暦どおり
  periodEnd: string // 週（日曜）または月（末日）の最終日
  start: string // バケットのうち期間内の最初の日
  end: string // バケットのうち期間内の最後の日
  days: number
  alcoholGAvg: number // 1日あたり平均の純アルコール g
  purineMgAvg: number // 1日あたり平均のプリン体 mg
}

/**
 * 週（月曜始まり）または月ごとに、1日あたりの平均アルコール g・プリン体 mg を出す。
 * 記録のない日は0として平均する。期間の端のバケットは期間内の日数だけで平均する。
 */
export function trendBuckets(params: {
  window: TrendWindow
  drinks: DrinkLog[]
  foods: FoodLog[]
  drinkTypes: DrinkType[]
  foodItems: FoodItem[]
  settings: Settings
}): TrendBucket[] {
  const { window: w, drinks, foods, drinkTypes, foodItems, settings } = params
  if (w.start > w.end) return []
  const { daily } = periodScore({
    endDate: w.end,
    days: daysBetween(w.start, w.end) + 1,
    drinks,
    foods,
    drinkTypes,
    foodItems,
    settings,
  })
  const keyOf = w.granularity === 'week' ? startOfWeek : startOfMonth
  const endOf = (key: string) => (w.granularity === 'week' ? addDays(key, 6) : addDays(addMonths(key, 1), -1))

  const buckets: TrendBucket[] = []
  let cur: { key: string; start: string; end: string; days: number; alc: number; pur: number } | null = null
  const flush = () => {
    if (cur)
      buckets.push({
        periodStart: cur.key,
        periodEnd: endOf(cur.key),
        start: cur.start,
        end: cur.end,
        days: cur.days,
        alcoholGAvg: cur.alc / cur.days,
        purineMgAvg: cur.pur / cur.days,
      })
  }
  for (const d of daily) {
    const key = keyOf(d.date)
    if (!cur || cur.key !== key) {
      flush()
      cur = { key, start: d.date, end: d.date, days: 0, alc: 0, pur: 0 }
    }
    cur.end = d.date
    cur.days++
    cur.alc += d.alcoholG
    cur.pur += d.purineMg
  }
  flush()
  return buckets
}

/** 期間内の健診（古い順） */
export function checkupsInWindow(checkups: Checkup[], w: TrendWindow): Checkup[] {
  return checkups.filter((c) => c.date >= w.start && c.date <= w.end).sort((a, b) => a.date.localeCompare(b.date))
}

/**
 * グラフの横軸の座標。1バケット（週または月）を幅1とし、axisStart（最初のバケットの初日）を0とする。
 * 月の長さが違っても棒が等間隔に並び、健診の点は週・月の中の位置に置ける。
 */
export function bucketX(granularity: Granularity, axisStart: string, key: string): number {
  if (granularity === 'week') return daysBetween(axisStart, key) / 7
  const [y0, m0] = axisStart.split('-').map(Number)
  const [y, m, d] = key.split('-').map(Number)
  const daysInMonth = new Date(y, m, 0).getDate()
  return (y - y0) * 12 + (m - m0) + (d - 1) / daysInMonth
}
