import { describe, expect, it } from 'vitest'
import { bmi } from './bmi.ts'

describe('bmi', () => {
  it('170cm・65kg → 22.5', () => expect(bmi(170, 65)).toBe(22.5))
  it('175cm・80kg → 26.1', () => expect(bmi(175, 80)).toBe(26.1))
  it('身長か体重がなければ undefined', () => {
    expect(bmi(undefined, 65)).toBeUndefined()
    expect(bmi(170, undefined)).toBeUndefined()
    expect(bmi(0, 65)).toBeUndefined()
  })
})
