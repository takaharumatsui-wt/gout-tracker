import { addDays, formatDateJa, todayKey } from '../lib/date.ts'
import styles from './DateSwitcher.module.css'

interface Props {
  date: string
  onChange: (date: string) => void
}

export function DateSwitcher({ date, onChange }: Props) {
  const today = todayKey()
  const isToday = date === today
  return (
    <div className={styles.switcher}>
      <button type="button" className={styles.arrow} onClick={() => onChange(addDays(date, -1))} aria-label="前の日">
        ‹
      </button>
      <label className={styles.center}>
        <span className={styles.date}>{formatDateJa(date)}</span>
        {isToday ? (
          <span className={styles.badge}>今日</span>
        ) : (
          <button type="button" className={styles.back} onClick={() => onChange(today)}>
            今日に戻る
          </button>
        )}
        <input
          type="date"
          className={styles.picker}
          value={date}
          max={today}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          aria-label="日付を選ぶ"
        />
      </label>
      <button
        type="button"
        className={styles.arrow}
        onClick={() => onChange(addDays(date, 1))}
        disabled={isToday}
        aria-label="次の日"
      >
        ›
      </button>
    </div>
  )
}
