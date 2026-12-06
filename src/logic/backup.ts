import type { Checkup, DrinkLog, DrinkType, FoodItem, FoodLog, Settings } from '../types.ts'

export const BACKUP_APP = 'gout-tracker'
export const BACKUP_VERSION = 1

export interface BackupData {
  checkups: Checkup[]
  drinkLogs: DrinkLog[]
  foodLogs: FoodLog[]
  drinkTypes: DrinkType[]
  foodItems: FoodItem[]
  settings: Settings
}

export interface BackupFile {
  app: typeof BACKUP_APP
  version: number
  exportedAt: string // ISO 8601
  data: BackupData
}

export function buildBackup(data: BackupData, now = new Date()): BackupFile {
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), data }
}

/** 書き出しファイル名（例: gout-tracker-2026-12-06.json） */
export function backupFileName(dateKey: string): string {
  return `gout-tracker-${dateKey}.json`
}

export class BackupError extends Error {}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function fail(msg: string): never {
  throw new BackupError(msg)
}

function str(o: Obj, k: string, where: string): string {
  const v = o[k]
  if (typeof v !== 'string' || v === '') fail(`${where}の「${k}」が不正です`)
  return v
}
function date(o: Obj, k: string, where: string): string {
  const v = str(o, k, where)
  if (!DATE_RE.test(v)) fail(`${where}の「${k}」が日付（YYYY-MM-DD）ではありません`)
  return v
}
function num(o: Obj, k: string, where: string): number {
  const v = o[k]
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) fail(`${where}の「${k}」が不正です`)
  return v
}
function optNum(o: Obj, k: string, where: string): number | undefined {
  return o[k] === undefined || o[k] === null ? undefined : num(o, k, where)
}
function bool(o: Obj, k: string, where: string): boolean {
  const v = o[k]
  if (typeof v !== 'boolean') fail(`${where}の「${k}」が不正です`)
  return v
}

function list<T>(data: Obj, key: string, label: string, parse: (o: Obj, where: string) => T): T[] {
  const arr = data[key]
  if (!Array.isArray(arr)) fail(`「${label}」のデータがありません`)
  const ids = new Set<string>()
  return arr.map((item, i) => {
    const where = `${label}の${i + 1}件目`
    if (!isObj(item)) fail(`${where}が不正です`)
    const parsed = parse(item, where) as T & { id: string }
    if (ids.has(parsed.id)) fail(`${label}の ID「${parsed.id}」が重複しています`)
    ids.add(parsed.id)
    return parsed
  })
}

/** 余計なキーを落とし、undefined のキーを作らない */
function compact<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T
}

/**
 * 読み込んだ JSON を検証してアプリのデータに変換する。不正なら BackupError（日本語メッセージ）を投げる。
 * 一部だけ読み込むことはせず、どこか1か所でも不正なら全体を拒否する。
 */
export function parseBackup(json: unknown): BackupData {
  if (!isObj(json) || json.app !== BACKUP_APP) fail('このアプリで書き出したファイルではありません')
  if (typeof json.version !== 'number') fail('ファイルの形式が不正です')
  if (json.version > BACKUP_VERSION) fail('新しい版のアプリで書き出されたファイルです。アプリを更新してから読み込んでください')
  const data = json.data
  if (!isObj(data)) fail('ファイルにデータが含まれていません')

  const checkups = list(data, 'checkups', '健診', (o, w) => {
    const memo = o.memo
    if (memo !== undefined && typeof memo !== 'string') fail(`${w}の「memo」が不正です`)
    const onMedication = o.onMedication === undefined ? undefined : bool(o, 'onMedication', w)
    return compact<Checkup>({
      id: str(o, 'id', w),
      date: date(o, 'date', w),
      uricAcid: num(o, 'uricAcid', w),
      heightCm: optNum(o, 'heightCm', w),
      weightKg: optNum(o, 'weightKg', w),
      egfr: optNum(o, 'egfr', w),
      creatinine: optNum(o, 'creatinine', w),
      triglyceride: optNum(o, 'triglyceride', w),
      systolicBp: optNum(o, 'systolicBp', w),
      diastolicBp: optNum(o, 'diastolicBp', w),
      onMedication,
      memo: memo as string | undefined,
    })
  })
  const drinkLogs = list(data, 'drinkLogs', '飲酒記録', (o, w) => ({
    id: str(o, 'id', w),
    date: date(o, 'date', w),
    drinkTypeId: str(o, 'drinkTypeId', w),
    volumeMl: num(o, 'volumeMl', w),
    createdAt: num(o, 'createdAt', w),
  }))
  const foodLogs = list(data, 'foodLogs', '食事記録', (o, w) => ({
    id: str(o, 'id', w),
    date: date(o, 'date', w),
    foodId: str(o, 'foodId', w),
    grams: num(o, 'grams', w),
    createdAt: num(o, 'createdAt', w),
  }))
  const drinkTypes = list(data, 'drinkTypes', 'お酒マスタ', (o, w) => ({
    id: str(o, 'id', w),
    name: str(o, 'name', w),
    abv: num(o, 'abv', w),
    purineMgPer100ml: num(o, 'purineMgPer100ml', w),
    defaultServingMl: num(o, 'defaultServingMl', w),
    sortOrder: num(o, 'sortOrder', w),
  }))
  const foodItems = list(data, 'foodItems', '食品マスタ', (o, w) => ({
    id: str(o, 'id', w),
    name: str(o, 'name', w),
    purineMgPer100g: num(o, 'purineMgPer100g', w),
    defaultPortionG: num(o, 'defaultPortionG', w),
    isUserDefined: bool(o, 'isUserDefined', w),
    sortOrder: num(o, 'sortOrder', w),
  }))

  const s = data.settings
  if (!isObj(s)) fail('設定のデータがありません')
  const settings: Settings = {
    alcoholLimitG: num(s, 'alcoholLimitG', '設定'),
    purineLimitMg: num(s, 'purineLimitMg', '設定'),
    hasComplication: bool(s, 'hasComplication', '設定'),
  }

  return { checkups, drinkLogs, foodLogs, drinkTypes, foodItems, settings }
}
