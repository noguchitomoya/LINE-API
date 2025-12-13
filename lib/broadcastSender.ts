// 一斉配信アダプタ（抽象化）
// このシステムは全体配信専用である
// 個別フォロー・施術日起点配信はスコープ外
// sendToAllFriends は友だち全員に送信する前提で設計されている
import { BroadcastSender, BroadcastPayload } from "@/types/broadcast";
import { Client, TextMessage } from "@line/bot-sdk";

// LINE Messaging API実装
export class LineBroadcastSender implements BroadcastSender {
  private client: Client | null;

  constructor() {
    const channelAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
    if (channelAccessToken) {
      this.client = new Client({ channelAccessToken });
      console.log("LineBroadcastSender initialized with LINE API");
    } else {
      this.client = null;
      console.warn("LINE_CHANNEL_ACCESS_TOKEN is not set. Broadcast will be logged only.");
    }
  }

  async sendToAllFriends(payload: BroadcastPayload): Promise<void> {
    const messageText = payload.title ? `${payload.title}\n\n${payload.body}` : payload.body;

    // メッセージが500文字を超える場合はエラー
    if (messageText.length > 500) {
      throw new Error(`Message is too long (${messageText.length} characters). Maximum is 500 characters.`);
    }

    if (!this.client) {
      // トークンが設定されていない場合はコンソールに出力
      console.log("=== 一斉配信（モック - LINE_CHANNEL_ACCESS_TOKEN未設定） ===");
      console.log(`タイトル: ${payload.title}`);
      console.log(`本文: ${payload.body}`);
      console.log("============================================================");
      return;
    }

    try {
      // LINE Messaging APIのbroadcast APIを使用
      // 注意: broadcast APIは友だち全員に送信しますが、以下の制限があります：
      // - ユーザーがメッセージ受信を拒否している場合は送信されません
      // - ユーザーがアカウントをブロックしている場合は送信されません
      // - ユーザーがメッセージ受信の同意をしていない場合は送信されません
      // - メッセージ配信数の上限を超えている場合は送信されません

      const message: TextMessage = {
        type: "text",
        text: messageText,
      };

      console.log("=== LINE一斉配信開始 ===");
      console.log(`メッセージ: ${messageText.substring(0, 100)}...`);

      // LINE Messaging APIのbroadcast APIを呼び出し
      // @line/bot-sdkにはbroadcastメソッドがないため、REST APIを直接呼び出す
      const channelAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
      if (!channelAccessToken) {
        throw new Error("LINE_CHANNEL_ACCESS_TOKEN is not set");
      }

      const response = await fetch("https://api.line.me/v2/bot/message/broadcast", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${channelAccessToken}`,
        },
        body: JSON.stringify({
          messages: [message],
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = `LINE broadcast API error: ${response.status}`;

        try {
          const errorJson = JSON.parse(errorText);
          errorMessage = `LINE broadcast API error: ${response.status} ${JSON.stringify(errorJson)}`;
          console.error("LINE broadcast API error:", response.status, errorJson);
        } catch {
          console.error("LINE broadcast API error:", response.status, errorText);
          errorMessage = `LINE broadcast API error: ${response.status} ${errorText}`;
        }

        // より詳細なエラーメッセージを提供
        if (response.status === 401) {
          errorMessage = `LINE API認証エラー (401): チャネルアクセストークンが無効です。詳細: ${errorText}`;
        } else if (response.status === 403) {
          errorMessage = `LINE API権限エラー (403): 配信権限がないか、配信数の上限を超えています。詳細: ${errorText}`;
        } else if (response.status === 400) {
          errorMessage = `LINE APIリクエストエラー (400): メッセージの形式が正しくないか、文字数制限を超えています。詳細: ${errorText}`;
        }

        throw new Error(errorMessage);
      }

      const result = await response.json();
      console.log("LINE一斉配信成功:", result);
      console.log("==========================");
    } catch (error) {
      console.error("=== LINE一斉配信エラー ===");
      console.error("エラー:", error);

      // LINE APIのエラー詳細を出力
      if (error && typeof error === "object" && "statusCode" in error) {
        console.error("ステータスコード:", (error as any).statusCode);
        console.error("エラーメッセージ:", (error as any).message);
      }
      console.error("==========================");
      throw error;
    }
  }
}

// モック実装：コンソールログに出力（フォールバック用）
export class ConsoleBroadcastSender implements BroadcastSender {
  async sendToAllFriends(payload: BroadcastPayload): Promise<void> {
    console.log("=== 一斉配信（モック） ===");
    console.log(`タイトル: ${payload.title}`);
    console.log(`本文: ${payload.body}`);
    console.log("==========================");
  }
}

// シングルトンインスタンス
// LINE_CHANNEL_ACCESS_TOKENが設定されている場合はLINE実装を使用、そうでない場合はコンソール実装を使用
const channelAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
export const broadcastSender: BroadcastSender = channelAccessToken
  ? new LineBroadcastSender()
  : new ConsoleBroadcastSender();
