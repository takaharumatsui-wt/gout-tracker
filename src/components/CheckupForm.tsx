import { useState } from 'react'
import { newId } from '../db/db.ts'
import { todayKey } from '../lib/date.ts'
import { bmi } from '../logic/bmi.ts'
import type { Checkup } from '../types.ts'
import { Sheet } from './Sheet.tsx'
import styles from './CheckupForm.module.css'

type NumKey = 'uricAcid' | 'heightCm' | 'weightKg' | 'egfr' | 'creatinine' | 'triglyceride' | 'systolicBp' | 'diastolicBp'

interface FieldDef {
  key: NumKey
  label: string
  unit: string
  min: number
  max: number
}

const FIELDS: FieldDef[] = [
  { key: 'uricAcid', label: '尿酸値', unit: 'mg/dL', min: 0.5, max: 20 },
  { key: 'heightCm', label: '身長', unit: 'cm', min: 50, max: 250 },
  { key: 'weightKg', label: '体重', unit: 'kg', min: 20, max: 300 },
  { key: 'egfr', label: 'eGFR', unit: 'mL/min/1.73m²', min: 1, max: 200 },
  { key: 'creatinine', label: 'クレアチニン', unit: 'mg/dL', min: 0.1, max: 20 },
  { key: 'triglyceride', label: '中性脂肪', unit: 'mg/dL', min: 1, max: 5000 },
  { key: 'systolicBp', label: '血圧（上）', unit: 'mmHg', min: 50, max: 300 },
  { key: 'diastolicBp', label: '血圧（下）', unit: 'mmHg', min: 30, max: 200 },
]
const FIELD = Object.fromEntries(FIELDS.map((f) => [f.key, f])) as Record<NumKey, FieldDef>

interface Props {
  /** 編集する健診。なければ新規 */
  initial?: Checkup
  /** 新規のとき身長の初期値に使う（前回の健診の身長） */
  lastHeightCm?: number
  onSave: (c: Checkup) => void
  onDelete?: () => void
  onClose: () => void
}

/** 文字列 → 数値。空なら undefined、不正なら NaN */
function parseNum(s: string): number | undefined {
  const t = s.trim().replace(/[０-９．]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
  if (t === '') return undefined
  return Number(t)
}

export function CheckupForm({ initial, lastHeightCm, onSave, onDelete, onClose }: Props) {
  const [date, setDate] = useState(initial?.date ?? todayKey())
  const [nums, setNums] = useState<Record<NumKey, string>>(() => {
    const init = Object.fromEntries(FIELDS.map((f) => [f.key, initial?.[f.key]?.toString() ?? ''])) as Record<
      NumKey,
      string
    >
    if (!initial && lastHeightCm) init.heightCm = String(lastHeightCm)
    return init
  })
  const [onMedication, setOnMedication] = useState(initial?.onMedication ?? false)
  const [memo, setMemo] = useState(initial?.memo ?? '')
  const [submitted, setSubmitted] = useState(false)

  const errors: Partial<Record<NumKey | 'date', string>> = {}
  if (!date) errors.date = '日付を入力してください'
  for (const f of FIELDS) {
    const v = parseNum(nums[f.key])
    if (v === undefined) {
      if (f.key === 'uricAcid') errors.uricAcid = '尿酸値は必須です'
    } else if (!Number.isFinite(v) || v < f.min || v > f.max) {
      errors[f.key] = `${f.min}〜${f.max} の数値を入力してください`
    }
  }
  const valid = Object.keys(errors).length === 0
  const liveBmi = bmi(parseNum(nums.heightCm), parseNum(nums.weightKg))

  const submit = () => {
    setSubmitted(true)
    if (!valid) return
    const c: Checkup = { id: initial?.id ?? newId(), date, uricAcid: parseNum(nums.uricAcid)! }
    for (const f of FIELDS) {
      const v = parseNum(nums[f.key])
      if (f.key !== 'uricAcid' && v !== undefined) c[f.key] = v
    }
    if (onMedication) c.onMedication = true
    if (memo.trim()) c.memo = memo.trim()
    onSave(c)
  }

  const numField = (key: NumKey, required = false) => {
    const f = FIELD[key]
    const err = submitted ? errors[key] : undefined
    return (
      <label className={styles.field}>
        <span className={styles.label}>
          {f.label}
          {required && <span className={styles.required}>必須</span>}
        </span>
        <span className={`${styles.inputWrap} ${err ? styles.invalid : ''}`}>
          <input
            className={styles.input}
            type="text"
            inputMode="decimal"
            value={nums[key]}
            onChange={(e) => setNums((n) => ({ ...n, [key]: e.target.value }))}
            aria-invalid={!!err}
          />
          <span className={styles.unit}>{f.unit}</span>
        </span>
        {err && <span className={styles.error}>{err}</span>}
      </label>
    )
  }

  return (
    <Sheet title={initial ? '健診を編集' : '健診を追加'} onClose={onClose}>
      <form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <label className={styles.field}>
          <span className={styles.label}>
            受診日<span className={styles.required}>必須</span>
          </span>
          <span className={styles.inputWrap}>
            <input
              className={styles.input}
              type="date"
              value={date}
              max={todayKey()}
              onChange={(e) => setDate(e.target.value)}
            />
          </span>
          {submitted && errors.date && <span className={styles.error}>{errors.date}</span>}
        </label>

        {numField('uricAcid', true)}

        <p className={styles.section}>以下は任意</p>
        <div className={styles.grid2}>
          {numField('heightCm')}
          {numField('weightKg')}
        </div>
        {liveBmi !== undefined && <p className={styles.bmi}>BMI {liveBmi.toFixed(1)}</p>}
        <div className={styles.grid2}>
          {numField('systolicBp')}
          {numField('diastolicBp')}
        </div>
        <div className={styles.grid2}>
          {numField('egfr')}
          {numField('creatinine')}
        </div>
        {numField('triglyceride')}

        <label className={styles.check}>
          <input type="checkbox" checked={onMedication} onChange={(e) => setOnMedication(e.target.checked)} />
          尿酸降下薬を服用中
        </label>

        <label className={styles.field}>
          <span className={styles.label}>メモ</span>
          <textarea className={styles.textarea} rows={2} value={memo} onChange={(e) => setMemo(e.target.value)} />
        </label>

        <button type="submit" className={styles.submit}>
          保存する
        </button>
        {onDelete && (
          <button
            type="button"
            className={styles.delete}
            onClick={() => {
              if (window.confirm('この健診結果を削除しますか？')) onDelete()
            }}
          >
            この健診を削除
          </button>
        )}
      </form>
    </Sheet>
  )
}
