// メッセージ送信アダプタ（抽象化）
import { Customer } from "@/types/models";
import { MessageSender, MessagePayload } from "@/types/message";
import { createLineMessageSender } from "./lineMessageSender";

// モック実装：コンソールログに出力
// LINE APIが設定されていない場合のフォールバック
export class ConsoleMessageSender implements MessageSender {
  async sendToCustomer(
    customer: Customer,
    payload: MessagePayload
  ): Promise<void> {
    // モック実装：コンソールに出力
    console.log("=== メッセージ送信（モック） ===");
    console.log(`送信先: ${customer.name} (ID: ${customer.id})`);
    console.log(`LINE User ID: ${customer.lineUserId || "未設定"}`);
    console.log(`タイトル: ${payload.title}`);
    console.log(`本文: ${payload.body}`);
    if (payload.actionUrl) {
      console.log(`アクションURL: ${payload.actionUrl}`);
    }
    console.log("================================");
  }
}

// シングルトンインスタンス
// LINE APIが設定されている場合はLINE実装を使用、そうでない場合はコンソール実装を使用
// 注意: 環境変数は実行時に読み込まれるため、サーバー再起動が必要な場合があります
let lineSender: MessageSender | null = null;

function getMessageSender(): MessageSender {
  // 毎回チェックして、環境変数が設定された場合に対応
  if (!lineSender) {
    const created = createLineMessageSender();
    if (created) {
      lineSender = created;
      console.log("LINE Message Sender initialized (LINE API mode)");
    } else {
      lineSender = new ConsoleMessageSender();
      console.log("LINE Message Sender initialized (Console mode - LINE_CHANNEL_ACCESS_TOKEN not set)");
    }
  }
  return lineSender;
}

export const messageSender: MessageSender = {
  async sendToCustomer(customer: Customer, payload: MessagePayload): Promise<void> {
    const sender = getMessageSender();
    return sender.sendToCustomer(customer, payload);
  },
};
