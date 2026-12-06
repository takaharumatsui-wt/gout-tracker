import { useMemo, useState } from 'react'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CheckupDetail } from '../components/CheckupDetail.tsx'
import {
  useCheckups,
  useDrinkTypes,
  useEarliestDate,
  useFoodItems,
  useLogsBetween,
  useSettings,
} from '../db/hooks.ts'
import { addMonths, formatDateJaYear, startOfMonth, todayKey } from '../lib/date.ts'
import { useElementWidth } from '../lib/useElementWidth.ts'
import {
  bucketX,
  checkupsInWindow,
  trendBuckets,
  trendWindow,
  type Granularity,
  type TrendRange,
} from '../logic/trend.ts'
import type { Checkup } from '../types.ts'
import styles from './TrendScreen.module.css'

const RANGES: { id: TrendRange; label: string }[] = [
  { id: '3m', label: '3カ月' },
  { id: '1y', label: '1年' },
  { id: 'all', label: '全期間' },
]

type Series = 'alcohol' | 'purine'
const SERIES: Record<Series, { label: string; unit: string }> = {
  alcohol: { label: 'アルコール', unit: 'g/日' },
  purine: { label: 'プリン体', unit: 'mg/日' },
}

const BAR_COLOR = '#8fb8f6' // 背景の棒は淡い青
const LINE_COLOR = '#1c2128' // 前面の折れ線は濃色
const URIC_REF = 7.0
const Y_LEFT_W = 40
const Y_RIGHT_W = 36

interface BarRow {
  x: number // バケットの中央（bucketX の座標）
  value: number
  start: string
  end: string
}
interface UricRow {
  x: number
  uric: number
  checkup: Checkup
}

export function TrendScreen() {
  const [range, setRange] = useState<TrendRange>('3m')
  const [series, setSeries] = useState<Series>('alcohol')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [chartRef, chartWidth] = useElementWidth<HTMLDivElement>()

  const today = todayKey()
  const earliest = useEarliestDate()
  const w = trendWindow(range, today, earliest ?? undefined)

  const settings = useSettings()
  const drinkTypes = useDrinkTypes()
  const foodItems = useFoodItems()
  const logs = useLogsBetween(w.start, w.end)
  const checkups = useCheckups()

  const buckets = useMemo(
    () =>
      logs && drinkTypes && foodItems
        ? trendBuckets({ window: w, drinks: logs.drinks, foods: logs.foods, drinkTypes, foodItems, settings })
        : null,
    // w は range・today・earliest から決まる
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [logs, drinkTypes, foodItems, settings, w.start, w.end, w.granularity],
  )
  // 横軸の原点は最初のバケット（週・月）の初日。バケット k は [k, k+1] を占める
  const axisStart = buckets?.[0]?.periodStart ?? w.start

  const bars = useMemo<BarRow[] | null>(
    () =>
      buckets?.map((b, i) => ({
        x: i + 0.5,
        value: series === 'alcohol' ? b.alcoholGAvg : b.purineMgAvg,
        start: b.start,
        end: b.end,
      })) ?? null,
    [buckets, series],
  )

  const uric = useMemo<UricRow[]>(
    () =>
      checkupsInWindow(checkups ?? [], w).map((c) => ({
        // その日の中央に置く
        x: (bucketX(w.granularity, axisStart, c.date) + bucketX(w.granularity, axisStart, nextDay(c.date))) / 2,
        uric: c.uricAcid,
        checkup: c,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [checkups, w.start, w.end, w.granularity, axisStart],
  )

  const selected = checkups?.find((c) => c.id === selectedId)

  if (!bars || !checkups) return <p className={styles.loading}>読み込み中…</p>

  const domain: [number, number] = [0, Math.max(1, bars.length)]
  const uricMax = Math.max(10, ...uric.map((u) => Math.ceil(u.uric + 0.5)))
  const uricMin = Math.min(4, ...uric.map((u) => Math.floor(u.uric - 0.5)))
  const ticks = monthTicks(w.granularity, axisStart, w.end, range === '3m' ? 1 : range === '1y' ? 3 : undefined)
  const unit = SERIES[series].unit
  // 1バケット分の幅から棒の太さを決める（隣と 2px 以上あける）
  const plotWidth = Math.max(0, chartWidth - Y_LEFT_W - Y_RIGHT_W)
  const bucketPx = plotWidth / domain[1]
  const barSize = Math.max(2, Math.min(28, Math.floor(bucketPx * 0.7), Math.floor(bucketPx - 2)))

  return (
    <div className={styles.screen}>
      <div className={styles.toggle} role="tablist" aria-label="表示期間">
        {RANGES.map((r) => (
          <button
            key={r.id}
            type="button"
            role="tab"
            aria-selected={r.id === range}
            className={r.id === range ? `${styles.toggleBtn} ${styles.toggleOn}` : styles.toggleBtn}
            onClick={() => setRange(r.id)}
          >
            {r.label}
          </button>
        ))}
      </div>

      <section className={styles.card}>
        <div className={styles.chartHead}>
          <div className={styles.seriesSwitch} role="radiogroup" aria-label="棒グラフの項目">
            {(Object.keys(SERIES) as Series[]).map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={s === series}
                className={s === series ? `${styles.chip} ${styles.chipOn}` : styles.chip}
                onClick={() => setSeries(s)}
              >
                {SERIES[s].label}
              </button>
            ))}
          </div>
          <span className={styles.granularity}>{w.granularity === 'week' ? '週ごとの平均' : '月ごとの平均'}</span>
        </div>

        <ul className={styles.legend}>
          <li>
            <span className={styles.legendBar} style={{ background: BAR_COLOR }} />
            {SERIES[series].label}（{unit}・左軸）
          </li>
          <li>
            <span className={styles.legendLine} style={{ background: LINE_COLOR }} />
            尿酸値（mg/dL・右軸）
          </li>
          <li>
            <span className={styles.legendRef} />
            基準 {URIC_REF.toFixed(1)}
          </li>
        </ul>

        <div className={styles.chart} ref={chartRef}>
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={bars} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="#eaeef2" />
              <XAxis
                dataKey="x"
                type="number"
                domain={domain}
                ticks={ticks.map((t) => t.x)}
                interval={0}
                tickFormatter={(x: number) => ticks.find((t) => t.x === x)?.label ?? ''}
                tick={{ fontSize: 11, fill: '#656d76' }}
                tickLine={false}
                axisLine={{ stroke: '#d8dee4' }}
              />
              <YAxis
                yAxisId="load"
                width={Y_LEFT_W}
                tick={{ fontSize: 11, fill: '#656d76' }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <YAxis
                yAxisId="uric"
                orientation="right"
                width={Y_RIGHT_W}
                domain={[uricMin, uricMax]}
                tick={{ fontSize: 11, fill: '#656d76' }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Bar
                yAxisId="load"
                dataKey="value"
                fill={BAR_COLOR}
                // Recharts は健診の点も含めた最小間隔で棒を細くするので、中心と高さだけ使って幅は自前で描く
                shape={(props: { x?: number; y?: number; width?: number; height?: number }) => (
                  <BarShape {...props} size={barSize} />
                )}
                isAnimationActive={false}
              />
              <ReferenceLine yAxisId="uric" y={URIC_REF} stroke="#cf222e" strokeDasharray="5 4" strokeWidth={1.5} />
              <Line
                yAxisId="uric"
                data={uric}
                dataKey="uric"
                type="linear"
                stroke={LINE_COLOR}
                strokeWidth={2}
                isAnimationActive={false}
                activeDot={false}
                dot={(props: { cx?: number; cy?: number; payload?: UricRow; index?: number }) => {
                  const { cx, cy, payload } = props
                  if (cx === undefined || cy === undefined || !payload) return <g key={props.index} />
                  const on = payload.checkup.id === selectedId
                  return (
                    <g
                      key={payload.checkup.id}
                      className={styles.dot}
                      onClick={() => setSelectedId(on ? null : payload.checkup.id)}
                    >
                      {/* 指でも押しやすい透明な大きい当たり判定 */}
                      <circle cx={cx} cy={cy} r={16} fill="transparent" />
                      <circle cx={cx} cy={cy} r={on ? 7 : 5} fill={on ? '#1f6feb' : LINE_COLOR} stroke="#fff" strokeWidth={2} />
                    </g>
                  )
                }}
              />
              <Tooltip
                content={(p) => <TrendTooltip active={p.active} payload={p.payload} series={series} />}
                cursor={{ fill: 'rgb(31 111 235 / 0.06)' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {uric.length === 0 && <p className={styles.note}>この期間の健診結果はありません。健診タブから追加できます。</p>}
        {uric.length > 0 && !selected && <p className={styles.note}>尿酸値の点をタップすると健診の詳細を表示します。</p>}
      </section>

      {selected && (
        <section className={styles.card}>
          <div className={styles.detailHead}>
            <h2 className={styles.heading}>健診の詳細</h2>
            <button type="button" className={styles.close} onClick={() => setSelectedId(null)} aria-label="閉じる">
              ✕
            </button>
          </div>
          <CheckupDetail checkup={selected} hasComplication={settings.hasComplication} />
        </section>
      )}
    </div>
  )
}

function TrendTooltip({
  active,
  payload,
  series,
}: {
  active?: boolean
  payload?: readonly { payload?: unknown }[]
  series: Series
}) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload as BarRow | UricRow
  if ('uric' in row) {
    return (
      <div className={styles.tooltip}>
        <div className={styles.tooltipTitle}>{formatDateJaYear(row.checkup.date)}の健診</div>
        <div>
          尿酸値 <strong>{row.uric.toFixed(1)}</strong> mg/dL
        </div>
      </div>
    )
  }
  const { label, unit } = SERIES[series]
  return (
    <div className={styles.tooltip}>
      <div className={styles.tooltipTitle}>
        {shortDate(row.start)}〜{shortDate(row.end)}
      </div>
      <div>
        {label} 平均 <strong>{series === 'alcohol' ? row.value.toFixed(1) : Math.round(row.value)}</strong> {unit}
      </div>
    </div>
  )
}

const shortDate = (key: string) => `${Number(key.slice(5, 7))}/${Number(key.slice(8, 10))}`

/** 上端だけ 4px 角丸の棒 */
function BarShape({ x = 0, y = 0, width = 0, height = 0, size }: { x?: number; y?: number; width?: number; height?: number; size: number }) {
  if (!(height > 0)) return null
  const cx = x + width / 2
  const left = cx - size / 2
  const r = Math.min(4, size / 2, height)
  const bottom = y + height
  return (
    <path
      fill={BAR_COLOR}
      d={`M${left},${bottom} V${y + r} Q${left},${y} ${left + r},${y} H${left + size - r} Q${left + size},${y} ${left + size},${y + r} V${bottom} Z`}
    />
  )
}

const nextDay = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  const t = new Date(y, m - 1, d + 1)
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}

/** 毎月1日（every カ月おき）の目盛り。every 省略時は期間の長さから決める */
function monthTicks(granularity: Granularity, axisStart: string, end: string, every?: number) {
  const first = axisStart.endsWith('-01') ? axisStart : addMonths(startOfMonth(axisStart), 1)
  const months: string[] = []
  for (let k = first; k <= end; k = addMonths(k, 1)) months.push(k)
  const step = every ?? Math.max(1, Math.ceil(months.length / 5))
  return months
    .filter((k) => step === 1 || (Number(k.slice(0, 4)) * 12 + Number(k.slice(5, 7)) - 1) % step === 0)
    .map((k) => {
      const y = k.slice(2, 4)
      const m = Number(k.slice(5, 7))
      // 1月と、1年以上の表示では年も出す
      const label = m === 1 || step > 1 ? `${y}/${m}` : `${m}月`
      return { x: bucketX(granularity, axisStart, k), label }
    })
}
