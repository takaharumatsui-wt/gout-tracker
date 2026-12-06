import type { DrinkType, FoodItem, Settings } from '../types.ts'

// SPEC.md §4.1
export const SEED_DRINK_TYPES: DrinkType[] = [
  { id: 'beer', name: 'ビール', abv: 5, purineMgPer100ml: 6.0, defaultServingMl: 350 },
  { id: 'happoshu', name: '発泡酒', abv: 5.5, purineMgPer100ml: 3.4, defaultServingMl: 350 },
  { id: 'craft-beer', name: 'クラフトビール', abv: 5.5, purineMgPer100ml: 10.0, defaultServingMl: 350 },
  { id: 'sake', name: '日本酒', abv: 15, purineMgPer100ml: 1.2, defaultServingMl: 180 },
  { id: 'wine', name: 'ワイン', abv: 12, purineMgPer100ml: 0.4, defaultServingMl: 120 },
  { id: 'shochu', name: '焼酎（25度）', abv: 25, purineMgPer100ml: 0.03, defaultServingMl: 60 },
  { id: 'whisky', name: 'ウイスキー', abv: 40, purineMgPer100ml: 0.1, defaultServingMl: 30 },
  { id: 'highball', name: 'ハイボール（ウイスキー）', abv: 7, purineMgPer100ml: 0.02, defaultServingMl: 350 },
  { id: 'chuhai', name: 'チューハイ・サワー', abv: 5, purineMgPer100ml: 0, defaultServingMl: 350 },
].map((d, i) => ({ ...d, sortOrder: i }))

// SPEC.md §4.2
export const SEED_FOOD_ITEMS: FoodItem[] = [
  { id: 'chicken-liver', name: '鶏レバー', purineMgPer100g: 312, defaultPortionG: 50 },
  { id: 'pork-liver', name: '豚レバー', purineMgPer100g: 284, defaultPortionG: 50 },
  { id: 'beef-liver', name: '牛レバー', purineMgPer100g: 220, defaultPortionG: 50 },
  { id: 'dried-sardine', name: 'いわし干物', purineMgPer100g: 306, defaultPortionG: 50 },
  { id: 'dried-aji', name: 'あじ干物', purineMgPer100g: 246, defaultPortionG: 60 },
  { id: 'taisho-ebi', name: '大正エビ', purineMgPer100g: 274, defaultPortionG: 50 },
  { id: 'katsuo', name: 'かつお', purineMgPer100g: 212, defaultPortionG: 80 },
  { id: 'sardine', name: 'いわし', purineMgPer100g: 210, defaultPortionG: 80 },
  { id: 'chirimen', name: 'ちりめんじゃこ', purineMgPer100g: 746, defaultPortionG: 10 },
  { id: 'maguro', name: 'まぐろ', purineMgPer100g: 158, defaultPortionG: 80 },
  { id: 'sanma', name: 'さんま', purineMgPer100g: 154, defaultPortionG: 80 },
  { id: 'oyster', name: 'かき（牡蠣）', purineMgPer100g: 184, defaultPortionG: 60 },
  { id: 'sasami', name: '鶏ささみ', purineMgPer100g: 154, defaultPortionG: 80 },
].map((f, i) => ({ ...f, isUserDefined: false, sortOrder: i }))

export const DEFAULT_SETTINGS: Settings = {
  alcoholLimitG: 20,
  purineLimitMg: 400,
  hasComplication: false,
}
