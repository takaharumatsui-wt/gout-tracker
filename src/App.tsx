import { useState } from 'react'
import styles from './App.module.css'
import { Disclaimer } from './components/Disclaimer.tsx'
import { TabBar } from './components/TabBar.tsx'
import { TABS, type TabId } from './tabs.ts'

// 各画面は M2 以降で実装する。M1 では枠組み（タブ・注記・PWA）のみ。
const PLANNED: Record<TabId, string> = {
  today: 'お酒・食事のワンタップ記録（M2 で実装予定）',
  dashboard: '7日／30日の負荷スコア（M3 で実装予定）',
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
        <section className={styles.placeholder}>
          <span className={styles.placeholderIcon} aria-hidden>
            {current.icon}
          </span>
          <p>{PLANNED[tab]}</p>
        </section>
        <Disclaimer />
      </main>

      <TabBar active={tab} onChange={setTab} />
    </div>
  )
}
