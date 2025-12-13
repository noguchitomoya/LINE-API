// GET /api/webhook-events
// 受信したWebhookイベントのログを取得（簡易版）
// 注意: これはサーバーのメモリに保存されたログのみを返します
import type { NextApiRequest, NextApiResponse } from "next";

// 簡易的なイベントログ（メモリに保存）
// 注意: サーバー再起動で消えます。本番環境ではデータベースを使用してください
const eventLogs: Array<{
  timestamp: string;
  type: string;
  lineUserId: string | null;
  data: any;
}> = [];

// イベントログを追加する関数（webhook.tsから呼び出される）
export function addEventLog(type: string, lineUserId: string | null, data: any) {
  eventLogs.push({
    timestamp: new Date().toISOString(),
    type,
    lineUserId,
    data,
  });

  // 最新100件のみ保持
  if (eventLogs.length > 100) {
    eventLogs.shift();
  }
}

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<
    | Array<{
        timestamp: string;
        type: string;
        lineUserId: string | null;
        data: any;
      }>
    | { error: { message: string } }
  >
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }

  try {
    const { type, limit } = req.query;

    let filteredLogs = [...eventLogs];

    // タイプでフィルタリング
    if (type && typeof type === "string") {
      filteredLogs = filteredLogs.filter((log) => log.type === type);
    }

    // 最新順にソート
    filteredLogs.sort((a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    // 件数制限
    const limitNum = limit ? parseInt(limit as string, 10) : 50;
    const limitedLogs = filteredLogs.slice(0, limitNum);

    return res.status(200).json(limitedLogs);
  } catch (error) {
    console.error("Error fetching webhook events:", error);
    return res.status(500).json({
      error: { message: "Internal server error" },
    });
  }
}
