// LINE Webhook エンドポイント
// LINEからのメッセージやイベントを受信する
import type { NextApiRequest, NextApiResponse } from "next";
import { Client, WebhookEvent, TextEventMessage, EventSource } from "@line/bot-sdk";
import { dataStore, initializeTestData } from "@/lib/store";
import { addEventLog } from "./webhook-events";

// 初期化（初回のみ）
let initialized = false;
if (!initialized) {
  initializeTestData();
  initialized = true;
}

// LINEクライアントの作成（トークンが設定されている場合のみ）
const channelAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
const lineClient = channelAccessToken
  ? new Client({ channelAccessToken })
  : null;

// Webhook検証用（LINE Developers Consoleで検証ボタンを押した時に呼ばれる）
function verifyWebhook(signature: string, body: string): boolean {
  const crypto = require("crypto");
  const channelSecret = process.env.LINE_CHANNEL_SECRET || "";
  const hash = crypto
    .createHmac("sha256", channelSecret)
    .update(body)
    .digest("base64");
  return hash === signature;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // デバッグログ: Webhook受信を確認
  console.log("=== Webhook受信 ===");
  console.log(`Method: ${req.method}`);
  console.log(`LINE_CHANNEL_ACCESS_TOKEN設定: ${channelAccessToken ? "あり" : "なし"}`);
  console.log(`lineClient: ${lineClient ? "作成済み" : "未作成"}`);

  if (req.method !== "POST") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }

  // LINEクライアントが設定されていない場合
  if (!lineClient) {
    console.error("ERROR: LINE_CHANNEL_ACCESS_TOKEN is not configured");
    return res.status(500).json({
      error: { message: "LINE_CHANNEL_ACCESS_TOKEN is not configured" },
    });
  }

  // Webhook検証（本番環境では重要）
  const signature = req.headers["x-line-signature"] as string;
  const channelSecret = process.env.LINE_CHANNEL_SECRET;
  if (signature && channelSecret) {
    const body = JSON.stringify(req.body);
    if (!verifyWebhook(signature, body)) {
      return res.status(401).json({ error: { message: "Invalid signature" } });
    }
  }

  try {
    const events: WebhookEvent[] = req.body.events || [];

    console.log(`受信イベント数: ${events.length}`);
    if (events.length === 0) {
      console.log("警告: イベントが空です");
      return res.status(200).json({ message: "OK (no events)" });
    }

    // 各イベントを処理
    for (const event of events) {
      console.log(`イベントタイプ: ${event.type}`);
      // メッセージイベントの場合
      if (event.type === "message" && event.message.type === "text") {
        const textEvent = event as {
          type: "message";
          message: TextEventMessage;
          source: EventSource;
        };

        // ユーザーIDを取得
        const userId = textEvent.source.userId;
        if (!userId) {
          continue;
        }

        // LINE User IDをログに出力（顧客ID確認用）
        console.log("=== LINE User ID ===");
        console.log(`LINE User ID: ${userId}`);
        console.log("===================");

        // イベントログに追加
        addEventLog("message", userId, {
          text: textEvent.message.text,
        });

        // 顧客データを検索または作成
        const customers = dataStore.getAllCustomers();
        let customer = customers.find((c) => c.lineUserId === userId);

        if (!customer && lineClient) {
          // プロフィール情報を取得
          let displayName = "LINEユーザー";
          try {
            const profile = await lineClient.getProfile(userId);
            displayName = profile.displayName;
            console.log(`プロフィール取得成功: ${displayName}`);
          } catch (profileError) {
            console.warn("プロフィール取得失敗（デフォルト名を使用）:", profileError);
          }

          // 新規顧客として登録
          const newCustomer = {
            id: `customer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: displayName,
            lineUserId: userId,
            firstVisitDate: null,
            lastVisitDate: null,
            bodyTags: [],
            hasTicket: false,
            followupStatus: "none" as const,
          };
          dataStore.createCustomer(newCustomer);
          customer = newCustomer;

          console.log(`メッセージ受信で新規顧客を登録しました:`);
          console.log(`  顧客ID: ${customer.id}`);
          console.log(`  名前: ${customer.name}`);
        } else if (customer && !customer.lineUserId) {
          // 既存顧客のLINE User IDが未設定の場合は更新
          dataStore.updateCustomer(customer.id, { lineUserId: userId });
          console.log(`既存顧客にLINE User IDを設定しました: ${customer.id}`);
        }

        // 受信メッセージに応答（オプション）
        // ここでは簡単な応答を返す例を示します
        if (customer) {
          const receivedText = textEvent.message.text;

          // 「予約」というキーワードが含まれている場合
          if (receivedText.includes("予約") || receivedText.includes("空き")) {
            const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
            const reserveUrl = `${baseUrl}/reserve?customerId=${customer.id}`;

            if (lineClient && event.replyToken) {
              await lineClient.replyMessage(event.replyToken, {
                type: "text",
                text: `予約画面はこちらからアクセスできます：\n${reserveUrl}`,
              });
            }
          } else {
            // その他のメッセージには簡単な応答
            if (lineClient && event.replyToken) {
              await lineClient.replyMessage(event.replyToken, {
                type: "text",
                text: "メッセージありがとうございます。予約については「予約」と入力してください。",
              });
            }
          }
        }
      }

      // 友だち追加イベントの場合
      if (event.type === "follow") {
        const followEvent = event as {
          type: "follow";
          source: EventSource;
        };

        const userId = followEvent.source.userId;
        if (userId && lineClient) {
          // LINE User IDをログに出力（顧客ID確認用）
          console.log("=== 友だち追加イベント ===");
          console.log(`LINE User ID: ${userId}`);
          console.log("========================");

          // イベントログに追加
          addEventLog("follow", userId, {
            timestamp: new Date().toISOString(),
          });

          try {
            // LINE User IDで既存顧客を検索
            const customers = dataStore.getAllCustomers();
            let customer = customers.find((c) => c.lineUserId === userId);

            if (!customer) {
              // プロフィール情報を取得
              let displayName = "LINEユーザー";
              try {
                const profile = await lineClient.getProfile(userId);
                displayName = profile.displayName;
                console.log(`プロフィール取得成功: ${displayName}`);
              } catch (profileError) {
                console.warn("プロフィール取得失敗（デフォルト名を使用）:", profileError);
              }

              // 新規顧客として登録
              const newCustomer = {
                id: `customer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                name: displayName,
                lineUserId: userId,
                firstVisitDate: null,
                lastVisitDate: null,
                bodyTags: [],
                hasTicket: false,
                followupStatus: "none" as const,
              };
              dataStore.createCustomer(newCustomer);
              customer = newCustomer;

              console.log(`新規顧客を登録しました:`);
              console.log(`  顧客ID: ${customer.id}`);
              console.log(`  名前: ${customer.name}`);
              console.log(`  LINE User ID: ${customer.lineUserId}`);
            } else {
              // 既存顧客のLINE User IDが未設定の場合は更新
              if (!customer.lineUserId) {
                dataStore.updateCustomer(customer.id, { lineUserId: userId });
                console.log(`既存顧客にLINE User IDを設定しました: ${customer.id}`);
              } else {
                console.log(`既存顧客が見つかりました: ${customer.id} (${customer.name})`);
              }
            }

            // 友だち追加時のメッセージを送信
            await lineClient.pushMessage(userId, {
              type: "text",
              text: "友だち追加ありがとうございます！施術後のフォローアップメッセージをお送りします。",
            });
          } catch (error) {
            console.error("友だち追加イベント処理エラー:", error);
          }
        }
      }
    }

    return res.status(200).json({ message: "OK" });
  } catch (error) {
    console.error("Webhook error:", error);
    return res.status(500).json({ error: { message: "Internal server error" } });
  }
}
