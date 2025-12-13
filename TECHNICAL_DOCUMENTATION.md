# 技術ドキュメント

## ① 使用技術

### 言語
- **TypeScript** 5.0.0
  - 型安全性を確保
  - ES2020ターゲット

### フレームワーク
- **Next.js** 14.0.0
  - React ベースのフルスタックフレームワーク
  - API Routes（サーバーサイドAPI）
  - サーバーサイドレンダリング（SSR）
  - 開発サーバー: ポート3001

- **React** 18.2.0
  - UI構築
  - フック（useState, useEffect等）
  - クライアントサイドレンダリング

### データベース
- **In-memory データストア**（現在）
  - サーバー再起動でデータが消える
  - 将来的にデータベース（PostgreSQL/MySQL等）への移行を想定
  - 実装: `lib/store.ts`

### その他ツール

#### 開発ツール
- **Jest** 29.5.0 - テストフレームワーク
- **ts-jest** 29.1.0 - TypeScript用Jest設定
- **@testing-library/react** 14.0.0 - Reactコンポーネントテスト
- **@testing-library/jest-dom** 6.1.0 - DOM要素のマッチャー

#### 外部API・SDK
- **@line/bot-sdk** 9.9.0 - LINE Messaging API SDK
  - ブロードキャスト送信
  - メッセージ送信
  - Webhook処理

#### スタイリング
- **React Inline Styles** - 外部CSSライブラリ不使用
- レスポンシブ対応（カスタムhooks: `useWindowWidth`）

#### 開発環境
- **Node.js** - ランタイム環境
- **npm** - パッケージマネージャー

---

## ② 実装した機能

### フロントエンド画面

#### 1. トップページ (`/`)
- システムの概要説明
- テンプレート管理へのナビゲーション
- 配信キャンペーン管理へのナビゲーション
- カード全体クリックUI（hover効果付き）

#### 2. メッセージテンプレート管理 (`/templates`)
- **テンプレート一覧表示**
  - Key, Category, Name, Title, Updated At を表示
  - カテゴリ別チップ表示
  - 編集ボタン
- **テンプレート新規作成**
  - Key（ユニーク、day◯禁止）
  - Category（selfcare / education / ticket）
  - Name（管理用名）
  - Title（メッセージタイトル）
  - Body（メッセージ本文、必須）
  - Note（管理者向けメモ、オプション）
- **テンプレート編集**
  - Key以外の全項目を編集可能
  - バリデーション（body空文字禁止等）

#### 3. 配信キャンペーン一覧 (`/broadcasts`)
- 配信キャンペーンの一覧表示
- 配信名、テンプレート名、カテゴリ、状態、配信日時、作成日時を表示
- 状態バッジ表示（送信済み/スケジュール済み/失敗/キャンセル）
- 新規キャンペーン作成ボタン
- 空状態の表示

#### 4. 配信キャンペーン作成 (`/broadcasts/create`)
- **テンプレート選択**
  - ドロップダウンでテンプレート選択
  - カテゴリ表示
- **プレビュー**
  - 選択したテンプレートのタイトル・本文をプレビュー
- **配信設定**
  - 配信名（任意）
  - 配信タイミング（今すぐ / 時間指定）
- **実行**
  - 即時配信ボタン
  - スケジュール配信ボタン

### バックエンドAPI

#### テンプレート管理API

##### `GET /api/templates`
- テンプレート一覧を取得
- レスポンス: `MessageTemplate[]`

##### `POST /api/templates`
- テンプレートを新規作成
- リクエストボディ: `{ key, name, category, title, body, note }`
- バリデーション:
  - key必須、ユニーク
  - keyが「day◯」形式でないこと
  - category必須（"selfcare" | "education" | "ticket"）
  - name必須
  - body必須、空文字禁止
- レスポンス: `MessageTemplate`

##### `PUT /api/templates/:id`
- テンプレートを更新
- リクエストボディ: `{ name?, category?, title?, body?, note? }`
- バリデーション:
  - bodyが空文字でないこと
  - keyが「day◯」形式でないこと（key更新時）
- レスポンス: `MessageTemplate`

#### 配信キャンペーンAPI

##### `GET /api/broadcasts`
- 配信キャンペーン一覧を取得
- 作成日時の降順でソート
- レスポンス: `BroadcastCampaign[]`

##### `POST /api/broadcasts`
- 配信キャンペーンを新規作成
- リクエストボディ: `{ templateId?, templateKey?, name?, scheduledAt? }`
- バリデーション:
  - templateId または templateKey 必須
  - scheduledAt が指定されている場合、未来日時であること
- 即時配信の場合:
  - 作成後すぐに `broadcastSender.sendToAllFriends()` を実行
  - 成功時: status = "sent", sentAt を記録
  - 失敗時: status = "failed"
- スケジュール配信の場合:
  - status = "scheduled" で保存
- レスポンス: `BroadcastCampaign`

##### `POST /api/broadcasts/send-due`
- スケジュール済みキャンペーンのうち、送信時刻を過ぎたものを送信
- 送信対象: `status = "scheduled"` かつ `scheduledAt <= 現在時刻`
- 各キャンペーンを順次送信
- レスポンス: `{ sentCount, sentCampaignIds, errors }`

### データモデル

#### MessageTemplate（メッセージテンプレート）
```typescript
{
  id: string;                    // UUID
  key: string;                   // ユニークキー（例: "selfcare_daily_01"）
  name: string;                  // 管理用名（例: "セルフケア配信｜首"）
  category: "selfcare" | "education" | "ticket";  // 必須
  title: string;                 // メッセージタイトル
  body: string;                  // メッセージ本文（必須）
  note: string | null;          // 管理者向けメモ
  createdAt: Date;
  updatedAt: Date;
}
```

#### BroadcastCampaign（一斉配信キャンペーン）
```typescript
{
  id: string;
  templateId: string;            // テンプレートID
  templateKey: string;            // テンプレートキー（スナップショット）
  templateName: string;           // テンプレート名（スナップショット）
  category: TemplateCategory;    // カテゴリ（スナップショット）
  name: string;                  // 管理用配信名
  scheduledAt: Date | null;      // スケジュール日時（null=即時）
  sentAt: Date | null;           // 送信日時
  status: "scheduled" | "sent" | "canceled" | "failed";
  payloadSnapshot: {             // 送信時点のテンプレ内容
    title: string;
    body: string;
  };
  createdAt: Date;               // キャンペーン作成日時
}
```

#### BroadcastLog（配信ログ）
```typescript
{
  id: string;
  campaignId: string;
  sentAt: Date;
  channel: "line-broadcast" | "mock";
  rawResponse: string | null;    // LINE APIレスポンス
}
```

### コア機能

#### 1. 一斉配信アダプタ (`lib/broadcastSender.ts`)
- **LineBroadcastSender**
  - LINE Messaging API の `broadcast` メソッドを使用
  - 環境変数 `LINE_CHANNEL_ACCESS_TOKEN` が設定されている場合に有効
  - エラーハンドリング（401, 403, 400等）
  - 文字数制限チェック（500文字）
- **ConsoleBroadcastSender**
  - フォールバック用モック実装
  - 環境変数が未設定の場合に使用

#### 2. データストア (`lib/store.ts`)
- In-memory データストア
- テンプレート管理（CRUD）
- キャンペーン管理（CRUD）
- 配信ログ管理
- テストデータ初期化機能

#### 3. レスポンシブ対応 (`lib/useWindowWidth.ts`)
- ウィンドウ幅の監視
- ブレークポイント判定（mobile < 768, tablet 768-1023, desktop >= 1024）

#### 4. スタイルトークン (`lib/styleTokens.ts`)
- 統一されたデザインシステム
- 色、余白、角丸、影、タイポグラフィの定義
- ブレークポイント別のスタイル生成

### テスト機能

#### 実装済みテスト (`__tests__/`)
- **templates.test.ts**
  - テンプレート作成（正常系・key重複エラー・day◯禁止）
  - テンプレート更新（正常系・body空文字禁止・day◯禁止）
- **broadcasts.test.ts**
  - 配信キャンペーン作成（即時配信・スケジュール配信）
  - send-due（スケジュール済みキャンペーンの送信）

---

## ③ 今回生じたエラーの内容と対処法

### エラー1: Jest `command not found`

**エラー内容:**
```bash
jest: command not found
```

**原因:**
- Jestがインストールされていない、または`node_modules`が不完全

**対処法:**
```bash
npm install
```
- 依存関係を再インストールして解決

---

### エラー2: Jest `testEnvironment jest-environment-jsdom cannot be found`

**エラー内容:**
```
Cannot find module 'jest-environment-jsdom' from 'jest.config.js'
```

**原因:**
- `jest.config.js`で`testEnvironment: 'jsdom'`を指定していたが、パッケージが未インストール
- 実際にはAPI/ロジックテストが主で、DOM操作は不要

**対処法:**
- `jest.config.js`を修正して`testEnvironment: 'node'`に変更
- API Routesとロジックテストに適した設定に変更

---

### エラー3: データストアがテスト間でリセットされない

**エラー内容:**
- テストが失敗する（データが前のテストから残っている）
- `dataStore`がシングルトンで、テスト間でクリアされない

**対処法:**
- `DataStore`クラスに`clear()`メソッドを追加
- 各テストスイートの`beforeEach`で`dataStore.clear()`を呼び出し
- `initializeTestData()`を修正して、既存データがある場合は追加しないように変更

---

### エラー4: ngrok `Permission denied @ apply2files`

**エラー内容:**
```bash
Permission denied @ apply2files - /usr/local/lib/docker/cli-plugins
```

**原因:**
- `brew cleanup`実行時の権限エラー
- ngrokの機能には影響なし

**対処法:**
- エラーは無視可能（ngrokは正常にインストール済み）
- `ngrok version`で動作確認

---

### エラー5: `webhook.ts`の型エラー

**エラー内容:**
- `crypto`モジュールが見つからない
- `lineClient`が`null`の可能性がある

**対処法:**
- `const crypto = require("crypto");`を追加
- `lineClient`を条件付きで初期化し、使用前にnullチェックを追加
- （注: このファイルは後で削除されました）

---

### エラー6: `/webhook-events`が別のアプリのページを表示

**エラー内容:**
- `http://localhost:3000/webhook-events`にアクセスすると「Slack Bulk Sending Tool」のログインページが表示される

**原因:**
- 別のアプリケーションがポート3000で動作している

**対処法:**
- `package.json`の`dev`スクリプトを`next dev -p 3001`に変更
- アプリを`http://localhost:3001`で起動
- すべてのドキュメントと設定をポート3001に統一

---

### エラー7: メッセージが送信されない（エラーなし）

**エラー内容:**
- メッセージ送信時にエラーが表示されないが、実際には送信されていない

**原因:**
- 環境変数`LINE_CHANNEL_ACCESS_TOKEN`が設定されていない
- モックモードで動作している

**対処法:**
- `.env.local`に`LINE_CHANNEL_ACCESS_TOKEN`を設定
- サーバーを再起動
- サーバーログで「LineBroadcastSender initialized with LINE API client.」と表示されることを確認

---

### エラー8: `Template not found` エラー（404）

**エラー内容:**
```
Template not found: template-1765581251120-1
```

**原因:**
- フロントエンドが`templateId`（タイムスタンプベース）を送信
- サーバー再起動でテンプレートIDが再生成され、不一致が発生
- In-memoryデータストアが再初期化されるたびにIDが変わる

**対処法:**
- テンプレート識別を`templateId`から`templateKey`（固定値）に変更
- `CreateBroadcastRequest`に`templateKey`を追加
- APIで`dataStore.getTemplateByKey(templateKey)`を使用
- フロントエンドで`selectedTemplate.key`を送信

---

### エラー9: `Failed to send broadcast` エラー（401 Authentication failed）

**エラー内容:**
```
LINE broadcast API error: 401 {"message":"Authentication failed. Confirm that the access token in the authorization header is valid."}
```

**原因:**
- チャネルアクセストークンが無効
- トークンの有効期限切れ
- トークンが正しく設定されていない

**対処法:**
1. LINE Developers Consoleでトークンを再発行
2. `.env.local`を更新
3. サーバーを再起動
4. エラーハンドリングを改善して、401エラーの詳細メッセージを表示
5. `lib/broadcastSender.ts`でエラーメッセージを詳細化

---

### エラー10: `templates.test.ts`が失敗（dayXキー検証）

**エラー内容:**
- テストが`day1`をキーとして使用していたが、新しいガードルールで禁止

**対処法:**
- テストデータを`selfcare_daily_01`等の目的ベースのキーに変更
- `dayX`キーを拒否するテストケースを追加

---

### エラー11: `broadcasts.test.ts`が失敗（フィールド不足）

**エラー内容:**
- `BroadcastCampaign`に`templateKey`, `templateName`, `category`, `createdAt`が追加されたが、テストデータに含まれていない

**対処法:**
- テストデータの`BroadcastCampaign`オブジェクトに新しいフィールドを追加
- すべてのテストケースで新しいフィールドを検証

---

### エラー12: `templates.tsx`のフォーム更新エラー

**エラー内容:**
- `formData.body`の更新時に`setFormData({ ...formData.body, body: e.target.value })`という誤った構文

**対処法:**
- `setFormData({ ...formData, body: e.target.value })`に修正
- スプレッド演算子の正しい使用

---

### エラー13: TypeScript型エラー（`availableTemplates`）

**エラー内容:**
```typescript
Type error: 'availableTemplates' does not exist in type '{ message: string; }'
```

**原因:**
- APIレスポンスの型定義に`availableTemplates`が含まれていない

**対処法:**
- `pages/api/broadcasts.ts`から`availableTemplates`を削除
- エラーメッセージは`message`のみに統一

---

### エラー14: TypeScript型エラー（`details`）

**エラー内容:**
```typescript
Type error: 'details' does not exist in type '{ message: string; }'
```

**原因:**
- APIレスポンスの型定義に`details`が含まれていない

**対処法:**
- `pages/api/broadcasts.ts`から`details`を削除
- エラーメッセージは`message`のみに統一

---

### エラー15: TypeScript型エラー（`lineUserId`がnull）

**エラー内容:**
```typescript
Type 'null' is not assignable to type 'string'.
```

**原因:**
- `register-all-friends.ts`で`lineUserId`が`null`の可能性があるのに、`string`型として返そうとしている

**対処法:**
- `lineUserId: newCustomer.lineUserId || ""`に修正
- nullチェックを追加

---

### エラー16: TypeScript型エラー（`customer`がundefined）

**エラー内容:**
```typescript
Type error: 'customer' is possibly 'undefined'.
```

**原因:**
- `webhook.ts`で`customer`が`undefined`の可能性があるのに、`customer.id`にアクセスしている

**対処法:**
- `customer`の使用前にnullチェックを追加
- `if (customer) { ... }`で囲む

---

### エラー17: ビルドエラー（`messageTemplates.ts`の型不一致）

**エラー内容:**
```typescript
Type '{ key: string; title: string; body: string; }' is missing the following properties from type 'MessageTemplate': id, name, category, note, and 2 more.
```

**原因:**
- `messageTemplates.ts`のテンプレート定義が古い形式（`MessageTemplate`型に合わない）

**対処法:**
- レガシーテンプレートに必要なフィールド（`id`, `name`, `category`, `note`, `createdAt`, `updatedAt`）を追加
- コメントで「レガシーテンプレート（個別フォロー用）」と明記

---

## まとめ

### 技術スタック
- **言語**: TypeScript 5.0.0
- **フレームワーク**: Next.js 14.0.0, React 18.2.0
- **データベース**: In-memory データストア（将来的にDB移行予定）
- **その他**: Jest, LINE Bot SDK, レスポンシブ対応

### 実装機能
- テンプレート管理（CRUD）
- 配信キャンペーン管理（即時/スケジュール）
- 一斉配信機能（LINE Messaging API統合）
- レスポンシブUI（mobile/tablet/desktop対応）
- テスト機能

### 主なエラーと対処
- 環境設定エラー（Jest, ポート競合）
- 型エラー（TypeScriptの厳密な型チェック）
- データ永続化の問題（In-memoryストアの制約）
- LINE API認証エラー（トークン管理）

すべてのエラーは解決済みで、システムは正常に動作しています。
