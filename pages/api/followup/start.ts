// POST /api/followup/start
// 施術後フォローシナリオを開始する
import type { NextApiRequest, NextApiResponse } from "next";
import { dataStore, initializeTestData } from "@/lib/store";
import { createFollowupScenario } from "@/lib/followupService";

// 初期化（初回のみ）
let initialized = false;
if (!initialized) {
  initializeTestData();
  initialized = true;
}

interface StartFollowupRequest {
  customerId: string;
  startDate: string; // ISO8601
}

interface StartFollowupResponse {
  scenario: {
    id: string;
    customerId: string;
    startDate: string;
    status: string;
    stepsCount: number;
  };
  steps: Array<{
    id: string;
    dayOffset: number;
    scheduledAt: string;
    templateKey: string;
    status: string;
  }>;
}

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<StartFollowupResponse | { error: { message: string } }>
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }

  try {
    const { customerId, startDate }: StartFollowupRequest = req.body;

    // バリデーション
    if (!customerId || typeof customerId !== "string") {
      return res.status(400).json({ error: { message: "customerId is required" } });
    }

    if (!startDate || typeof startDate !== "string") {
      return res.status(400).json({ error: { message: "startDate is required (ISO8601 format)" } });
    }

    // 日付のパース
    const startDateObj = new Date(startDate);
    if (isNaN(startDateObj.getTime())) {
      return res.status(400).json({ error: { message: "Invalid date format" } });
    }

    // 顧客の存在確認
    const customer = dataStore.getCustomer(customerId);
    if (!customer) {
      return res.status(404).json({ error: { message: "Customer not found" } });
    }

    // フォローシナリオ生成
    const scenario = createFollowupScenario(customerId, startDateObj);

    // データストアに保存
    dataStore.createScenario(scenario);
    dataStore.updateCustomer(customerId, { followupStatus: "running" });

    // レスポンス
    const response: StartFollowupResponse = {
      scenario: {
        id: scenario.id,
        customerId: scenario.customerId,
        startDate: scenario.startDate.toISOString(),
        status: scenario.status,
        stepsCount: scenario.steps.length,
      },
      steps: scenario.steps.map((step) => ({
        id: step.id,
        dayOffset: step.dayOffset,
        scheduledAt: step.scheduledAt.toISOString(),
        templateKey: step.templateKey,
        status: step.status,
      })),
    };

    return res.status(200).json(response);
  } catch (error) {
    console.error("Error starting followup:", error);
    return res.status(500).json({
      error: { message: "Internal server error" },
    });
  }
}
