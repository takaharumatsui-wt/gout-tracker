/** 純アルコール量(g) = 量(ml) × 度数(%)/100 × 比重0.8 */
export function pureAlcoholG(volumeMl: number, abv: number): number {
  return volumeMl * (abv / 100) * 0.8
}
