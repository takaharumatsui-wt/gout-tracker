import { useMemo, useState } from 'react'
import { Badge } from '../components/Badge.tsx'
import { RingMeter } from '../components/RingMeter.tsx'
import { useCheckups, useDrinkTypes, useFoodItems, useLogsBetween, useSettings } from '../db/hooks.ts'
import { formatDateJa, formatDateJaYear, todayKey } from '../lib/date.ts'
import { fmt1, fmtInt } from '../lib/format.ts'
import { loadLevel, LOAD_LEVEL_LABEL } from '../logic/daily.ts'
import { periodScore, periodStart } from '../logic/period.ts'
import { formatDelta, latestUricAcid, uricAcidCategory } from '../logic/uricAcid.ts'
import styles from './DashboardScreen.module.css'

const PERIODS = [7, 30] as const
type Period = (typeof PERIODS)[number]

export function DashboardScreen() {
  const [days, setDays] = useState<Period>(7)
  const end = todayKey()
  const start = periodStart(end, days)

  const settings = useSettings()
  const drinkTypes = useDrinkTypes()
  const foodItems = useFoodItems()
  const logs = useLogsBetween(start, end)
  const checkups = useCheckups()

  const score = useMemo(
    () =>
      logs && drinkTypes && foodItems
        ? periodScore({ endDate: end, days, drinks: logs.drinks, foods: logs.foods, drinkTypes, foodItems, settings })
        : null,
    [logs, drinkTypes, foodItems, settings, end, days],
  )
  const uric = useMemo(() => (checkups ? latestUricAcid(checkups) : undefined), [checkups])

  if (!score) return <p className={styles.loading}>読み込み中…</p>

  return (
    <div className={styles.screen}>
      <div className={styles.toggle} role="tablist" aria-label="集計期間">
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={p === days}
            className={p === days ? `${styles.toggleBtn} ${styles.toggleOn}` : styles.toggleBtn}
            onClick={() => setDays(p)}
          >
            直近{p}日
          </button>
        ))}
      </div>

      <section className={styles.card}>
        <RingMeter
          size="lg"
          label="総合負荷"
          pct={score.totalPct}
          detail={`${formatDateJa(score.startDate)} 〜 ${formatDateJa(score.endDate)} の平均`}
        />
        <div className={styles.breakdown}>
          <BreakdownRow
            label="アルコール"
            pct={score.alcoholPctAvg}
            detail={`平均 ${fmt1(Math.round(score.alcoholGAvg * 10) / 10)}g/日（上限 ${settings.alcoholLimitG}g）`}
          />
          <BreakdownRow
            label="プリン体"
            pct={score.purinePctAvg}
            detail={`平均 ${fmtInt(score.purineMgAvg)}mg/日（上限 ${settings.purineLimitMg}mg）`}
          />
        </div>
      </section>

      <section className={styles.stats}>
        <div className={styles.stat}>
          <span className={styles.statLabel}>休肝日</span>
          <span className={styles.statValue}>
            {score.alcoholFreeDays}
            <small> / {days}日</small>
          </span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statLabel}>上限を超えた日</span>
          <span className={`${styles.statValue} ${score.overLimitDays > 0 ? styles.statWarn : ''}`}>
            {score.overLimitDays}
            <small> / {days}日</small>
          </span>
        </div>
      </section>

      <section className={styles.card}>
        <h2 className={styles.heading}>最新の健診（尿酸値）</h2>
        {uric ? (
          <UricAcidSummary {...uric} hasComplication={settings.hasComplication} />
        ) : (
          <p className={styles.empty}>健診結果はまだありません</p>
        )}
      </section>
    </div>
  )
}

function BreakdownRow({ label, pct, detail }: { label: string; pct: number; detail: string }) {
  const level = loadLevel(pct)
  return (
    <div className={styles.row}>
      <div className={styles.rowHead}>
        <span className={styles.rowLabel}>{label}</span>
        <span className={`${styles.rowPct} ${styles[level]}`}>
          {Math.round(pct)}% <small>{LOAD_LEVEL_LABEL[level]}</small>
        </span>
      </div>
      <div className={styles.bar} aria-hidden>
        <div className={`${styles.barFill} ${styles[level]}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      <span className={styles.rowDetail}>{detail}</span>
    </div>
  )
}

function UricAcidSummary({
  latest,
  delta,
  hasComplication,
}: NonNullable<ReturnType<typeof latestUricAcid>> & { hasComplication: boolean }) {
  const cat = uricAcidCategory(latest.uricAcid, hasComplication)
  return (
    <div className={styles.uric}>
      <div className={styles.uricMain}>
        <span className={styles.uricValue}>
          {latest.uricAcid.toFixed(1)}
          <small> mg/dL</small>
        </span>
        {delta !== undefined && (
          <span className={`${styles.delta} ${delta > 0 ? styles.up : delta < 0 ? styles.down : ''}`}>
            {formatDelta(delta)} <small>前回比</small>
          </span>
        )}
      </div>
      <Badge color={cat.color}>{cat.label}</Badge>
      <span className={styles.uricDate}>{formatDateJaYear(latest.date)}の健診</span>
    </div>
  )
}
