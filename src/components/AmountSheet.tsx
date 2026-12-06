import { useState } from 'react'
import { Sheet } from './Sheet.tsx'
import styles from './AmountSheet.module.css'

interface Props {
  title: string
  unit: 'ml' | 'g'
  initial: number
  presets: number[]
  /** 入力中の量から内訳を表示する（例: 純アルコール 14.0g・プリン体 21mg） */
  describe: (amount: number) => string
  submitLabel: string
  onSubmit: (amount: number) => void
  onClose: () => void
}

/** 量を指定して記録・修正するシート */
export function AmountSheet({ title, unit, initial, presets, describe, submitLabel, onSubmit, onClose }: Props) {
  const [text, setText] = useState(String(initial))
  const amount = Number(text)
  const valid = text.trim() !== '' && Number.isFinite(amount) && amount > 0 && amount <= 10000
  const step = unit === 'ml' ? 10 : 5
  const bump = (d: number) => setText(String(Math.max(0, Math.round((valid ? amount : 0) + d))))

  return (
    <Sheet title={title} onClose={onClose}>
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) onSubmit(amount)
        }}
      >
        <div className={styles.inputRow}>
          <button type="button" className={styles.bump} onClick={() => bump(-step)} aria-label={`${step}${unit}減らす`}>
            −
          </button>
          <label className={styles.field}>
            <input
              className={styles.input}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label={`量（${unit}）`}
            />
            <span className={styles.unit}>{unit}</span>
          </label>
          <button type="button" className={styles.bump} onClick={() => bump(step)} aria-label={`${step}${unit}増やす`}>
            ＋
          </button>
        </div>

        <div className={styles.presets}>
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              className={p === amount ? `${styles.preset} ${styles.presetOn}` : styles.preset}
              onClick={() => setText(String(p))}
            >
              {p}
              {unit}
            </button>
          ))}
        </div>

        <p className={styles.describe}>{valid ? describe(amount) : '量を入力してください'}</p>

        <button type="submit" className={styles.submit} disabled={!valid}>
          {submitLabel}
        </button>
      </form>
    </Sheet>
  )
}
