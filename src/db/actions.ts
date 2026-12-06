import type { Checkup } from '../types.ts'
import { db, newId } from './db.ts'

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
