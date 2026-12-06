import { TABS, type TabId } from '../tabs.ts'
import styles from './TabBar.module.css'

interface Props {
  active: TabId
  onChange: (id: TabId) => void
}

export function TabBar({ active, onChange }: Props) {
  return (
    <nav className={styles.tabbar} aria-label="メインメニュー">
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          className={t.id === active ? `${styles.tab} ${styles.active}` : styles.tab}
          aria-current={t.id === active ? 'page' : undefined}
          onClick={() => onChange(t.id)}
        >
          <span className={styles.icon} aria-hidden>
            {t.icon}
          </span>
          <span className={styles.label}>{t.label}</span>
        </button>
      ))}
    </nav>
  )
}
