import { describe, expect, it } from 'vitest'
import { addDays, addMonths, daysBetween, startOfMonth, startOfWeek } from './date.ts'

describe('date', () => {
  it('addDays は月・年をまたぐ', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('addMonths は月末にそろえる', () => {
    expect(addMonths('2026-12-06', -3)).toBe('2026-09-06')
    expect(addMonths('2026-05-31', -3)).toBe('2026-02-28')
    expect(addMonths('2026-12-06', -12)).toBe('2025-12-06')
  })
  it('daysBetween', () => {
    expect(daysBetween('2026-12-01', '2026-12-07')).toBe(6)
    expect(daysBetween('2026-12-07', '2026-12-07')).toBe(0)
    expect(daysBetween('2025-12-06', '2026-12-06')).toBe(365)
  })
  it('startOfWeek は月曜日', () => {
    expect(startOfWeek('2026-12-06')).toBe('2026-11-30') // 日曜 → 前の月曜
    expect(startOfWeek('2026-12-07')).toBe('2026-12-07') // 月曜
    expect(startOfWeek('2026-12-12')).toBe('2026-12-07') // 土曜
  })
  it('startOfMonth', () => expect(startOfMonth('2026-12-06')).toBe('2026-12-01'))
})
