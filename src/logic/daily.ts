import type { DrinkLog, DrinkType, FoodItem, FoodLog, Settings } from '../types.ts'
import { pureAlcoholG } from './alcohol.ts'

/** お酒に含まれるプリン体 mg */
export function drinkPurineMg(volumeMl: number, purineMgPer100ml: number): number {
  return (volumeMl * purineMgPer100ml) / 100
}

/** 食品に含まれるプリン体 mg */
export function foodPurineMg(grams: number, purineMgPer100g: number): number {
  return (grams * purineMgPer100g) / 100
}

export interface DailyTotals {
  alcoholG: number
  purineMg: number
  alcoholPct: number // アルコール負荷 %
  purinePct: number // プリン体負荷 %
}

/** SPEC.md §5.2 日次の値。マスタにない記録（削除された種類など）は無視する */
export function dailyTotals(
  drinks: DrinkLog[],
  foods: FoodLog[],
  drinkTypes: DrinkType[],
  foodItems: FoodItem[],
  settings: Settings,
): DailyTotals {
  const dt = new Map(drinkTypes.map((d) => [d.id, d]))
  const fi = new Map(foodItems.map((f) => [f.id, f]))
  let alcoholG = 0
  let purineMg = 0
  for (const l of drinks) {
    const t = dt.get(l.drinkTypeId)
    if (!t) continue
    alcoholG += pureAlcoholG(l.volumeMl, t.abv)
    purineMg += drinkPurineMg(l.volumeMl, t.purineMgPer100ml)
  }
  for (const l of foods) {
    const f = fi.get(l.foodId)
    if (!f) continue
    purineMg += foodPurineMg(l.grams, f.purineMgPer100g)
  }
  return {
    alcoholG,
    purineMg,
    alcoholPct: percentOf(alcoholG, settings.alcoholLimitG),
    purinePct: percentOf(purineMg, settings.purineLimitMg),
  }
}

function percentOf(value: number, limit: number): number {
  return limit > 0 ? (value / limit) * 100 : 0
}

export type LoadLevel = 'ok' | 'near' | 'over'

/** SPEC.md §5.3 表示区分：〜79% 目安内 / 80〜100% 目安ぎりぎり / 101%〜 目安超過（整数に丸めて判定） */
export function loadLevel(pct: number): LoadLevel {
  const p = Math.round(pct)
  if (p < 80) return 'ok'
  if (p <= 100) return 'near'
  return 'over'
}

export const LOAD_LEVEL_LABEL: Record<LoadLevel, string> = {
  ok: '目安内',
  near: '目安ぎりぎり',
  over: '目安超過',
}
