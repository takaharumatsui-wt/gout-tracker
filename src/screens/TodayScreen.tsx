import { useMemo, useState } from 'react'
import { AmountSheet } from '../components/AmountSheet.tsx'
import { DateSwitcher } from '../components/DateSwitcher.tsx'
import { RingMeter } from '../components/RingMeter.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { SwipeRow } from '../components/SwipeRow.tsx'
import {
  addDrinkLog,
  addFoodLog,
  deleteDrinkLog,
  deleteFoodLog,
  updateDrinkVolume,
  updateFoodGrams,
} from '../db/actions.ts'
import { useDayLogs, useDrinkTypes, useFoodItems, useFoodUsageCounts, useSettings } from '../db/hooks.ts'
import { todayKey } from '../lib/date.ts'
import { fmt1, fmtInt } from '../lib/format.ts'
import { useLongPress } from '../lib/useLongPress.ts'
import { pureAlcoholG } from '../logic/alcohol.ts'
import { dailyTotals, drinkPurineMg, foodPurineMg } from '../logic/daily.ts'
import type { DrinkLog, DrinkType, FoodItem, FoodLog } from '../types.ts'
import styles from './TodayScreen.module.css'

const TOP_FOODS = 8

type Editing =
  | { kind: 'newDrink'; type: DrinkType }
  | { kind: 'newFood'; item: FoodItem }
  | { kind: 'editDrink'; log: DrinkLog; type: DrinkType }
  | { kind: 'editFood'; log: FoodLog; item: FoodItem }

type Entry =
  | { kind: 'drink'; log: DrinkLog; type: DrinkType }
  | { kind: 'food'; log: FoodLog; item: FoodItem }

const describeDrink = (t: DrinkType) => (ml: number) =>
  `純アルコール ${fmt1(round1(pureAlcoholG(ml, t.abv)))}g・プリン体 ${fmtInt(drinkPurineMg(ml, t.purineMgPer100ml))}mg`
const describeFood = (f: FoodItem) => (g: number) => `プリン体 ${fmtInt(foodPurineMg(g, f.purineMgPer100g))}mg`
const round1 = (n: number) => Math.round(n * 10) / 10

export function TodayScreen() {
  const [date, setDate] = useState(todayKey)
  const [editing, setEditing] = useState<Editing | null>(null)
  const [pickingFood, setPickingFood] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const settings = useSettings()
  const drinkTypes = useDrinkTypes()
  const foodItems = useFoodItems()
  const usage = useFoodUsageCounts()
  const day = useDayLogs(date)

  const totals = useMemo(
    () =>
      drinkTypes && foodItems && day
        ? dailyTotals(day.drinks, day.foods, drinkTypes, foodItems, settings)
        : null,
    [day, drinkTypes, foodItems, settings],
  )

  const topFoods = useMemo(() => {
    if (!foodItems) return []
    return [...foodItems]
      .sort((a, b) => (usage?.get(b.id) ?? 0) - (usage?.get(a.id) ?? 0) || a.sortOrder - b.sortOrder)
      .slice(0, TOP_FOODS)
  }, [foodItems, usage])

  const entries = useMemo<Entry[]>(() => {
    if (!day || !drinkTypes || !foodItems) return []
    const dt = new Map(drinkTypes.map((d) => [d.id, d]))
    const fi = new Map(foodItems.map((f) => [f.id, f]))
    const list: Entry[] = []
    for (const log of day.drinks) {
      const type = dt.get(log.drinkTypeId)
      if (type) list.push({ kind: 'drink', log, type })
    }
    for (const log of day.foods) {
      const item = fi.get(log.foodId)
      if (item) list.push({ kind: 'food', log, item })
    }
    return list.sort((a, b) => b.log.createdAt - a.log.createdAt)
  }, [day, drinkTypes, foodItems])

  const flash = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 1500)
  }

  const quickDrink = async (t: DrinkType) => {
    await addDrinkLog(date, t.id, t.defaultServingMl)
    flash(`${t.name} ${t.defaultServingMl}ml を記録しました`)
  }
  const quickFood = async (f: FoodItem) => {
    await addFoodLog(date, f.id, f.defaultPortionG)
    flash(`${f.name} ${f.defaultPortionG}g を記録しました`)
  }

  if (!totals || !drinkTypes || !foodItems) return <p className={styles.loading}>読み込み中…</p>

  return (
    <div className={styles.screen}>
      <DateSwitcher date={date} onChange={setDate} />

      <section className={styles.meters} aria-label="この日の負荷">
        <RingMeter
          label="アルコール"
          pct={totals.alcoholPct}
          detail={`${fmt1(round1(totals.alcoholG))}g / ${settings.alcoholLimitG}g`}
        />
        <RingMeter
          label="プリン体"
          pct={totals.purinePct}
          detail={`${fmtInt(totals.purineMg)}mg / ${settings.purineLimitMg}mg`}
        />
      </section>

      <section className={styles.card}>
        <h2 className={styles.heading}>
          お酒 <small className={styles.hint}>タップで1杯追加・長押しで量を指定</small>
        </h2>
        <div className={styles.grid}>
          {drinkTypes.map((t) => (
            <QuickButton
              key={t.id}
              name={t.name}
              sub={`${t.defaultServingMl}ml`}
              onTap={() => void quickDrink(t)}
              onLongPress={() => setEditing({ kind: 'newDrink', type: t })}
            />
          ))}
        </div>
      </section>

      <section className={styles.card}>
        <h2 className={styles.heading}>
          高プリン体食 <small className={styles.hint}>よく使う順</small>
        </h2>
        <div className={styles.grid}>
          {topFoods.map((f) => (
            <QuickButton
              key={f.id}
              name={f.name}
              sub={`${f.defaultPortionG}g`}
              onTap={() => void quickFood(f)}
              onLongPress={() => setEditing({ kind: 'newFood', item: f })}
            />
          ))}
        </div>
        <button type="button" className={styles.more} onClick={() => setPickingFood(true)}>
          ほかの食品から選ぶ
        </button>
      </section>

      <section className={styles.card}>
        <h2 className={styles.heading}>
          この日の記録 <small className={styles.hint}>タップで修正・左スワイプで削除</small>
        </h2>
        {entries.length === 0 ? (
          <p className={styles.empty}>まだ記録がありません</p>
        ) : (
          <ul className={styles.list}>
            {entries.map((e) => (
              <li key={e.log.id}>
                <SwipeRow
                  onTap={() =>
                    setEditing(
                      e.kind === 'drink'
                        ? { kind: 'editDrink', log: e.log, type: e.type }
                        : { kind: 'editFood', log: e.log, item: e.item },
                    )
                  }
                  onDelete={() => void (e.kind === 'drink' ? deleteDrinkLog(e.log.id) : deleteFoodLog(e.log.id))}
                >
                  <EntryRow entry={e} />
                </SwipeRow>
              </li>
            ))}
          </ul>
        )}
      </section>

      {pickingFood && (
        <Sheet title="食品を選ぶ" onClose={() => setPickingFood(false)}>
          <ul className={styles.pickList}>
            {foodItems.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  className={styles.pickItem}
                  onClick={() => {
                    setPickingFood(false)
                    setEditing({ kind: 'newFood', item: f })
                  }}
                >
                  <span>{f.name}</span>
                  <span className={styles.pickSub}>{f.purineMgPer100g}mg/100g</span>
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      )}

      {editing && <EditingSheet editing={editing} date={date} onDone={() => setEditing(null)} onSaved={flash} />}

      {toast && (
        <div className={styles.toast} role="status">
          {toast}
        </div>
      )}
    </div>
  )
}

function QuickButton(props: { name: string; sub: string; onTap: () => void; onLongPress: () => void }) {
  const handlers = useLongPress(props.onTap, props.onLongPress)
  return (
    <button type="button" className={styles.quick} {...handlers}>
      <span className={styles.quickName}>{props.name}</span>
      <span className={styles.quickSub}>{props.sub}</span>
    </button>
  )
}

function EntryRow({ entry: e }: { entry: Entry }) {
  const time = new Date(e.log.createdAt).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })
  if (e.kind === 'drink') {
    const g = pureAlcoholG(e.log.volumeMl, e.type.abv)
    const p = drinkPurineMg(e.log.volumeMl, e.type.purineMgPer100ml)
    return (
      <div className={styles.entry}>
        <span className={styles.entryIcon} aria-hidden>
          🍺
        </span>
        <span className={styles.entryMain}>
          <span className={styles.entryName}>{e.type.name}</span>
          <span className={styles.entrySub}>
            {time}・{e.log.volumeMl}ml
          </span>
        </span>
        <span className={styles.entryValue}>
          {fmt1(round1(g))}g
          <small>{fmtInt(p)}mg</small>
        </span>
      </div>
    )
  }
  const p = foodPurineMg(e.log.grams, e.item.purineMgPer100g)
  return (
    <div className={styles.entry}>
      <span className={styles.entryIcon} aria-hidden>
        🍽️
      </span>
      <span className={styles.entryMain}>
        <span className={styles.entryName}>{e.item.name}</span>
        <span className={styles.entrySub}>
          {time}・{e.log.grams}g
        </span>
      </span>
      <span className={styles.entryValue}>{fmtInt(p)}mg</span>
    </div>
  )
}

function EditingSheet({
  editing,
  date,
  onDone,
  onSaved,
}: {
  editing: Editing
  date: string
  onDone: () => void
  onSaved: (msg: string) => void
}) {
  switch (editing.kind) {
    case 'newDrink': {
      const t = editing.type
      return (
        <AmountSheet
          title={`${t.name}を記録`}
          unit="ml"
          initial={t.defaultServingMl}
          presets={drinkPresets(t.defaultServingMl)}
          describe={describeDrink(t)}
          submitLabel="記録する"
          onClose={onDone}
          onSubmit={async (ml) => {
            await addDrinkLog(date, t.id, ml)
            onDone()
            onSaved(`${t.name} ${ml}ml を記録しました`)
          }}
        />
      )
    }
    case 'newFood': {
      const f = editing.item
      return (
        <AmountSheet
          title={`${f.name}を記録`}
          unit="g"
          initial={f.defaultPortionG}
          presets={foodPresets(f.defaultPortionG)}
          describe={describeFood(f)}
          submitLabel="記録する"
          onClose={onDone}
          onSubmit={async (g) => {
            await addFoodLog(date, f.id, g)
            onDone()
            onSaved(`${f.name} ${g}g を記録しました`)
          }}
        />
      )
    }
    case 'editDrink': {
      const t = editing.type
      return (
        <AmountSheet
          title={`${t.name}の量を修正`}
          unit="ml"
          initial={editing.log.volumeMl}
          presets={drinkPresets(t.defaultServingMl)}
          describe={describeDrink(t)}
          submitLabel="保存する"
          onClose={onDone}
          onSubmit={async (ml) => {
            await updateDrinkVolume(editing.log.id, ml)
            onDone()
          }}
        />
      )
    }
    case 'editFood': {
      const f = editing.item
      return (
        <AmountSheet
          title={`${f.name}の量を修正`}
          unit="g"
          initial={editing.log.grams}
          presets={foodPresets(f.defaultPortionG)}
          describe={describeFood(f)}
          submitLabel="保存する"
          onClose={onDone}
          onSubmit={async (g) => {
            await updateFoodGrams(editing.log.id, g)
            onDone()
          }}
        />
      )
    }
  }
}

/** 1杯の量を基準にした候補（半分〜3杯分） */
function drinkPresets(serving: number): number[] {
  return uniq([0.5, 1, 1.5, 2, 3].map((k) => Math.round(serving * k)))
}

function foodPresets(portion: number): number[] {
  return uniq([0.5, 1, 1.5, 2].map((k) => Math.round(portion * k)))
}

const uniq = (xs: number[]) => [...new Set(xs)].filter((x) => x > 0)
