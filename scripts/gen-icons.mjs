// public/favicon.svg から PNG アイコンを生成する（アイコンを変えたときだけ手動で実行）
// 使い方: node scripts/gen-icons.mjs  （Playwright の Chromium が必要）
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')

const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8')
const targets = [
  ['pwa-192x192.png', 192, true],
  ['pwa-512x512.png', 512, true],
  ['apple-touch-icon.png', 180, false], // iOS は角丸を自動で付けるので四角で塗りつぶす
]

const browser = await chromium.launch()
const page = await browser.newPage()
for (const [name, size, rounded] of targets) {
  await page.setViewportSize({ width: size, height: size })
  const body = rounded ? svg : svg.replace('rx="96"', 'rx="0"')
  await page.setContent(
    `<html><body style="margin:0">${body.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`,
  )
  await page.screenshot({ path: new URL(`../public/${name}`, import.meta.url).pathname, omitBackground: true })
}
await browser.close()
