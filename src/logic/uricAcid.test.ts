import { describe, expect, it } from 'vitest'
import type { Checkup } from '../types.ts'
import { formatDelta, latestUricAcid, uricAcidCategory } from './uricAcid.ts'

describe('uricAcidCategory', () => {
  it.each([
    [5.2, 'good', 'green'],
    [6.0, 'good', 'green'],
    [6.04, 'good', 'green'], // 丸めて 6.0
    [6.1, 'slightlyHigh', 'yellow'],
    [7.0, 'slightlyHigh', 'yellow'],
    [7.1, 'hyperuricemia', 'orange'],
    [7.9, 'hyperuricemia', 'orange'],
    [8.0, 'considerTreatment', 'orange'],
    [8.9, 'considerTreatment', 'orange'],
    [9.0, 'treatment', 'red'],
    [10.5, 'treatment', 'red'],
  ] as const)('%s mg/dL（合併症なし）→ %s / %s', (v, level, color) => {
    expect(uricAcidCategory(v, false)).toMatchObject({ level, color })
  })

  it('8.0〜8.9 は合併症ありなら赤', () => {
    expect(uricAcidCategory(8.0, true).color).toBe('red')
    expect(uricAcidCategory(8.9, true).color).toBe('red')
  })

  it('合併症の有無は 8.0〜8.9 以外に影響しない', () => {
    for (const v of [5, 6.5, 7.5, 9.5]) {
      expect(uricAcidCategory(v, true)).toEqual(uricAcidCategory(v, false))
    }
  })
})

describe('latestUricAcid', () => {
  const c = (date: string, uricAcid: number): Checkup => ({ id: date, date, uricAcid })

  it('健診がなければ undefined', () => expect(latestUricAcid([])).toBeUndefined())

  it('1件なら変化量なし', () => {
    expect(latestUricAcid([c('2026-04-01', 7.2)])).toMatchObject({ latest: { uricAcid: 7.2 }, delta: undefined })
  })

  it('日付順に並べて最新と前回の差を出す（入力順に依存しない）', () => {
    const r = latestUricAcid([c('2025-04-01', 7.8), c('2026-04-01', 7.2), c('2025-10-01', 7.5)])
    expect(r?.latest.date).toBe('2026-04-01')
    expect(r?.previous?.date).toBe('2025-10-01')
    expect(r?.delta).toBe(-0.3) // 浮動小数の誤差を丸める
  })
})

describe('formatDelta', () => {
  it('上昇', () => expect(formatDelta(0.3)).toBe('↑ +0.3'))
  it('低下', () => expect(formatDelta(-0.5)).toBe('↓ −0.5'))
  it('変化なし', () => expect(formatDelta(0)).toBe('→ ±0.0'))
})
