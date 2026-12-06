import Dexie, { type EntityTable } from 'dexie'
import type { Checkup, DrinkLog, DrinkType, FoodItem, FoodLog, Settings } from '../types.ts'
import { DEFAULT_SETTINGS, SEED_DRINK_TYPES, SEED_FOOD_ITEMS } from './seed.ts'

export type SettingsRow = Settings & { id: 'app' }

export class GoutDB extends Dexie {
  checkups!: EntityTable<Checkup, 'id'>
  drinkLogs!: EntityTable<DrinkLog, 'id'>
  foodLogs!: EntityTable<FoodLog, 'id'>
  drinkTypes!: EntityTable<DrinkType, 'id'>
  foodItems!: EntityTable<FoodItem, 'id'>
  settings!: EntityTable<SettingsRow, 'id'>

  constructor(name = 'gout-tracker') {
    super(name)
    this.version(1).stores({
      checkups: 'id, date',
      drinkLogs: 'id, date, drinkTypeId',
      foodLogs: 'id, date, foodId',
      drinkTypes: 'id, sortOrder',
      foodItems: 'id, sortOrder',
      settings: 'id',
    })
    // DB を初めて作るときだけ初期マスタを入れる
    this.on('populate', async (tx) => {
      await tx.table('drinkTypes').bulkAdd(SEED_DRINK_TYPES)
      await tx.table('foodItems').bulkAdd(SEED_FOOD_ITEMS)
      await tx.table('settings').add({ id: 'app', ...DEFAULT_SETTINGS })
    })
  }
}

export const db = new GoutDB()

export function newId(): string {
  return crypto.randomUUID()
}
