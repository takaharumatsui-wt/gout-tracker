import { useState } from 'react'
import styles from './App.module.css'
import { Disclaimer } from './components/Disclaimer.tsx'
import { TabBar } from './components/TabBar.tsx'
import { DashboardScreen } from './screens/DashboardScreen.tsx'
import { TodayScreen } from './screens/TodayScreen.tsx'
import { TABS, type TabId } from './tabs.ts'

// 未実装の画面（M4 以降で実装する）
const PLANNED: Record<Exclude<TabId, 'today' | 'dashboard'>, string> = {
  trend: '尿酸値と生活負荷の推移グラフ（M4 で実装予定）',
  checkup: '健診結果の一覧と入力（M4 で実装予定）',
  settings: '上限値・マスタ・データの書き出し／読み込み（M5 で実装予定）',
}

export default function App() {
  const [tab, setTab] = useState<TabId>('today')
  const current = TABS.find((t) => t.id === tab)!

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.title}>{current.label}</h1>
      </header>

      <main className={styles.main}>
        {tab === 'today' ? (
          <TodayScreen />
        ) : tab === 'dashboard' ? (
          <DashboardScreen />
        ) : (
          <section className={styles.placeholder}>
            <span className={styles.placeholderIcon} aria-hidden>
              {current.icon}
            </span>
            <p>{PLANNED[tab]}</p>
          </section>
        )}
        <Disclaimer />
      </main>

      <TabBar active={tab} onChange={setTab} />
    </div>
  )
}
