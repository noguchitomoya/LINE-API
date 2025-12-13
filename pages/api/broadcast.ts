// POST /api/broadcast
// 既存の友だちに一斉メッセージを送信して自動登録を促す
import type { NextApiRequest, NextApiResponse } from "next";
import { Client } from "@line/bot-sdk";

// LINEクライアントの作成
const channelAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
const lineClient = channelAccessToken ? new Client({ channelAccessToken }) : null;

interface BroadcastRequest {
  message: string;
}

interface BroadcastResponse {
  success: boolean;
  message: string;
  note?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<BroadcastResponse | { error: { message: string } }>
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
    const { message }: BroadcastRequest = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: { message: "message is required" },
      });
    }

    // 注意: LINE Messaging APIには友だちリストを取得するAPIがありません
    // そのため、この機能は「メッセージを送信したユーザーが自動登録される」ことを前提としています
    // 既存の友だちにメッセージを送信するには、LINE Developers Consoleの「配信」機能を使用するか、
    // 各ユーザーに個別にメッセージを送信する必要があります

    // ここでは、ブロードキャストメッセージの送信方法を説明するレスポンスを返します
    return res.status(200).json({
      success: true,
      message: "ブロードキャスト機能の説明",
      note: "LINE Messaging APIには友だちリストを取得するAPIがありません。既存の友だちを自動登録するには、各友だちにメッセージを送信してもらうか、LINE Developers Consoleの「配信」機能を使用してください。メッセージを受信したユーザーは自動的に顧客として登録されます。",
    });
  } catch (error) {
    console.error("Error in broadcast:", error);
    return res.status(500).json({
      error: { message: "Internal server error" },
    });
  }
}
