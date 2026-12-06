import type { Checkup, DrinkType, FoodItem, Settings } from '../types.ts'
import { db, newId } from './db.ts'
import { DEFAULT_SETTINGS } from './seed.ts'

export async function addDrinkLog(date: string, drinkTypeId: string, volumeMl: number) {
  await db.drinkLogs.add({ id: newId(), date, drinkTypeId, volumeMl, createdAt: Date.now() })
}

export async function addFoodLog(date: string, foodId: string, grams: number) {
  await db.foodLogs.add({ id: newId(), date, foodId, grams, createdAt: Date.now() })
}

export async function updateDrinkVolume(id: string, volumeMl: number) {
  await db.drinkLogs.update(id, { volumeMl })
}

export async function updateFoodGrams(id: string, grams: number) {
  await db.foodLogs.update(id, { grams })
}

export async function deleteDrinkLog(id: string) {
  await db.drinkLogs.delete(id)
}

export async function deleteFoodLog(id: string) {
  await db.foodLogs.delete(id)
}

/** iOS などでストレージが勝手に消されにくくするよう永続化を要求する（失敗しても問題なし） */
export async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist()
    }
  } catch {
    // 非対応ブラウザでは何もしない
  }
}

export async function saveCheckup(checkup: Checkup) {
  await db.checkups.put(checkup)
}

export async function deleteCheckup(id: string) {
  await db.checkups.delete(id)
}

export async function saveSettings(patch: Partial<Settings>) {
  const cur = await db.settings.get('app')
  await db.settings.put({ ...DEFAULT_SETTINGS, ...cur, ...patch, id: 'app' })
}

/** sortOrder が負なら新規として末尾に追加する */
export async function saveDrinkType(t: DrinkType) {
  const sortOrder = t.sortOrder >= 0 ? t.sortOrder : ((await db.drinkTypes.orderBy('sortOrder').last())?.sortOrder ?? -1) + 1
  await db.drinkTypes.put({ ...t, sortOrder })
}

export async function saveFoodItem(f: FoodItem) {
  const sortOrder = f.sortOrder >= 0 ? f.sortOrder : ((await db.foodItems.orderBy('sortOrder').last())?.sortOrder ?? -1) + 1
  await db.foodItems.put({ ...f, sortOrder })
}

/** 記録で使われていなければ削除する。使われていれば件数を返して削除しない */
export async function deleteDrinkTypeIfUnused(id: string): Promise<number> {
  const used = await db.drinkLogs.where('drinkTypeId').equals(id).count()
  if (used === 0) await db.drinkTypes.delete(id)
  return used
}

export async function deleteFoodItemIfUnused(id: string): Promise<number> {
  const used = await db.foodLogs.where('foodId').equals(id).count()
  if (used === 0) await db.foodItems.delete(id)
  return used
}
