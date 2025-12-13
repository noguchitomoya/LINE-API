# LINE Messaging API 設定ガイド

LINE Developers Consoleでのチャネル作成から、Webhook設定までの手順を説明します。

## 1. LINE Developers アカウントの作成

1. [LINE Developers](https://developers.line.biz/ja/) にアクセス
2. LINE アカウントでログイン
3. 初回は利用規約に同意

## 2. プロバイダーの作成

1. [LINE Developers Console](https://developers.line.biz/console/) にアクセス
2. 「プロバイダーを作成」をクリック
3. プロバイダー名を入力（例：「美容サロン 一斉配信システム」）
4. 「作成」をクリック

## 3. チャネルの作成

1. 作成したプロバイダーを選択
2. 「Messaging API」を選択
3. 「チャネルを作成」をクリック
4. 以下の情報を入力：
   - **チャネル名**: 例「サロン公式 LINE」
   - **チャネル説明**: 例「一斉配信用」
   - **大業種**: 「美容・健康」
   - **小業種**: 「エステ・リラクゼーション」
   - **メールアドレス**: 連絡先メールアドレス
5. 利用規約に同意して「作成」をクリック

## 4. チャネルアクセストークンとチャネルシークレットの取得

### 4-1. チャネルアクセストークン

1. 作成したチャネルの設定画面に移動
2. 「Messaging API」タブを選択
3. 「チャネルアクセストークン（長期）」セクションで「発行」をクリック
4. 表示されたトークンをコピー（後で使用します）

⚠️ **重要**: トークンは一度しか表示されません。必ずコピーして安全に保管してください。

### 4-2. チャネルシークレット（Webhook 検証用）

1. 同じ「Messaging API」タブで
2. 「チャネルシークレット」セクションの値をコピー
3. これは Webhook の署名検証に使用します（本番環境では推奨）

## 5. Webhook URL の設定

### 5-1. ローカル開発環境の場合（ngrok 使用）

1. [ngrok](https://ngrok.com/) をインストール
2. ngrok アカウントを作成：
   - [ngrok.com](https://ngrok.com/) にアクセス
   - 「Sign up」でアカウントを作成（無料）
   - ログイン後、ダッシュボードの「Your Authtoken」をコピー
3. 認証トークンを設定：

```bash
# コピーした認証トークンを設定
ngrok config add-authtoken YOUR_AUTHTOKEN_HERE
```

4. ターミナルで以下を実行：

```bash
# ターミナル1: Next.jsアプリを起動
npm run dev

# ターミナル2: ngrokを起動
ngrok http 3001
```

5. ngrok が表示する `https://xxxxx.ngrok.io` の URL をコピー
6. LINE Developers Console の「Messaging API」タブで：
   - 「Webhook URL」に `https://xxxxx.ngrok.io/api/webhook` を入力
   - 「Webhook の利用」を「利用する」に設定
   - 「検証」をクリックして成功を確認

### 5-2. 本番環境の場合

1. デプロイしたアプリの URL を取得（例：`https://your-app.vercel.app`）
2. LINE Developers Console の「Messaging API」タブで：
   - 「Webhook URL」に `https://your-app.vercel.app/api/webhook` を入力
   - 「Webhook の利用」を「利用する」に設定
   - 「検証」をクリックして成功を確認

## 6. 応答メッセージを無効にする

1. LINE Developers Console の「Messaging API」タブで
2. 「応答メッセージ」セクションで「編集」をクリック
3. 「応答メッセージ」を「無効」に設定
4. 「保存」をクリック

これにより、Webhook 経由でメッセージを送信できるようになります。

## 7. 友だち追加用 QR コードの取得

1. LINE Developers Console の「Messaging API」タブで
2. 「QR コード」セクションから QR コードをダウンロード
3. 顧客に配布して友だち追加してもらう

## 次のステップ

環境変数の設定は [環境変数設定ガイド](./02-環境変数設定.md) を参照してください。
