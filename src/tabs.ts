export type TabId = 'today' | 'dashboard' | 'trend' | 'checkup' | 'settings'

export const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'today', label: '今日', icon: '🏠' },
  { id: 'dashboard', label: 'ダッシュボード', icon: '📊' },
  { id: 'trend', label: '推移', icon: '📈' },
  { id: 'checkup', label: '健診', icon: '🩺' },
  { id: 'settings', label: '設定', icon: '⚙️' },
]
