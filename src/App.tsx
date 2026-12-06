import { lazy, Suspense, useState } from 'react'
import styles from './App.module.css'
import { Disclaimer } from './components/Disclaimer.tsx'
import { TabBar } from './components/TabBar.tsx'
import { CheckupScreen } from './screens/CheckupScreen.tsx'
import { DashboardScreen } from './screens/DashboardScreen.tsx'
import { SettingsScreen } from './screens/SettingsScreen.tsx'
import { TodayScreen } from './screens/TodayScreen.tsx'
import { TABS, type TabId } from './tabs.ts'

// グラフライブラリが大きいので推移画面は必要になったときに読み込む（オフライン用に事前キャッシュはされる）
const TrendScreen = lazy(() => import('./screens/TrendScreen.tsx').then((m) => ({ default: m.TrendScreen })))

function Screen({ tab }: { tab: TabId }) {
  switch (tab) {
    case 'today':
      return <TodayScreen />
    case 'dashboard':
      return <DashboardScreen />
    case 'trend':
      return (
        <Suspense fallback={<p className={styles.loading}>読み込み中…</p>}>
          <TrendScreen />
        </Suspense>
      )
    case 'checkup':
      return <CheckupScreen />
    case 'settings':
      return <SettingsScreen />
  }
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
        <Screen tab={tab} />
        <Disclaimer />
      </main>

      <TabBar active={tab} onChange={setTab} />
    </div>
  )
}
