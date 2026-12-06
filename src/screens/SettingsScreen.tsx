import { useEffect, useRef, useState } from 'react'
import { DISCLAIMER_TEXT } from '../components/Disclaimer.tsx'
import { DrinkTypeForm, FoodItemForm } from '../components/MasterForms.tsx'
import {
  deleteDrinkTypeIfUnused,
  deleteFoodItemIfUnused,
  saveDrinkType,
  saveFoodItem,
  saveSettings,
} from '../db/actions.ts'
import { exportAll, replaceAll, resetAll } from '../db/backup.ts'
import { useDrinkTypes, useFoodItems, useSettingsRow } from '../db/hooks.ts'
import { todayKey } from '../lib/date.ts'
import { saveJsonFile } from '../lib/download.ts'
import { BackupError, backupFileName, parseBackup } from '../logic/backup.ts'
import type { DrinkType, FoodItem, Settings } from '../types.ts'
import styles from './SettingsScreen.module.css'

const LAST_EXPORT_KEY = 'gout-tracker:lastExportAt'

type Editing =
  | { kind: 'drink'; item?: DrinkType }
  | { kind: 'food'; item?: FoodItem }

export function SettingsScreen() {
  const row = useSettingsRow()
  const drinkTypes = useDrinkTypes()
  const foodItems = useFoodItems()
  const [editing, setEditing] = useState<Editing | null>(null)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)
  const [lastExport, setLastExport] = useState(() => localStorage.getItem(LAST_EXPORT_KEY))
  const fileInput = useRef<HTMLInputElement>(null)

  // 成功メッセージは数秒で消す（エラーはタップするまで残す）
  useEffect(() => {
    if (message?.type !== 'ok') return
    const t = window.setTimeout(() => setMessage(null), 4000)
    return () => window.clearTimeout(t)
  }, [message])

  if (row === undefined || !drinkTypes || !foodItems) return <p className={styles.loading}>読み込み中…</p>

  const settings: Settings = row ?? { alcoholLimitG: 20, purineLimitMg: 400, hasComplication: false }
  const notify = (type: 'ok' | 'error', text: string) => setMessage({ type, text })

  const doExport = async () => {
    try {
      const file = await exportAll()
      const result = await saveJsonFile(backupFileName(todayKey()), JSON.stringify(file, null, 2))
      if (result === 'cancelled') return
      const now = new Date().toISOString()
      localStorage.setItem(LAST_EXPORT_KEY, now)
      setLastExport(now)
      notify(
        'ok',
        `書き出しました（健診 ${file.data.checkups.length}件・飲酒 ${file.data.drinkLogs.length}件・食事 ${file.data.foodLogs.length}件）`,
      )
    } catch (e) {
      notify('error', `書き出しに失敗しました：${e instanceof Error ? e.message : String(e)}`)
    }
  }

  const doImport = async (file: File) => {
    let data
    try {
      let json: unknown
      try {
        json = JSON.parse(await file.text())
      } catch {
        throw new BackupError('JSON ファイルとして読み込めませんでした')
      }
      data = parseBackup(json)
    } catch (e) {
      notify('error', e instanceof BackupError ? e.message : `読み込みに失敗しました：${String(e)}`)
      return
    }
    const ok = window.confirm(
      `「${file.name}」を読み込みます。\n健診 ${data.checkups.length}件・飲酒 ${data.drinkLogs.length}件・食事 ${data.foodLogs.length}件\n\n今の端末のデータはすべて置き換わります。よろしいですか？`,
    )
    if (!ok) return
    try {
      await replaceAll(data)
      notify('ok', '読み込みました。データを復元しました')
    } catch (e) {
      notify('error', `読み込みに失敗しました（データは変更していません）：${e instanceof Error ? e.message : String(e)}`)
    }
  }

  const doReset = async () => {
    if (!window.confirm('記録・健診・マスタの変更・設定をすべて削除して初期状態に戻します。\nこの操作は取り消せません。よろしいですか？'))
      return
    if (!window.confirm('本当に削除しますか？（先に「書き出す」でバックアップを取ることをおすすめします）')) return
    await resetAll()
    notify('ok', 'すべてのデータを削除しました')
  }

  return (
    <div className={styles.screen}>
      {message && (
        <p className={`${styles.message} ${styles[message.type]}`} role="status" onClick={() => setMessage(null)}>
          {message.text}
        </p>
      )}

      <section className={styles.card}>
        <h2 className={styles.heading}>1日の上限（目安）</h2>
        <LimitsForm key={`${settings.alcoholLimitG}-${settings.purineLimitMg}`} settings={settings} onSaved={() => notify('ok', '上限を保存しました')} />
      </section>

      <section className={styles.card}>
        <label className={styles.switchRow}>
          <span>
            <span className={styles.switchLabel}>合併症あり</span>
            <span className={styles.hint}>
              高血圧・腎障害などがある場合にオン。尿酸値 8.0〜8.9 の区分が赤になります。
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            className={styles.switch}
            checked={settings.hasComplication}
            onChange={(e) => void saveSettings({ hasComplication: e.target.checked })}
          />
        </label>
      </section>

      <section className={styles.card}>
        <h2 className={styles.heading}>お酒の種類</h2>
        <ul className={styles.master}>
          {drinkTypes.map((t) => (
            <li key={t.id}>
              <button type="button" className={styles.masterRow} onClick={() => setEditing({ kind: 'drink', item: t })}>
                <span className={styles.masterName}>{t.name}</span>
                <span className={styles.masterSub}>
                  {t.abv}%・{t.purineMgPer100ml}mg/100ml・{t.defaultServingMl}ml
                </span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className={styles.addBtn} onClick={() => setEditing({ kind: 'drink' })}>
          ＋ お酒を追加
        </button>
      </section>

      <section className={styles.card}>
        <h2 className={styles.heading}>高プリン体食</h2>
        <ul className={styles.master}>
          {foodItems.map((f) => (
            <li key={f.id}>
              <button type="button" className={styles.masterRow} onClick={() => setEditing({ kind: 'food', item: f })}>
                <span className={styles.masterName}>
                  {f.name}
                  {f.isUserDefined && <span className={styles.userTag}>追加</span>}
                </span>
                <span className={styles.masterSub}>
                  {f.purineMgPer100g}mg/100g・{f.defaultPortionG}g
                </span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className={styles.addBtn} onClick={() => setEditing({ kind: 'food' })}>
          ＋ 食品を追加
        </button>
      </section>

      <section className={styles.card}>
        <h2 className={styles.heading}>データのバックアップ</h2>
        <p className={styles.hint}>
          データはこの端末の中だけに保存されています。iPhone では長く使わないと消えることがあるので、ときどき書き出して「ファイル」などに保存してください。
        </p>
        <p className={styles.hint}>
          最終書き出し：{lastExport ? new Date(lastExport).toLocaleString('ja-JP') : 'まだありません'}
        </p>
        <div className={styles.buttons}>
          <button type="button" className={styles.primary} onClick={() => void doExport()}>
            書き出す（JSON）
          </button>
          <button type="button" className={styles.secondary} onClick={() => fileInput.current?.click()}>
            読み込む
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = '' // 同じファイルを続けて選べるように
              if (f) void doImport(f)
            }}
          />
        </div>
      </section>

      <section className={styles.card}>
        <h2 className={styles.heading}>全データの削除</h2>
        <p className={styles.hint}>記録・健診・マスタの変更・設定をすべて消して初期状態に戻します。</p>
        <button type="button" className={styles.danger} onClick={() => void doReset()}>
          すべてのデータを削除
        </button>
      </section>

      <section className={styles.card}>
        <h2 className={styles.heading}>このアプリについて</h2>
        <p className={styles.about}>{DISCLAIMER_TEXT}</p>
        <p className={styles.about}>
          発症の確率は予測しません。表示する負荷%は、設定した1日の上限（目安）に対する割合です。
        </p>
        <h3 className={styles.subheading}>参考にした情報</h3>
        <ul className={styles.refs}>
          <li>日本痛風・尿酸核酸学会（旧 日本痛風・核酸代謝学会）「高尿酸血症・痛風の治療ガイドライン」</li>
          <li>厚生労働省の教材資料（食品・お酒のプリン体含有量）</li>
          <li>厚生労働省「健康日本21」節度ある適度な飲酒（純アルコールで1日平均約20g程度）</li>
        </ul>
        <p className={styles.hint}>プリン体の値は概算です。銘柄や調理法で変わります。</p>
      </section>

      {editing?.kind === 'drink' && (
        <DrinkTypeForm
          initial={editing.item}
          onClose={() => setEditing(null)}
          onSave={async (t) => {
            await saveDrinkType(t)
            setEditing(null)
          }}
          onDelete={
            editing.item
              ? async () => {
                  const item = editing.item!
                  if (!window.confirm(`「${item.name}」を削除しますか？`)) return
                  const used = await deleteDrinkTypeIfUnused(item.id)
                  if (used > 0) window.alert(`${used}件の記録で使われているため削除できません。`)
                  else setEditing(null)
                }
              : undefined
          }
        />
      )}
      {editing?.kind === 'food' && (
        <FoodItemForm
          initial={editing.item}
          onClose={() => setEditing(null)}
          onSave={async (f) => {
            await saveFoodItem(f)
            setEditing(null)
          }}
          onDelete={
            editing.item
              ? async () => {
                  const item = editing.item!
                  if (!window.confirm(`「${item.name}」を削除しますか？`)) return
                  const used = await deleteFoodItemIfUnused(item.id)
                  if (used > 0) window.alert(`${used}件の記録で使われているため削除できません。`)
                  else setEditing(null)
                }
              : undefined
          }
        />
      )}
    </div>
  )
}

function LimitsForm({ settings, onSaved }: { settings: Settings; onSaved: () => void }) {
  const [alc, setAlc] = useState(String(settings.alcoholLimitG))
  const [pur, setPur] = useState(String(settings.purineLimitMg))
  const a = Number(alc)
  const p = Number(pur)
  const alcErr = alc.trim() === '' || !Number.isFinite(a) || a < 1 || a > 200 ? '1〜200 の数値' : undefined
  const purErr = pur.trim() === '' || !Number.isFinite(p) || p < 1 || p > 5000 ? '1〜5000 の数値' : undefined
  const changed = a !== settings.alcoholLimitG || p !== settings.purineLimitMg

  return (
    <form
      className={styles.limits}
      onSubmit={async (e) => {
        e.preventDefault()
        if (alcErr || purErr) return
        await saveSettings({ alcoholLimitG: a, purineLimitMg: p })
        onSaved()
      }}
    >
      <label className={styles.limitRow}>
        <span>純アルコール</span>
        <span className={`${styles.limitInput} ${alcErr ? styles.invalid : ''}`}>
          <input type="text" inputMode="decimal" value={alc} onChange={(e) => setAlc(e.target.value)} aria-invalid={!!alcErr} />
          g/日
        </span>
      </label>
      <label className={styles.limitRow}>
        <span>プリン体</span>
        <span className={`${styles.limitInput} ${purErr ? styles.invalid : ''}`}>
          <input type="text" inputMode="decimal" value={pur} onChange={(e) => setPur(e.target.value)} aria-invalid={!!purErr} />
          mg/日
        </span>
      </label>
      {(alcErr || purErr) && <p className={styles.errorText}>{alcErr ? `アルコールは${alcErr}` : `プリン体は${purErr}`}を入力してください</p>}
      <p className={styles.hint}>既定はアルコール 20g/日・プリン体 400mg/日です。</p>
      <button type="submit" className={styles.primary} disabled={!changed || !!alcErr || !!purErr}>
        上限を保存
      </button>
    </form>
  )
}
