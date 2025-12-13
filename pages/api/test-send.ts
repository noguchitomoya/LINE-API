// POST /api/test-send
// テスト用メッセージ送信API（デバッグ用）
import type { NextApiRequest, NextApiResponse } from "next";
import { dataStore, initializeTestData } from "@/lib/store";
import { messageSender } from "@/lib/messageSender";

// 初期化（初回のみ）
let initialized = false;
if (!initialized) {
  initializeTestData();
  initialized = true;
}

interface TestSendRequest {
  customerId: string;
  message?: string;
}

interface TestSendResponse {
  success: boolean;
  message: string;
  details?: any;
  error?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<TestSendResponse | { error: { message: string } }>
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }

  try {
    const { customerId, message }: TestSendRequest = req.body;

    if (!customerId || typeof customerId !== "string") {
      return res.status(400).json({
        error: { message: "customerId is required" },
      });
    }

    // 顧客情報取得
    const customer = dataStore.getCustomer(customerId);
    if (!customer) {
      return res.status(404).json({
        error: { message: "Customer not found" },
      });
    }

    // LINE User IDの確認
    if (!customer.lineUserId) {
      return res.status(400).json({
        success: false,
        message: "顧客にLINE User IDが設定されていません",
        error: "LINE User ID is not set for this customer",
        details: {
          customerId: customer.id,
          customerName: customer.name,
          lineUserId: customer.lineUserId,
        },
      });
    }

    // 環境変数の確認
    const channelAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
    if (!channelAccessToken) {
      return res.status(500).json({
        success: false,
        message: "LINE_CHANNEL_ACCESS_TOKENが設定されていません",
        error: "LINE_CHANNEL_ACCESS_TOKEN is not configured",
        details: {
          hasToken: false,
        },
      });
    }

    // メッセージ送信
    const testMessage = message || "テストメッセージです。";
    const payload = {
      title: "テストメッセージ",
      body: testMessage,
      actionUrl: undefined,
    };

    console.log("=== テストメッセージ送信 ===");
    console.log(`顧客ID: ${customer.id}`);
    console.log(`顧客名: ${customer.name}`);
    console.log(`LINE User ID: ${customer.lineUserId}`);
    console.log(`チャネルアクセストークン: ${channelAccessToken ? "設定済み" : "未設定"}`);
    console.log(`メッセージ: ${testMessage}`);
    console.log("============================");

    try {
      await messageSender.sendToCustomer(customer, payload);

      return res.status(200).json({
        success: true,
        message: "メッセージを送信しました",
        details: {
          customerId: customer.id,
          customerName: customer.name,
          lineUserId: customer.lineUserId,
          message: testMessage,
        },
      });
    } catch (sendError) {
      console.error("メッセージ送信エラー:", sendError);

      const errorMessage = sendError instanceof Error ? sendError.message : "Unknown error";
      const errorStack = sendError instanceof Error ? sendError.stack : undefined;

      return res.status(500).json({
        success: false,
        message: "メッセージ送信に失敗しました",
        error: errorMessage,
        details: {
          customerId: customer.id,
          customerName: customer.name,
          lineUserId: customer.lineUserId,
          errorStack: errorStack,
        },
      });
    }
  } catch (error) {
    console.error("Error in test-send:", error);
    return res.status(500).json({
      error: { message: "Internal server error" },
    });
  }
}
