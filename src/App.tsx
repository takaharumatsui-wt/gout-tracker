import { lazy, Suspense, useState } from 'react'
import styles from './App.module.css'
import { Disclaimer } from './components/Disclaimer.tsx'
import { TabBar } from './components/TabBar.tsx'
import { CheckupScreen } from './screens/CheckupScreen.tsx'
import { DashboardScreen } from './screens/DashboardScreen.tsx'
import { TodayScreen } from './screens/TodayScreen.tsx'
import { TABS, type TabId } from './tabs.ts'

// グラフライブラリが大きいので推移画面は必要になったときに読み込む（オフライン用に事前キャッシュはされる）
const TrendScreen = lazy(() => import('./screens/TrendScreen.tsx').then((m) => ({ default: m.TrendScreen })))

// 未実装の画面（M5 で実装する）
const PLANNED: Record<Exclude<TabId, 'today' | 'dashboard' | 'trend' | 'checkup'>, string> = {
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
        ) : tab === 'trend' ? (
          <Suspense fallback={<p className={styles.loading}>読み込み中…</p>}>
            <TrendScreen />
          </Suspense>
        ) : tab === 'checkup' ? (
          <CheckupScreen />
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
