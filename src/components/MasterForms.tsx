import { useState } from 'react'
import { newId } from '../db/db.ts'
import type { DrinkType, FoodItem } from '../types.ts'
import styles from './CheckupForm.module.css'
import { Sheet } from './Sheet.tsx'

interface NumDef {
  label: string
  unit: string
  min: number
  max: number
}

function useNumFields<K extends string>(defs: Record<K, NumDef>, initial: NoInfer<Partial<Record<K, number>>>) {
  const [vals, setVals] = useState<Record<K, string>>(
    () => Object.fromEntries(Object.keys(defs).map((k) => [k, initial[k as K]?.toString() ?? ''])) as Record<K, string>,
  )
  const errors: Partial<Record<K, string>> = {}
  const parsed = {} as Record<K, number>
  for (const k of Object.keys(defs) as K[]) {
    const d = defs[k]
    const v = Number(vals[k].trim())
    if (vals[k].trim() === '' || !Number.isFinite(v) || v < d.min || v > d.max) {
      errors[k] = `${d.min}〜${d.max} の数値を入力してください`
    } else parsed[k] = v
  }
  return { vals, setVals, errors, parsed }
}

function NumField({
  def,
  value,
  error,
  onChange,
}: {
  def: NumDef
  value: string
  error?: string
  onChange: (v: string) => void
}) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>{def.label}</span>
      <span className={`${styles.inputWrap} ${error ? styles.invalid : ''}`}>
        <input
          className={styles.input}
          type="text"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
        />
        <span className={styles.unit}>{def.unit}</span>
      </span>
      {error && <span className={styles.error}>{error}</span>}
    </label>
  )
}

function NameField({ value, error, onChange }: { value: string; error?: string; onChange: (v: string) => void }) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>名前</span>
      <span className={`${styles.inputWrap} ${error ? styles.invalid : ''}`}>
        <input className={styles.input} type="text" value={value} maxLength={30} onChange={(e) => onChange(e.target.value)} />
      </span>
      {error && <span className={styles.error}>{error}</span>}
    </label>
  )
}

interface FormProps<T> {
  initial?: T
  onSave: (v: T) => void
  onDelete?: () => void
  onClose: () => void
}

const DRINK_DEFS = {
  abv: { label: 'アルコール度数', unit: '%', min: 0, max: 100 },
  purineMgPer100ml: { label: 'プリン体', unit: 'mg/100ml', min: 0, max: 1000 },
  defaultServingMl: { label: '1杯の量', unit: 'ml', min: 1, max: 2000 },
} satisfies Record<string, NumDef>

export function DrinkTypeForm({ initial, onSave, onDelete, onClose }: FormProps<DrinkType>) {
  const [name, setName] = useState(initial?.name ?? '')
  const [submitted, setSubmitted] = useState(false)
  const f = useNumFields(DRINK_DEFS, initial ?? {})
  const nameErr = name.trim() ? undefined : '名前を入力してください'
  const valid = !nameErr && Object.keys(f.errors).length === 0

  return (
    <Sheet title={initial ? 'お酒を編集' : 'お酒を追加'} onClose={onClose}>
      <form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          setSubmitted(true)
          if (!valid) return
          onSave({
            id: initial?.id ?? newId(),
            name: name.trim(),
            ...f.parsed,
            sortOrder: initial?.sortOrder ?? -1,
          })
        }}
      >
        <NameField value={name} error={submitted ? nameErr : undefined} onChange={setName} />
        {(Object.keys(DRINK_DEFS) as (keyof typeof DRINK_DEFS)[]).map((k) => (
          <NumField
            key={k}
            def={DRINK_DEFS[k]}
            value={f.vals[k]}
            error={submitted ? f.errors[k] : undefined}
            onChange={(v) => f.setVals((s) => ({ ...s, [k]: v }))}
          />
        ))}
        <button type="submit" className={styles.submit}>
          保存する
        </button>
        {onDelete && (
          <button type="button" className={styles.delete} onClick={onDelete}>
            このお酒を削除
          </button>
        )}
      </form>
    </Sheet>
  )
}

const FOOD_DEFS = {
  purineMgPer100g: { label: 'プリン体', unit: 'mg/100g', min: 0, max: 5000 },
  defaultPortionG: { label: '1食の量', unit: 'g', min: 1, max: 2000 },
} satisfies Record<string, NumDef>

export function FoodItemForm({ initial, onSave, onDelete, onClose }: FormProps<FoodItem>) {
  const [name, setName] = useState(initial?.name ?? '')
  const [submitted, setSubmitted] = useState(false)
  const f = useNumFields(FOOD_DEFS, initial ?? {})
  const nameErr = name.trim() ? undefined : '名前を入力してください'
  const valid = !nameErr && Object.keys(f.errors).length === 0

  return (
    <Sheet title={initial ? '食品を編集' : '食品を追加'} onClose={onClose}>
      <form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          setSubmitted(true)
          if (!valid) return
          onSave({
            id: initial?.id ?? newId(),
            name: name.trim(),
            ...f.parsed,
            isUserDefined: initial?.isUserDefined ?? true,
            sortOrder: initial?.sortOrder ?? -1,
          })
        }}
      >
        <NameField value={name} error={submitted ? nameErr : undefined} onChange={setName} />
        {(Object.keys(FOOD_DEFS) as (keyof typeof FOOD_DEFS)[]).map((k) => (
          <NumField
            key={k}
            def={FOOD_DEFS[k]}
            value={f.vals[k]}
            error={submitted ? f.errors[k] : undefined}
            onChange={(v) => f.setVals((s) => ({ ...s, [k]: v }))}
          />
        ))}
        <button type="submit" className={styles.submit}>
          保存する
        </button>
        {onDelete && (
          <button type="button" className={styles.delete} onClick={onDelete}>
            この食品を削除
          </button>
        )}
      </form>
    </Sheet>
  )
}
