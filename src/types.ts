// SPEC.md §3 のデータモデル。
// createdAt / sortOrder は一覧の並び順のためにアプリ側で追加したフィールド。

/** 健診結果（数カ月〜1年ごと） */
export interface Checkup {
  id: string
  date: string // YYYY-MM-DD
  uricAcid: number // 尿酸値 mg/dL（必須）
  heightCm?: number
  weightKg?: number
  egfr?: number
  creatinine?: number
  triglyceride?: number
  systolicBp?: number
  diastolicBp?: number
  onMedication?: boolean
  memo?: string
}

/** 飲酒記録 */
export interface DrinkLog {
  id: string
  date: string // YYYY-MM-DD
  drinkTypeId: string
  volumeMl: number
  createdAt: number // 記録した時刻（epoch ms）
}

/** 高プリン体食の記録 */
export interface FoodLog {
  id: string
  date: string // YYYY-MM-DD
  foodId: string
  grams: number
  createdAt: number
}

export interface DrinkType {
  id: string
  name: string
  abv: number // %
  purineMgPer100ml: number
  defaultServingMl: number
  sortOrder: number
}

export interface FoodItem {
  id: string
  name: string
  purineMgPer100g: number
  defaultPortionG: number
  isUserDefined: boolean
  sortOrder: number
}

export interface Settings {
  alcoholLimitG: number // 既定 20（g/日）
  purineLimitMg: number // 既定 400（mg/日）
  hasComplication: boolean
}
