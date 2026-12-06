import type { ReactNode } from 'react'
import type { BadgeColor } from '../logic/uricAcid.ts'
import styles from './Badge.module.css'

export function Badge({ color, children }: { color: BadgeColor; children: ReactNode }) {
  return <span className={`${styles.badge} ${styles[color]}`}>{children}</span>
}
