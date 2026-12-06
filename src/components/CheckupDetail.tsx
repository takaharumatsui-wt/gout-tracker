import { formatDateJaYear } from '../lib/date.ts'
import { bmi } from '../logic/bmi.ts'
import { uricAcidCategory } from '../logic/uricAcid.ts'
import type { Checkup } from '../types.ts'
import { Badge } from './Badge.tsx'
import styles from './CheckupDetail.module.css'

/** 健診1件の詳細（入力された項目だけ表示） */
export function CheckupDetail({ checkup: c, hasComplication }: { checkup: Checkup; hasComplication: boolean }) {
  const cat = uricAcidCategory(c.uricAcid, hasComplication)
  const b = bmi(c.heightCm, c.weightKg)
  const rows: [string, string | undefined][] = [
    ['身長', c.heightCm !== undefined ? `${c.heightCm} cm` : undefined],
    ['体重', c.weightKg !== undefined ? `${c.weightKg} kg` : undefined],
    ['BMI', b !== undefined ? b.toFixed(1) : undefined],
    ['eGFR', c.egfr !== undefined ? `${c.egfr} mL/min/1.73m²` : undefined],
    ['クレアチニン', c.creatinine !== undefined ? `${c.creatinine} mg/dL` : undefined],
    ['中性脂肪', c.triglyceride !== undefined ? `${c.triglyceride} mg/dL` : undefined],
    [
      '血圧',
      c.systolicBp !== undefined || c.diastolicBp !== undefined
        ? `${c.systolicBp ?? '—'} / ${c.diastolicBp ?? '—'} mmHg`
        : undefined,
    ],
    ['尿酸降下薬', c.onMedication ? '服用中' : undefined],
  ]
  const shown = rows.filter((r): r is [string, string] => r[1] !== undefined)

  return (
    <div className={styles.detail}>
      <div className={styles.head}>
        <span className={styles.date}>{formatDateJaYear(c.date)}</span>
        <span className={styles.value}>
          尿酸値 <strong>{c.uricAcid.toFixed(1)}</strong> mg/dL
        </span>
        <Badge color={cat.color}>{cat.label}</Badge>
      </div>
      {shown.length > 0 && (
        <dl className={styles.list}>
          {shown.map(([k, v]) => (
            <div key={k} className={styles.item}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {c.memo && <p className={styles.memo}>{c.memo}</p>}
    </div>
  )
}
