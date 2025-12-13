// POST /api/broadcasts/send-due
// スケジュール済みキャンペーンのうち、送信時刻を過ぎたものを送信
// このシステムは全体配信専用である
// 個別フォロー・施術日起点配信はスコープ外
import type { NextApiRequest, NextApiResponse } from "next";
import { dataStore, initializeTestData } from "@/lib/store";
import { broadcastSender } from "@/lib/broadcastSender";

// 初期化（初回のみ）
let initialized = false;
if (!initialized) {
  initializeTestData();
  initialized = true;
}

interface SendDueResponse {
  sentCount: number;
  sentCampaignIds: string[];
  errors: Array<{ campaignId: string; error: string }>;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SendDueResponse | { error: { message: string } }>
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }

  try {
    // 送信期限が来ているキャンペーンを取得
    const dueCampaigns = dataStore.getScheduledCampaigns();
    console.log(`send-due: 対象キャンペーン数=${dueCampaigns.length}`);

    const sentCampaignIds: string[] = [];
    const errors: Array<{ campaignId: string; error: string }> = [];

    // 各キャンペーンを送信
    for (const campaign of dueCampaigns) {
      try {
        console.log(`配信開始: キャンペーンID=${campaign.id}, 名前=${campaign.name}`);

        // 一斉配信を実行
        await broadcastSender.sendToAllFriends(campaign.payloadSnapshot);

        // 送信成功 → campaign.status="sent", sentAt=now で保存更新
        const now = new Date();
        dataStore.updateCampaign(campaign.id, {
          status: "sent",
          sentAt: now,
        });
        console.log(`配信成功: キャンペーンID=${campaign.id}, status=sent`);

        // ログに記録
        const channelAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
        const log = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          campaignId: campaign.id,
          sentAt: now,
          channel: channelAccessToken ? ("line-broadcast" as const) : ("mock" as const),
          rawResponse: JSON.stringify({ success: true }),
        };
        dataStore.createLog(log);

        sentCampaignIds.push(campaign.id);
        console.log(`配信成功: キャンペーンID=${campaign.id}`);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        errors.push({
          campaignId: campaign.id,
          error: errorMessage,
        });

        // エラー時は failed に更新
        dataStore.updateCampaign(campaign.id, {
          status: "failed",
        });

        console.error(`配信失敗: キャンペーンID=${campaign.id}, status=failed`, error);
      }
    }

    const response: SendDueResponse = {
      sentCount: sentCampaignIds.length,
      sentCampaignIds: sentCampaignIds,
      errors: errors,
    };

    return res.status(200).json(response);
  } catch (error) {
    console.error("Error sending due campaigns:", error);
    return res.status(500).json({
      error: { message: "Internal server error" },
    });
  }
}
