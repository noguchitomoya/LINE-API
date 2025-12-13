// POST /api/followup/send-due
// 送信期限が来ている FollowupStep を送信するバッチ用エンドポイント
import type { NextApiRequest, NextApiResponse } from "next";
import { dataStore, initializeTestData } from "@/lib/store";
import { getDueSteps } from "@/lib/followupService";
import { getTemplate, generateMessage } from "@/lib/messageTemplates";
import { messageSender } from "@/lib/messageSender";

// 初期化（初回のみ）
let initialized = false;
if (!initialized) {
  initializeTestData();
  initialized = true;
}

interface SendDueResponse {
  sentCount: number;
  sentStepIds: string[];
  errors: Array<{ stepId: string; error: string }>;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SendDueResponse | { error: { message: string } }>
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }

  try {
    // 送信期限が来ているステップを取得
    const dueSteps = getDueSteps();

    const sentStepIds: string[] = [];
    const errors: Array<{ stepId: string; error: string }> = [];

    // 各ステップを送信
    for (const { scenario, step } of dueSteps) {
      try {
        // 顧客情報取得
        const customer = dataStore.getCustomer(scenario.customerId);
        if (!customer) {
          errors.push({
            stepId: step.id,
            error: "Customer not found",
          });
          continue;
        }

        // テンプレート取得
        const template = getTemplate(step.templateKey);
        if (!template) {
          errors.push({
            stepId: step.id,
            error: `Template not found: ${step.templateKey}`,
          });
          continue;
        }

        // LINE User IDの確認
        if (!customer.lineUserId) {
          errors.push({
            stepId: step.id,
            error: `Customer ${customer.id} does not have a LINE user ID`,
          });
          continue;
        }

        // メッセージ生成
        // baseUrlは環境変数から取得するか、リクエストヘッダーから取得
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3001";
        const messagePayload = generateMessage(template, customer, baseUrl);

        // メッセージ送信
        console.log(`メッセージ送信開始: 顧客ID=${customer.id}, LINE User ID=${customer.lineUserId}`);
        await messageSender.sendToCustomer(customer, messagePayload);
        console.log(`メッセージ送信成功: 顧客ID=${customer.id}`);

        // ステップを送信済みに更新
        dataStore.updateStepInScenario(scenario.id, step.id, {
          status: "sent",
          sentAt: new Date(),
        });

        sentStepIds.push(step.id);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        errors.push({
          stepId: step.id,
          error: errorMessage,
        });

        // エラー時は failed に更新
        dataStore.updateStepInScenario(scenario.id, step.id, {
          status: "failed",
        });
      }
    }

    const response: SendDueResponse = {
      sentCount: sentStepIds.length,
      sentStepIds: sentStepIds,
      errors: errors,
    };

    return res.status(200).json(response);
  } catch (error) {
    console.error("Error sending due steps:", error);
    return res.status(500).json({
      error: { message: "Internal server error" },
    });
  }
}
