// データモデル定義

export type FollowupStatus = "none" | "running" | "completed";
export type StepStatus = "pending" | "sent" | "skipped" | "failed";
export type ReservationStatus = "confirmed" | "canceled";

export interface Customer {
  id: string;
  name: string;
  lineUserId: string | null;
  firstVisitDate: Date | null;
  lastVisitDate: Date | null;
  bodyTags: string[];
  hasTicket: boolean;
  followupStatus: FollowupStatus;
}

export interface FollowupScenario {
  id: string;
  customerId: string;
  startDate: Date;
  steps: FollowupStep[];
  status: "running" | "completed";
}

export interface FollowupStep {
  id: string;
  scenarioId: string;
  dayOffset: number;
  scheduledAt: Date;
  templateKey: string;
  sentAt: Date | null;
  status: StepStatus;
}

export interface TimeSlot {
  id: string;
  date: string; // "YYYY-MM-DD"
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm"
  isAvailable: boolean;
}

export interface Reservation {
  id: string;
  customerId: string;
  timeSlotId: string;
  reservedAt: Date;
  status: ReservationStatus;
}

// このシステムは全体配信専用である
// 個別フォロー・施術日起点配信はスコープ外
// テンプレートは目的別に設計されている

export type TemplateCategory = "selfcare" | "education" | "ticket";

export interface MessageTemplate {
  id: string; // UUID
  key: string; // "selfcare_daily_01", "education_koushuku_01" など（day◯は禁止）
  name: string; // 管理用のテンプレート名（例：セルフケア配信｜首、知識配信｜拘縮ケア etc）
  category: TemplateCategory; // 必須：配信目的のカテゴリ
  title: string; // メッセージのタイトル的な文（任意）
  body: string; // 本文。全体配信前提のため、個別情報（顧客名、施術日等）は使わない
  note: string | null; // 管理者向けメモ（このテンプレはいつ使うか、など）
  createdAt: Date;
  updatedAt: Date;
}

export type BroadcastCampaignStatus = "scheduled" | "sent" | "canceled" | "failed";

export interface BroadcastCampaign {
  id: string;
  templateId: string;
  templateKey?: string; // 任意：テンプレートのkey（スナップショット）
  templateName: string; // 必須：送信時点のテンプレート名（スナップショット）
  category: TemplateCategory; // 必須：送信時点のカテゴリ（スナップショット）
  name: string; // 管理用の配信名（例：セルフケア配信｜首 - 2025-01-10）
  scheduledAt: Date | null; // 未来日時ならスケジュール、nullなら即時配信
  sentAt: Date | null;
  status: BroadcastCampaignStatus;
  createdAt: Date; // 必須：キャンペーン作成日時
  payloadSnapshot: {
    title: string;
    body: string;
  }; // 送信時点のテンプレ内容を保存しておくためのスナップショット
}

export interface BroadcastLog {
  id: string;
  campaignId: string;
  sentAt: Date;
  channel: "line-broadcast" | "mock";
  rawResponse: string | null; // 実際のLINE API レスポンスなど（今回はモックなので任意）
}
