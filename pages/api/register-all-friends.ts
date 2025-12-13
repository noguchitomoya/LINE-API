// POST /api/register-all-friends
// 既存の友だちを自動登録するためのエンドポイント
// LINE User IDのリストを受け取り、各ユーザーを顧客として登録
import type { NextApiRequest, NextApiResponse } from "next";
import { dataStore, initializeTestData } from "@/lib/store";
import { Customer } from "@/types/models";
import { Client } from "@line/bot-sdk";

// 初期化（初回のみ）
let initialized = false;
if (!initialized) {
  initializeTestData();
  initialized = true;
}

// LINEクライアントの作成
const channelAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
const lineClient = channelAccessToken ? new Client({ channelAccessToken }) : null;

interface RegisterAllFriendsRequest {
  lineUserIds: string[];
}

interface RegisterAllFriendsResponse {
  success: boolean;
  registeredCount: number;
  skippedCount: number;
  customers: Array<{
    id: string;
    name: string;
    lineUserId: string;
  }>;
  errors: Array<{ lineUserId: string; error: string }>;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<RegisterAllFriendsResponse | { error: { message: string } }>
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }

  if (!lineClient) {
    return res.status(500).json({
      error: { message: "LINE_CHANNEL_ACCESS_TOKEN is not configured" },
    });
  }

  try {
    const { lineUserIds }: RegisterAllFriendsRequest = req.body;

    if (!Array.isArray(lineUserIds) || lineUserIds.length === 0) {
      return res.status(400).json({
        error: { message: "lineUserIds is required and must be an array" },
      });
    }

    const registeredCustomers: Array<{ id: string; name: string; lineUserId: string }> = [];
    const errors: Array<{ lineUserId: string; error: string }> = [];
    let skippedCount = 0;

    // 各LINE User IDを処理
    for (const userId of lineUserIds) {
      try {
        // 既存顧客を検索
        const customers = dataStore.getAllCustomers();
        let customer = customers.find((c) => c.lineUserId === userId);

        if (customer) {
          skippedCount++;
          console.log(`既存顧客をスキップ: ${customer.id} (${customer.name})`);
          continue;
        }

        // プロフィール情報を取得
        let displayName = "LINEユーザー";
        try {
          const profile = await lineClient.getProfile(userId);
          displayName = profile.displayName;
          console.log(`プロフィール取得成功: ${displayName}`);
        } catch (profileError) {
          console.warn(`プロフィール取得失敗（デフォルト名を使用）: ${userId}`, profileError);
        }

        // 新規顧客として登録
        const newCustomer: Customer = {
          id: `customer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          name: displayName,
          lineUserId: userId,
          firstVisitDate: null,
          lastVisitDate: null,
          bodyTags: [],
          hasTicket: false,
          followupStatus: "none",
        };

        dataStore.createCustomer(newCustomer);
        registeredCustomers.push({
          id: newCustomer.id,
          name: newCustomer.name,
          lineUserId: newCustomer.lineUserId || "",
        });

        console.log(`顧客を登録しました: ${newCustomer.id} (${newCustomer.name})`);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        errors.push({
          lineUserId: userId,
          error: errorMessage,
        });
        console.error(`顧客登録エラー: ${userId}`, error);
      }
    }

    return res.status(200).json({
      success: true,
      registeredCount: registeredCustomers.length,
      skippedCount: skippedCount,
      customers: registeredCustomers,
      errors: errors,
    });
  } catch (error) {
    console.error("Error registering friends:", error);
    return res.status(500).json({
      error: { message: "Internal server error" },
    });
  }
}
