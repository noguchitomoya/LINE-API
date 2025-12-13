// LINE Messaging API実装
import { Client, Message, TextMessage, FlexMessage, FlexBubble, FlexBox, FlexText, FlexButton } from "@line/bot-sdk";
import { Customer } from "@/types/models";
import { MessageSender, MessagePayload } from "@/types/message";

export class LineMessageSender implements MessageSender {
  private client: Client;

  constructor(channelAccessToken: string) {
    this.client = new Client({
      channelAccessToken: channelAccessToken,
    });
  }

  async sendToCustomer(
    customer: Customer,
    payload: MessagePayload
  ): Promise<void> {
    if (!customer.lineUserId) {
      throw new Error(`Customer ${customer.id} does not have a LINE user ID`);
    }

    try {
      // テキストメッセージと予約ボタンを含むFlexメッセージを作成
      const messages: Message[] = [];

      // テキストメッセージ（タイトル + 本文）
      const textMessage: TextMessage = {
        type: "text",
        text: `${payload.title}\n\n${payload.body}`,
      };
      messages.push(textMessage);

      // 予約ボタンがある場合はFlexメッセージを追加
      if (payload.actionUrl) {
        const flexMessage: FlexMessage = {
          type: "flex",
          altText: "予約する",
          contents: {
            type: "bubble",
            body: {
              type: "box",
              layout: "vertical",
              contents: [
                {
                  type: "text",
                  text: "空き枠を確認して予約する",
                  weight: "bold",
                  size: "md",
                  wrap: true,
                },
              ],
            },
            footer: {
              type: "box",
              layout: "vertical",
              spacing: "sm",
              contents: [
                {
                  type: "button",
                  style: "primary",
                  height: "sm",
                  action: {
                    type: "uri",
                    label: "予約する",
                    uri: payload.actionUrl,
                  },
                },
              ],
            },
          },
        };
        messages.push(flexMessage);
      }

      // メッセージを送信
      console.log(`LINEメッセージ送信開始: ${customer.lineUserId}`);
      console.log(`メッセージ数: ${messages.length}`);

      const response = await this.client.pushMessage(customer.lineUserId, messages);

      console.log("LINEメッセージ送信成功:", response);
    } catch (error) {
      console.error("=== LINEメッセージ送信エラー ===");
      console.error("顧客ID:", customer.id);
      console.error("顧客名:", customer.name);
      console.error("LINE User ID:", customer.lineUserId);
      console.error("エラー:", error);

      // LINE APIのエラー詳細を出力
      if (error && typeof error === "object" && "statusCode" in error) {
        console.error("ステータスコード:", (error as any).statusCode);
        console.error("エラーメッセージ:", (error as any).message);
        console.error("エラー詳細:", JSON.stringify(error, null, 2));
      }
      console.error("================================");
      throw error;
    }
  }
}

// 環境変数からトークンを取得してインスタンスを作成
export function createLineMessageSender(): LineMessageSender | null {
  const channelAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;

  if (!channelAccessToken) {
    console.warn("LINE_CHANNEL_ACCESS_TOKEN is not set. Using console sender.");
    return null;
  }

  return new LineMessageSender(channelAccessToken);
}
