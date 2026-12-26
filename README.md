<img width="860" height="838" alt="image" src="https://github.com/user-attachments/assets/fc2e2501-17e9-448c-8e84-6a5795abc6e0" />


# mlb-live-score

MLBのスコアをリアルタイムで表示するシンプルなウェブアプリケーションです。  
A simple web app that displays MLB live scores in real time.

---

## 技術スタック

- **言語:** TypeScript
- **フレームワーク/ライブラリ:** React
- **ビルドツール:** Vite
- **UI:** Tailwind CSS（ビルド時に生成）
- **API通信:** fetch（MLB公式APIへのリクエスト）
- **型管理:** TypeScript型定義ファイル（`lib/types.ts`）
- **状態管理:** React標準のuseState, useEffect, useRef, useCallback、カスタムフック
- **ディレクトリ構成:**
  - `components/` ... Reactコンポーネント群（例: ScoreBoard, StatusBadge, GameSelect, ErrorBanner）
  - `hooks/` ... カスタムフック（例: useTodayGamesJST, useLiveGame）
  - `lib/` ... ユーティリティ・型ファイル
  - `services/` ... API通信ロジック
- **テスト:** Vitest
- **実行環境:** Node.js（>=22.12）
- **デプロイ:** Vercel（main へのマージで本番に反映）

---

## 主な特徴 / Features

- リアルタイムでMLBの試合スコアを表示 / Shows live MLB scores in real time
- 複数試合の一覧表示 / Lists multiple games
- 選択中の試合を10秒ごとに自動更新 / Auto-updates the selected game every 10 seconds
- TypeScript で実装 / Built with TypeScript
- レスポンシブ UI / Responsive UI for mobile and desktop

---

## クイックスタート / Quick Start

### 日本語

1. 依存関係をインストール  
   ```
   npm install
   ```
2. アプリを起動  
   ```
   npm run dev
   ```

### English

1. Install dependencies  
   ```
   npm install
   ```
2. Run the app  
   ```
   npm run dev
   ```

---

## 要求環境 / Requirements

- Node.js >= 22.12
- npm

---

## ローカル開発 / Development

開発サーバーを起動してホットリロードで確認できます（package.json のスクリプトに依存）。

```
npm run dev
npm run typecheck
npm test
```

ブラウザで http://localhost:3000（またはコンソールに表示される URL）を開いて動作を確認してください。

---

## ディレクトリツリー

```
components/
  ├─ ScoreBoard.tsx
  ├─ StatusBadge.tsx
  ├─ GameSelect.tsx
  └─ ErrorBanner.tsx
hooks/
  ├─ useTodayGamesJST.ts
  └─ useLiveGame.ts
lib/
  ├─ utils.ts
  └─ types.ts
services/
  └─ api.ts
```


## ライセンス / License

MIT
