// GET /api/broadcasts - 配信キャンペーン一覧取得
// POST /api/broadcasts - 配信キャンペーン新規作成（即時 or スケジュール）
// このシステムは全体配信専用である
// 個別フォロー・施術日起点配信はスコープ外
// キャンペーンは「特定の価値を友だち全員に届ける配信」として設計されている
import type { NextApiRequest, NextApiResponse } from "next";
import { dataStore, initializeTestData } from "@/lib/store";
import { BroadcastCampaign } from "@/types/models";
import { broadcastSender } from "@/lib/broadcastSender";

// 初期化（毎回実行）
// 注意: Next.jsのAPI Routesは各リクエストで新しいモジュールが読み込まれる可能性があるため、
// 毎回初期化を確認する
if (dataStore.getAllTemplates().length === 0) {
  console.log("Initializing test data...");
  initializeTestData();
  console.log("Templates initialized:", dataStore.getAllTemplates().length);
}

interface CreateBroadcastRequest {
  templateId?: string; // 後方互換性のため残す
  templateKey?: string; // keyで検索する場合
  name?: string;
  scheduledAt?: string | null; // ISO8601形式、null or 未指定なら即時配信
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<BroadcastCampaign[] | BroadcastCampaign | { error: { message: string } }>
) {
  console.log(`=== /api/broadcasts ${req.method} ===`);
  console.log("URL:", req.url);
  console.log("Method:", req.method);

  // GET: 配信キャンペーン一覧取得
  // このシステムは全体配信専用である
  if (req.method === "GET") {
    try {
      const campaigns = dataStore.getAllCampaigns();
      console.log(`GET /api/broadcasts: 返却件数=${campaigns.length}`);
      return res.status(200).json(campaigns);
    } catch (error) {
      console.error("Error fetching campaigns:", error);
      return res.status(500).json({
        error: { message: "Internal server error" },
      });
    }
  }

  // POST: 配信キャンペーン新規作成
  if (req.method === "POST") {
    try {
      console.log("=== POST /api/broadcasts ===");
      console.log("Request body:", JSON.stringify(req.body, null, 2));

      const { templateId, templateKey, name, scheduledAt }: CreateBroadcastRequest = req.body;

      // バリデーション: templateId または templateKey のいずれかが必要
      if ((!templateId || typeof templateId !== "string") && (!templateKey || typeof templateKey !== "string")) {
        console.error("templateId or templateKey is required:", { templateId, templateKey });
        return res.status(400).json({ error: { message: "templateId or templateKey is required" } });
      }

      // 初期化を確実に行う
      if (dataStore.getAllTemplates().length === 0) {
        console.log("No templates found, initializing...");
        initializeTestData();
      }

      const allTemplates = dataStore.getAllTemplates();
      console.log("Available templates:", allTemplates.map(t => ({ id: t.id, key: t.key, name: t.name })));

      // テンプレートの検索: templateKeyを優先、なければtemplateIdで検索
      let template;
      if (templateKey) {
        console.log("Looking for template with key:", templateKey);
        template = dataStore.getTemplateByKey(templateKey);
      } else if (templateId) {
        console.log("Looking for template with ID:", templateId);
        template = dataStore.getTemplate(templateId);
      }

      if (!template) {
        console.error("Template not found:", { templateId, templateKey });
        console.error("Available templates:", allTemplates.map(t => ({ id: t.id, key: t.key })));
        return res.status(404).json({
          error: {
            message: `Template not found: ${templateKey || templateId}`,
          }
        });
      }

      console.log("Template found:", { id: template.id, key: template.key, name: template.name, category: template.category });

      // 【処理順序1】payloadSnapshotを作成
      const payloadSnapshot = {
        title: template.title,
        body: template.body,
      };

      const now = new Date();
      let scheduledAtDate: Date | null = null;

      // scheduledAtの処理
      if (scheduledAt && scheduledAt !== null) {
        scheduledAtDate = new Date(scheduledAt);
        if (isNaN(scheduledAtDate.getTime())) {
          return res.status(400).json({ error: { message: "Invalid scheduledAt format" } });
        }
        // 過去日時は禁止
        if (scheduledAtDate <= now) {
          return res.status(400).json({
            error: { message: "scheduledAt must be a future date" },
          });
        }
      }

      // キャンペーン名の生成
      // 全体配信前提のため、「1日後フォロー」などの個別フォロー表現は使わない
      const campaignName = name || `${template.name} - ${now.toISOString().split("T")[0]}`;

      // 【処理順序2】BroadcastCampaignを作成して保存
      const campaign: BroadcastCampaign = {
        id: `campaign-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        templateId: template.id,
        templateKey: template.key,
        templateName: template.name, // スナップショット
        category: template.category, // スナップショット
        name: campaignName,
        scheduledAt: scheduledAtDate,
        sentAt: null,
        status: "scheduled", // 即時送信の場合は後で"sent"に更新
        createdAt: now, // 作成日時
        payloadSnapshot: payloadSnapshot,
      };

      dataStore.createCampaign(campaign);
      console.log(`Campaign created: id=${campaign.id}, name=${campaign.name}, status=${campaign.status}`);

      // 【処理順序3】即時配信の場合：送信を実行
      if (!scheduledAtDate) {
        try {
          // 一斉配信を実行
          await broadcastSender.sendToAllFriends(payloadSnapshot);

          // 【処理順序4】送信成功 → campaign.status="sent", sentAt=now で保存更新
          dataStore.updateCampaign(campaign.id, {
            status: "sent",
            sentAt: now,
          });
          console.log(`Campaign sent: id=${campaign.id}, status=sent`);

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

          // 更新されたキャンペーンを取得
          const updatedCampaign = dataStore.getCampaign(campaign.id);
          return res.status(201).json(updatedCampaign!);
        } catch (sendError) {
          // 【処理順序4】送信失敗 → campaign.status="failed" で保存更新
          dataStore.updateCampaign(campaign.id, {
            status: "failed",
          });
          console.log(`Campaign failed: id=${campaign.id}, status=failed`);

          console.error("Error sending broadcast:", sendError);

          // エラーメッセージを詳細に取得
          let errorMessage = "Failed to send broadcast";
          if (sendError instanceof Error) {
            errorMessage = sendError.message;
            // LINE APIの認証エラーの場合
            if (errorMessage.includes("401") || errorMessage.includes("Authentication failed")) {
              errorMessage = "LINE API認証エラー: チャネルアクセストークンが無効です。LINE Developers Consoleでトークンを確認してください。";
            } else if (errorMessage.includes("403")) {
              errorMessage = "LINE API権限エラー: 配信権限がないか、配信数の上限を超えています。";
            } else if (errorMessage.includes("400")) {
              errorMessage = "LINE APIリクエストエラー: メッセージの形式が正しくないか、文字数制限を超えています。";
            }
          }

          return res.status(500).json({
            error: {
              message: errorMessage,
            },
          });
        }
      }

      // 【処理順序3】スケジュール配信の場合：scheduledAtを保存しstatus="scheduled"にする（送信はしない）
      console.log(`Campaign scheduled: id=${campaign.id}, scheduledAt=${scheduledAtDate?.toISOString()}`);
      return res.status(201).json(campaign);
    } catch (error) {
      console.error("Error creating campaign:", error);
      return res.status(500).json({
        error: { message: "Internal server error" },
      });
    }
  }

  return res.status(405).json({ error: { message: "Method not allowed" } });
}
