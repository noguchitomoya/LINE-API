// send-due APIテスト
import { dataStore, initializeTestData } from "@/lib/store";
import { getDueSteps, createFollowupScenario } from "@/lib/followupService";
import { getTemplate, generateMessage } from "@/lib/messageTemplates";
import { Customer } from "@/types/models";

// モック（jest.mockはインポートの前に記述する必要がある）
jest.mock("@/lib/messageSender", () => ({
  messageSender: {
    sendToCustomer: jest.fn().mockResolvedValue(undefined),
  },
}));

// モック後にインポート
import { messageSender } from "@/lib/messageSender";

describe("send-due", () => {
  beforeEach(() => {
    // テストごとにデータストアをクリア
    dataStore.clear();
    initializeTestData();
    jest.clearAllMocks();
  });

  it("対象ステップだけを送信し、statusをsentに更新すること", async () => {
    // テストデータ準備
    const customer: Customer = {
      id: "test-customer-send",
      name: "テスト顧客",
      lineUserId: null,
      firstVisitDate: null,
      lastVisitDate: null,
      bodyTags: [],
      hasTicket: false,
      followupStatus: "none",
    };
    dataStore.createCustomer(customer);

    // 過去の日付でシナリオ作成
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 5); // 5日前
    const scenario = createFollowupScenario(customer.id, pastDate);
    dataStore.createScenario(scenario);

    // 送信期限が来ているステップを取得
    const dueSteps = getDueSteps();
    expect(dueSteps.length).toBeGreaterThan(0);

    // 送信処理をシミュレート
    for (const { scenario: s, step } of dueSteps) {
      const customerData = dataStore.getCustomer(s.customerId);
      if (!customerData) continue;

      const template = getTemplate(step.templateKey);
      if (!template) continue;

      const messagePayload = generateMessage(template, customerData);
      await messageSender.sendToCustomer(customerData, messagePayload);

      // ステップを送信済みに更新
      dataStore.updateStepInScenario(s.id, step.id, {
        status: "sent",
        sentAt: new Date(),
      });
    }

    // 確認: 送信されたステップのstatusが"sent"になっている
    const updatedScenario = dataStore.getScenario(scenario.id);
    expect(updatedScenario).toBeDefined();

    const sentSteps = updatedScenario!.steps.filter((s) => s.status === "sent");
    expect(sentSteps.length).toBeGreaterThan(0);

    // 確認: messageSenderが呼ばれた回数
    expect(messageSender.sendToCustomer).toHaveBeenCalledTimes(dueSteps.length);
  });

  it("送信期限が来ていないステップは送信されないこと", () => {
    const customer: Customer = {
      id: "test-customer-future",
      name: "テスト顧客未来",
      lineUserId: null,
      firstVisitDate: null,
      lastVisitDate: null,
      bodyTags: [],
      hasTicket: false,
      followupStatus: "none",
    };
    dataStore.createCustomer(customer);

    // 未来の日付でシナリオ作成
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10); // 10日後
    const scenario = createFollowupScenario(customer.id, futureDate);
    dataStore.createScenario(scenario);

    // 送信期限が来ているステップを取得
    const dueSteps = getDueSteps();

    // 未来のシナリオのステップは含まれないはず
    const futureStepIds = scenario.steps.map((s: any) => s.id);
    const dueStepIds = dueSteps.map((d) => d.step.id);
    const hasFutureStep = futureStepIds.some((id: string) =>
      dueStepIds.includes(id)
    );

    expect(hasFutureStep).toBe(false);
  });
});
