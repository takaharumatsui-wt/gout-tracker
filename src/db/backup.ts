import { buildBackup, type BackupData, type BackupFile } from '../logic/backup.ts'
import { db as defaultDb, type GoutDB } from './db.ts'
import { DEFAULT_SETTINGS, SEED_DRINK_TYPES, SEED_FOOD_ITEMS } from './seed.ts'

export async function exportAll(db: GoutDB = defaultDb): Promise<BackupFile> {
  return db.transaction('r', [db.checkups, db.drinkLogs, db.foodLogs, db.drinkTypes, db.foodItems, db.settings], async () => {
    const row = await db.settings.get('app')
    const settings = row
      ? { alcoholLimitG: row.alcoholLimitG, purineLimitMg: row.purineLimitMg, hasComplication: row.hasComplication }
      : DEFAULT_SETTINGS
    return buildBackup({
      checkups: await db.checkups.orderBy('date').toArray(),
      drinkLogs: await db.drinkLogs.orderBy('date').toArray(),
      foodLogs: await db.foodLogs.orderBy('date').toArray(),
      drinkTypes: await db.drinkTypes.orderBy('sortOrder').toArray(),
      foodItems: await db.foodItems.orderBy('sortOrder').toArray(),
      settings,
    })
  })
}

/** 端末内のデータをすべて置き換える（1トランザクション。途中で失敗したら何も変わらない） */
export async function replaceAll(data: BackupData, db: GoutDB = defaultDb): Promise<void> {
  await db.transaction('rw', [db.checkups, db.drinkLogs, db.foodLogs, db.drinkTypes, db.foodItems, db.settings], async () => {
    await Promise.all([
      db.checkups.clear(),
      db.drinkLogs.clear(),
      db.foodLogs.clear(),
      db.drinkTypes.clear(),
      db.foodItems.clear(),
      db.settings.clear(),
    ])
    await db.checkups.bulkAdd(data.checkups)
    await db.drinkLogs.bulkAdd(data.drinkLogs)
    await db.foodLogs.bulkAdd(data.foodLogs)
    await db.drinkTypes.bulkAdd(data.drinkTypes)
    await db.foodItems.bulkAdd(data.foodItems)
    await db.settings.add({ id: 'app', ...data.settings })
  })
}

/** 全データを削除し、初期マスタと既定の設定に戻す */
export async function resetAll(db: GoutDB = defaultDb): Promise<void> {
  await replaceAll(
    {
      checkups: [],
      drinkLogs: [],
      foodLogs: [],
      drinkTypes: SEED_DRINK_TYPES,
      foodItems: SEED_FOOD_ITEMS,
      settings: DEFAULT_SETTINGS,
    },
    db,
  )
}
