import type { Checkup } from '../types.ts'

export type UricAcidLevel = 'good' | 'slightlyHigh' | 'hyperuricemia' | 'considerTreatment' | 'treatment'
export type BadgeColor = 'green' | 'yellow' | 'orange' | 'red'

export interface UricAcidCategory {
  level: UricAcidLevel
  label: string
  color: BadgeColor
}

/**
 * SPEC.md §5.4 尿酸値の区分。健診値は小数1桁なので、小数1桁に丸めてから判定する。
 * 8.0〜8.9 は合併症ありなら赤、なしなら橙。
 */
export function uricAcidCategory(value: number, hasComplication: boolean): UricAcidCategory {
  const v = Math.round(value * 10) / 10
  if (v <= 6.0) return { level: 'good', label: '良好', color: 'green' }
  if (v <= 7.0) return { level: 'slightlyHigh', label: 'やや高め', color: 'yellow' }
  if (v < 8.0) return { level: 'hyperuricemia', label: '高尿酸血症（生活改善の対象）', color: 'orange' }
  if (v < 9.0)
    return {
      level: 'considerTreatment',
      label: '合併症ありなら治療を検討する域',
      color: hasComplication ? 'red' : 'orange',
    }
  return { level: 'treatment', label: '治療を検討する域・受診推奨', color: 'red' }
}

export interface LatestUricAcid {
  latest: Checkup
  previous?: Checkup
  /** 前回からの変化量 mg/dL（小数1桁）。前回がなければ undefined */
  delta?: number
}

/** 最新の健診と、その前の健診からの変化量 */
export function latestUricAcid(checkups: Checkup[]): LatestUricAcid | undefined {
  const sorted = [...checkups].sort((a, b) => b.date.localeCompare(a.date))
  const [latest, previous] = sorted
  if (!latest) return undefined
  return {
    latest,
    previous,
    delta: previous ? Math.round((latest.uricAcid - previous.uricAcid) * 10) / 10 : undefined,
  }
}

/** 変化量の表示（例: ↑ +0.3 / ↓ −0.5 / → ±0） */
export function formatDelta(delta: number): string {
  if (delta > 0) return `↑ +${delta.toFixed(1)}`
  if (delta < 0) return `↓ −${Math.abs(delta).toFixed(1)}`
  return '→ ±0.0'
}
