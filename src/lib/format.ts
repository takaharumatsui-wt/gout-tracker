/** 小数1桁（整数ならそのまま） */
export function fmt1(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

export function fmtInt(n: number): string {
  return String(Math.round(n))
}
