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
