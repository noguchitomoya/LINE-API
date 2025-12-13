// POST /api/customers/create
// LINE User IDから顧客を手動で作成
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

interface CreateCustomerRequest {
  lineUserId: string;
  name?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<Customer | { error: { message: string } }>
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }

  try {
    const { lineUserId, name }: CreateCustomerRequest = req.body;

    if (!lineUserId || typeof lineUserId !== "string") {
      return res.status(400).json({ error: { message: "lineUserId is required" } });
    }

    // 既存顧客を検索
    const customers = dataStore.getAllCustomers();
    let customer = customers.find((c) => c.lineUserId === lineUserId);

    if (customer) {
      return res.status(200).json(customer);
    }

    // プロフィール情報を取得
    let displayName = name || "LINEユーザー";
    if (lineClient) {
      try {
        const profile = await lineClient.getProfile(lineUserId);
        displayName = profile.displayName;
        console.log(`プロフィール取得成功: ${displayName}`);
      } catch (profileError) {
        console.warn("プロフィール取得失敗（指定された名前を使用）:", profileError);
      }
    }

    // 新規顧客として登録
    const newCustomer: Customer = {
      id: `customer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: displayName,
      lineUserId: lineUserId,
      firstVisitDate: null,
      lastVisitDate: null,
      bodyTags: [],
      hasTicket: false,
      followupStatus: "none",
    };

    dataStore.createCustomer(newCustomer);

    console.log(`手動で顧客を登録しました:`);
    console.log(`  顧客ID: ${newCustomer.id}`);
    console.log(`  名前: ${newCustomer.name}`);
    console.log(`  LINE User ID: ${newCustomer.lineUserId}`);

    return res.status(201).json(newCustomer);
  } catch (error) {
    console.error("Error creating customer:", error);
    return res.status(500).json({
      error: { message: "Internal server error" },
    });
  }
}
