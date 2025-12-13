// フォローシナリオ生成・管理ロジック
import { FollowupScenario, FollowupStep } from "@/types/models";
import { dataStore } from "./store";

// フォローステップの日付オフセット（施術日からの日数）
const FOLLOWUP_DAY_OFFSETS = [1, 3, 7, 14, 21, 28];

// ステップ送信時刻（その日の午前10時）
const STEP_SEND_HOUR = 10;
const STEP_SEND_MINUTE = 0;

/**
 * フォローシナリオを生成する
 * @param customerId 顧客ID
 * @param startDate 施術日（フォロー開始日）
 * @returns 生成されたフォローシナリオ
 */
export function createFollowupScenario(
  customerId: string,
  startDate: Date
): FollowupScenario {
  const scenarioId = `scenario-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  const steps: FollowupStep[] = FOLLOWUP_DAY_OFFSETS.map((dayOffset, index) => {
    const scheduledAt = new Date(startDate);
    scheduledAt.setDate(scheduledAt.getDate() + dayOffset);
    scheduledAt.setHours(STEP_SEND_HOUR, STEP_SEND_MINUTE, 0, 0);

    const templateKey = `day${dayOffset}`;
    const stepId = `${scenarioId}-step-${index + 1}`;

    return {
      id: stepId,
      scenarioId: scenarioId,
      dayOffset: dayOffset,
      scheduledAt: scheduledAt,
      templateKey: templateKey,
      sentAt: null,
      status: "pending",
    };
  });

  const scenario: FollowupScenario = {
    id: scenarioId,
    customerId: customerId,
    startDate: startDate,
    steps: steps,
    status: "running",
  };

  return scenario;
}

/**
 * 送信期限が来ているステップを取得する
 * @returns 送信対象のステップ一覧
 */
export function getDueSteps(): Array<{
  scenario: FollowupScenario;
  step: FollowupStep;
}> {
  const now = new Date();
  const allPending = dataStore.getAllPendingSteps();

  return allPending.filter(({ step }) => {
    return step.scheduledAt <= now;
  });
}
