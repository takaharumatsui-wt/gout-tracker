import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, SEED_DRINK_TYPES, SEED_FOOD_ITEMS } from '../db/seed.ts'
import { BackupError, backupFileName, buildBackup, parseBackup, type BackupData } from './backup.ts'

const sample: BackupData = {
  checkups: [
    { id: 'c1', date: '2026-04-01', uricAcid: 7.6, heightCm: 172, weightKg: 75, onMedication: true, memo: 'メモ' },
    { id: 'c2', date: '2026-10-01', uricAcid: 6.8 },
  ],
  drinkLogs: [{ id: 'd1', date: '2026-12-01', drinkTypeId: 'beer', volumeMl: 350, createdAt: 1764547200000 }],
  foodLogs: [{ id: 'f1', date: '2026-12-01', foodId: 'chicken-liver', grams: 50, createdAt: 1764547200001 }],
  drinkTypes: SEED_DRINK_TYPES,
  foodItems: [
    ...SEED_FOOD_ITEMS,
    { id: 'u1', name: '白子', purineMgPer100g: 305, defaultPortionG: 50, isUserDefined: true, sortOrder: 13 },
  ],
  settings: { ...DEFAULT_SETTINGS, alcoholLimitG: 25, hasComplication: true },
}

/** 実際の書き出し・読み込みと同じく JSON 文字列を経由する */
const roundTrip = (d: BackupData) => parseBackup(JSON.parse(JSON.stringify(buildBackup(d))))

describe('backup', () => {
  it('書き出して読み込むと完全に同じデータに戻る', () => {
    expect(roundTrip(sample)).toEqual(sample)
  })

  it('ファイルにはアプリ名・版・書き出し日時が入る', () => {
    const f = buildBackup(sample, new Date('2026-12-06T03:00:00Z'))
    expect(f).toMatchObject({ app: 'gout-tracker', version: 1, exportedAt: '2026-12-06T03:00:00.000Z' })
  })

  it('ファイル名', () => expect(backupFileName('2026-12-06')).toBe('gout-tracker-2026-12-06.json'))

  const withData = (patch: (d: Record<string, unknown>) => void) => {
    const f = JSON.parse(JSON.stringify(buildBackup(sample)))
    patch(f.data)
    return f
  }

  it.each([
    ['別アプリのファイル', { app: 'other', version: 1, data: {} }, 'このアプリで書き出したファイルではありません'],
    ['JSON が配列', [], 'このアプリで書き出したファイルではありません'],
    ['新しい版', { app: 'gout-tracker', version: 99, data: {} }, '新しい版'],
    ['data なし', { app: 'gout-tracker', version: 1 }, 'データが含まれていません'],
  ])('%s は拒否する', (_, json, msg) => {
    expect(() => parseBackup(json)).toThrow(BackupError)
    expect(() => parseBackup(json)).toThrow(msg)
  })

  it('尿酸値が数値でなければ何件目か示して拒否する', () => {
    const f = withData((d) => ((d.checkups as Record<string, unknown>[])[1].uricAcid = '6.8'))
    expect(() => parseBackup(f)).toThrow('健診の2件目の「uricAcid」が不正です')
  })

  it('日付の形式が違えば拒否する', () => {
    const f = withData((d) => ((d.drinkLogs as Record<string, unknown>[])[0].date = '2026/12/01'))
    expect(() => parseBackup(f)).toThrow('日付')
  })

  it('ID の重複を拒否する', () => {
    const f = withData((d) => (d.drinkLogs as unknown[]).push((d.drinkLogs as unknown[])[0]))
    expect(() => parseBackup(f)).toThrow('重複')
  })

  it('配列がなければ拒否する', () => {
    const f = withData((d) => delete d.foodLogs)
    expect(() => parseBackup(f)).toThrow('食事記録')
  })

  it('設定が不正なら拒否する', () => {
    const f = withData((d) => ((d.settings as Record<string, unknown>).hasComplication = 'yes'))
    expect(() => parseBackup(f)).toThrow('設定')
  })

  it('未知のキーは取り込まない', () => {
    const f = withData((d) => ((d.checkups as Record<string, unknown>[])[0].evil = '<script>'))
    expect(parseBackup(f).checkups[0]).not.toHaveProperty('evil')
  })
})
