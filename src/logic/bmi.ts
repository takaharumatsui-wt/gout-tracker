/** SPEC.md §5.5 BMI = 体重kg / (身長m)^2（小数1桁）。どちらかが無い・不正なら undefined */
export function bmi(heightCm?: number, weightKg?: number): number | undefined {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return undefined
  const m = heightCm / 100
  return Math.round((weightKg / (m * m)) * 10) / 10
}
