import { useLiveQuery } from 'dexie-react-hooks'
import type { Settings } from '../types.ts'
import { db } from './db.ts'
import { DEFAULT_SETTINGS } from './seed.ts'

export function useSettings(): Settings {
  const row = useLiveQuery(() => db.settings.get('app'))
  if (!row) return DEFAULT_SETTINGS
  const { alcoholLimitG, purineLimitMg, hasComplication } = row
  return { alcoholLimitG, purineLimitMg, hasComplication }
}

export function useDrinkTypes() {
  return useLiveQuery(() => db.drinkTypes.orderBy('sortOrder').toArray())
}

export function useFoodItems() {
  return useLiveQuery(() => db.foodItems.orderBy('sortOrder').toArray())
}

export function useDayLogs(date: string) {
  return useLiveQuery(
    async () => ({
      drinks: await db.drinkLogs.where('date').equals(date).toArray(),
      foods: await db.foodLogs.where('date').equals(date).toArray(),
    }),
    [date],
  )
}

/** 食品ごとの使用回数（よく使う食品の並べ替え用） */
export function useFoodUsageCounts() {
  return useLiveQuery(async () => {
    const counts = new Map<string, number>()
    await db.foodLogs.each((l) => counts.set(l.foodId, (counts.get(l.foodId) ?? 0) + 1))
    return counts
  })
}

/** start〜end（両端含む）の記録 */
export function useLogsBetween(start: string, end: string) {
  return useLiveQuery(
    async () => ({
      drinks: await db.drinkLogs.where('date').between(start, end, true, true).toArray(),
      foods: await db.foodLogs.where('date').between(start, end, true, true).toArray(),
    }),
    [start, end],
  )
}

export function useCheckups() {
  return useLiveQuery(() => db.checkups.toArray())
}

/** 最も古い記録日（飲酒・食事・健診）。記録がなければ undefined */
export function useEarliestDate() {
  return useLiveQuery(async () => {
    const dates = [
      (await db.drinkLogs.orderBy('date').first())?.date,
      (await db.foodLogs.orderBy('date').first())?.date,
      (await db.checkups.orderBy('date').first())?.date,
    ].filter((d): d is string => !!d)
    return dates.length ? dates.sort()[0] : null
  })
}

/** 設定の行（読み込み中は undefined。既定値で埋めない） */
export function useSettingsRow() {
  return useLiveQuery(async () => (await db.settings.get('app')) ?? null)
}
