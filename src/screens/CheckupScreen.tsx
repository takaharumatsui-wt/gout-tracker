import { useMemo, useState } from 'react'
import { Badge } from '../components/Badge.tsx'
import { CheckupForm } from '../components/CheckupForm.tsx'
import { deleteCheckup, saveCheckup } from '../db/actions.ts'
import { useCheckups, useSettings } from '../db/hooks.ts'
import { formatDateJaYear } from '../lib/date.ts'
import { formatDelta, uricAcidCategory } from '../logic/uricAcid.ts'
import type { Checkup } from '../types.ts'
import styles from './CheckupScreen.module.css'

export function CheckupScreen() {
  const checkups = useCheckups()
  const { hasComplication } = useSettings()
  const [editing, setEditing] = useState<Checkup | 'new' | null>(null)

  // 新しい順
  const sorted = useMemo(() => [...(checkups ?? [])].sort((a, b) => b.date.localeCompare(a.date)), [checkups])
  const lastHeightCm = sorted.find((c) => c.heightCm)?.heightCm

  if (!checkups) return <p className={styles.loading}>読み込み中…</p>

  return (
    <div className={styles.screen}>
      {sorted.length === 0 ? (
        <section className={styles.empty}>
          <p>健診結果はまだありません。</p>
          <p className={styles.emptyHint}>下の「健診を追加」から尿酸値を入力してください。</p>
        </section>
      ) : (
        <ul className={styles.list}>
          {sorted.map((c, i) => {
            const cat = uricAcidCategory(c.uricAcid, hasComplication)
            const prev = sorted[i + 1]
            const delta = prev ? Math.round((c.uricAcid - prev.uricAcid) * 10) / 10 : undefined
            return (
              <li key={c.id}>
                <button type="button" className={styles.row} onClick={() => setEditing(c)}>
                  <span className={styles.rowMain}>
                    <span className={styles.date}>{formatDateJaYear(c.date)}</span>
                    <Badge color={cat.color}>{cat.label}</Badge>
                    {c.onMedication && <span className={styles.med}>服薬中</span>}
                  </span>
                  <span className={styles.rowValue}>
                    <span className={styles.value}>
                      {c.uricAcid.toFixed(1)}
                      <small> mg/dL</small>
                    </span>
                    {delta !== undefined && (
                      <span className={`${styles.delta} ${delta > 0 ? styles.up : delta < 0 ? styles.down : ''}`}>
                        {formatDelta(delta)}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <div className={styles.actionBar}>
        <button type="button" className={styles.add} onClick={() => setEditing('new')}>
          ＋ 健診を追加
        </button>
      </div>

      {editing && (
        <CheckupForm
          initial={editing === 'new' ? undefined : editing}
          lastHeightCm={lastHeightCm}
          onClose={() => setEditing(null)}
          onSave={async (c) => {
            await saveCheckup(c)
            setEditing(null)
          }}
          onDelete={
            editing === 'new'
              ? undefined
              : async () => {
                  await deleteCheckup(editing.id)
                  setEditing(null)
                }
          }
        />
      )}
    </div>
  )
}
