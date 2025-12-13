# LINE 一斉配信システム

美容・整体系サロン（拘縮ケア専門）の、既存顧客向け「公式 LINE 一斉配信用」の Web アプリケーション。

**このシステムは全体配信専用である。個別フォロー・施術日起点配信はスコープ外。**

## 機能

- メッセージテンプレート管理（目的別：セルフケア・知識・回数券価値）
- 一斉配信キャンペーン作成（即時配信・スケジュール配信）
- 配信キャンペーン一覧・履歴管理
- スケジュール配信の自動送信（send-due API）

## 技術スタック

- Next.js 14
- TypeScript
- React

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. 環境変数の設定

プロジェクトルートに `.env.local` ファイルを作成し、LINE Messaging API のトークンを設定してください。

詳細は [環境変数設定ガイド](./docs/setup/02-環境変数設定.md) を参照してください。

### 3. 開発サーバー起動

```bash
npm run dev
```

サーバーは `http://localhost:3001` で起動します。

### 4. LINE Messaging API の設定

LINE Developers Console でチャネルを作成し、Webhook URL を設定してください。

詳細は [LINE API 設定ガイド](./docs/setup/01-LINE-API設定.md) を参照してください。

## 使用方法

### 1. テンプレート管理

1. `http://localhost:3001/templates` にアクセス
2. テンプレート一覧が表示されます
3. 「新規テンプレート作成」ボタンで新規作成
4. カテゴリ（selfcare / education / ticket）を選択
5. 一覧からテンプレートを選択して「編集」ボタンで編集

**注意:** テンプレートの key は「day◯」という命名は禁止です（全体配信専用のため）。

### 2. 配信キャンペーン作成

1. `http://localhost:3001/broadcasts` にアクセス
2. 「新規キャンペーン作成」ボタンをクリック
3. テンプレートを選択（カテゴリが表示されます）
4. プレビューで内容を確認
5. 「今すぐ配信」または「時間を指定して配信」を選択
6. 送信ボタンをクリック

### 3. スケジュール配信の実行

スケジュール配信は、`POST /api/broadcasts/send-due` を呼び出すことで実行されます。

```bash
curl -X POST http://localhost:3001/api/broadcasts/send-due
```

実運用では cron 等から定期的に呼び出すことを想定しています。

## API エンドポイント

### テンプレート管理

- `GET /api/templates` - テンプレート一覧取得
- `POST /api/templates` - テンプレート新規作成
- `PUT /api/templates/:id` - テンプレート更新

### 配信キャンペーン

- `GET /api/broadcasts` - 配信キャンペーン一覧取得
- `POST /api/broadcasts` - 配信キャンペーン新規作成（即時 or スケジュール）
- `POST /api/broadcasts/send-due` - スケジュール済みキャンペーンの送信

## データモデル

### MessageTemplate（メッセージテンプレート）

- `id`: string（UUID）
- `key`: string（ユニークキー、例: "selfcare_daily_01"、**day◯ は禁止**）
- `name`: string（管理用のテンプレート名、例: "セルフケア配信｜首"）
- `category`: "selfcare" | "education" | "ticket"（必須：配信目的のカテゴリ）
- `title`: string（メッセージのタイトル）
- `body`: string（本文。全体配信前提のため、個別情報は使わない）
- `note`: string | null（管理者向けメモ）
- `createdAt`: Date
- `updatedAt`: Date

### BroadcastCampaign（一斉配信キャンペーン）

- `id`: string
- `templateId`: string
- `name`: string（管理用の配信名、例: "セルフケア配信｜首 - 2025-01-10"）
- `scheduledAt`: Date | null（未来日時ならスケジュール、null なら即時配信）
- `sentAt`: Date | null
- `status`: "scheduled" | "sent" | "canceled" | "failed"
- `payloadSnapshot`: { title: string; body: string }（送信時点のテンプレ内容のスナップショット）

## バリデーション

- テンプレート作成時：

  - `key` は必須、かつユニーク
  - `key` は「day◯」という命名は禁止（全体配信専用のため）
  - `category` は必須（"selfcare" | "education" | "ticket"）
  - `name` は必須
  - `body` は必須、かつ空文字禁止

- 配信キャンペーン作成時：
  - `templateId` または `templateKey` は必須、かつ存在するテンプレートである必要がある
  - `scheduledAt` が指定されている場合、未来日時である必要がある

## テスト

```bash
npm test
```

以下のテストが実装されています：

- テンプレート作成（正常系・key 重複エラー）
- 配信キャンペーン作成（即時配信・スケジュール配信）
- send-due（スケジュール済みキャンペーンの送信）

## 注意事項

- **このシステムは全体配信専用である。個別フォロー・施術日起点配信はスコープ外。**
- 現在は In-memory データストアを使用しています。サーバー再起動でデータは消えます。
- メッセージ送信は LINE Messaging API の broadcast API を使用します（環境変数が設定されている場合）。
- 管理用画面／API は、将来的に認証が必要です（今回は認証実装は省略）。

## ドキュメント

- [LINE API 設定ガイド](./docs/setup/01-LINE-API設定.md) - LINE Developers Console での設定手順
- [環境変数設定ガイド](./docs/setup/02-環境変数設定.md) - 環境変数の設定方法
- [ブロードキャスト配信の使い方](./docs/usage/01-ブロードキャスト配信.md) - 配信機能の使い方
- [トラブルシューティング](./docs/troubleshooting.md) - よくある問題と解決方法

## 関連ファイル

- テンプレート管理画面: `pages/templates.tsx`
- 配信キャンペーン一覧: `pages/broadcasts.tsx`
- 配信キャンペーン作成: `pages/broadcasts/create.tsx`
- データストア: `lib/store.ts`
- 一斉配信アダプタ: `lib/broadcastSender.ts`
