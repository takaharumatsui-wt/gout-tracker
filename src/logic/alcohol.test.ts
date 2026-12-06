import { describe, expect, it } from 'vitest'
import { pureAlcoholG } from './alcohol.ts'

describe('pureAlcoholG', () => {
  it('ビール350ml(5%)は14g', () => {
    expect(pureAlcoholG(350, 5)).toBeCloseTo(14)
  })
  it('日本酒1合180ml(15%)は21.6g', () => {
    expect(pureAlcoholG(180, 15)).toBeCloseTo(21.6)
  })
  it('0mlなら0g', () => {
    expect(pureAlcoholG(0, 40)).toBe(0)
  })
})
