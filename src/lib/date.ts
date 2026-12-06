const pad = (n: number) => String(n).padStart(2, '0')

/** 端末のローカル時刻で YYYY-MM-DD */
export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayKey(): string {
  return toDateKey(new Date())
}

function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: string, days: number): string {
  const d = parseKey(key)
  d.setDate(d.getDate() + days)
  return toDateKey(d)
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

/** 例: 12月6日（日） */
export function formatDateJa(key: string): string {
  const d = parseKey(key)
  return `${d.getMonth() + 1}月${d.getDate()}日（${WEEKDAYS[d.getDay()]}）`
}

/** 例: 2026年4月10日 */
export function formatDateJaYear(key: string): string {
  const d = parseKey(key)
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

/** ローカル時刻 0:00 の epoch ms（グラフの横軸用） */
export function keyToTime(key: string): number {
  return parseKey(key).getTime()
}

/** 月を加減する。移動先の月に同じ日がなければ月末にそろえる（例: 5/31 の3カ月前 → 2/28） */
export function addMonths(key: string, months: number): string {
  const d = parseKey(key)
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + months)
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(day, last))
  return toDateKey(d)
}

/** a から b までの日数（b − a）。同じ日なら 0 */
export function daysBetween(a: string, b: string): number {
  // 夏時間のある地域でもずれないよう UTC で数える
  const [y1, m1, d1] = a.split('-').map(Number)
  const [y2, m2, d2] = b.split('-').map(Number)
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000)
}

/** その週の月曜日 */
export function startOfWeek(key: string): string {
  const dow = parseKey(key).getDay() // 0=日
  return addDays(key, -((dow + 6) % 7))
}

/** その月の1日 */
export function startOfMonth(key: string): string {
  return `${key.slice(0, 7)}-01`
}
