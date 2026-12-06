# gout-tracker

痛風発症リスク可視化 PWA（個人用）。仕様は [SPEC.md](./SPEC.md) を参照。

公開 URL: https://takaharumatsui-wt.github.io/gout-tracker/

## 開発

```sh
npm install
npm run dev      # 開発サーバー（http://localhost:5173/gout-tracker/）
npm test         # 単体テスト（Vitest）
npm run build    # 本番ビルド（dist/）
npm run preview  # ビルド結果の確認（Service Worker も動く）
```

## デプロイ

`main` に push すると GitHub Actions（`.github/workflows/deploy.yml`）がテスト・ビルドして GitHub Pages に公開する。

初回のみ: リポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にする。

## iPhone へのインストール

1. Safari で公開 URL を開く
2. 共有ボタン → 「ホーム画面に追加」
3. 一度起動すればオフラインでも開ける

アイコンを変えたときは `public/favicon.svg` を編集して `node scripts/gen-icons.mjs` で PNG を再生成する（Playwright が必要）。
