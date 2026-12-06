import { LOAD_LEVEL_LABEL, loadLevel } from '../logic/daily.ts'
import styles from './RingMeter.module.css'

interface Props {
  label: string
  pct: number
  detail: string // 例: 14.0g / 20g
  size?: 'md' | 'lg'
}

const R = 52
const C = 2 * Math.PI * R

export function RingMeter({ label, pct, detail, size = 'md' }: Props) {
  const level = loadLevel(pct)
  const shown = Math.min(pct, 100) / 100
  return (
    <figure className={`${styles.meter} ${styles[level]} ${size === 'lg' ? styles.lg : ''}`}>
      <svg viewBox="0 0 120 120" className={styles.svg} role="img" aria-label={`${label} ${Math.round(pct)}%`}>
        <circle cx="60" cy="60" r={R} className={styles.track} />
        <circle
          cx="60"
          cy="60"
          r={R}
          className={styles.bar}
          strokeDasharray={C}
          strokeDashoffset={C * (1 - shown)}
          transform="rotate(-90 60 60)"
        />
        <text x="60" y="58" className={styles.pct}>
          {Math.round(pct)}
          <tspan className={styles.unit}>%</tspan>
        </text>
        <text x="60" y="80" className={styles.level}>
          {LOAD_LEVEL_LABEL[level]}
        </text>
      </svg>
      <figcaption className={styles.caption}>
        <span className={styles.label}>{label}</span>
        <span className={styles.detail}>{detail}</span>
      </figcaption>
    </figure>
  )
}
