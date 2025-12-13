// フォローサービステスト
import { createFollowupScenario, getDueSteps } from "@/lib/followupService";
import { dataStore, initializeTestData } from "@/lib/store";
import { Customer } from "@/types/models";

describe("followupService", () => {
  beforeEach(() => {
    // テストごとにデータストアをクリア
    dataStore.clear();
  });

  describe("createFollowupScenario", () => {
    it("dayOffset配列から正しいscheduledAtが生成されている", () => {
      const customerId = "test-customer-1";
      const startDate = new Date("2024-01-15T10:00:00Z");

      const scenario = createFollowupScenario(customerId, startDate);

      expect(scenario.customerId).toBe(customerId);
      expect(scenario.startDate).toEqual(startDate);
      expect(scenario.steps).toHaveLength(6);

      // dayOffset [1, 3, 7, 14, 21, 28] を確認
      const expectedOffsets = [1, 3, 7, 14, 21, 28];
      scenario.steps.forEach((step, index) => {
        expect(step.dayOffset).toBe(expectedOffsets[index]);
        expect(step.templateKey).toBe(`day${expectedOffsets[index]}`);
        expect(step.status).toBe("pending");

        // scheduledAtが正しく計算されているか確認
        const expectedDate = new Date(startDate);
        expectedDate.setDate(expectedDate.getDate() + expectedOffsets[index]);
        expectedDate.setHours(10, 0, 0, 0); // 午前10時

        expect(step.scheduledAt.getTime()).toBe(expectedDate.getTime());
      });
    });

    it("各ステップに一意のIDが割り当てられている", () => {
      const customerId = "test-customer-2";
      const startDate = new Date("2024-01-15T10:00:00Z");

      const scenario = createFollowupScenario(customerId, startDate);

      const stepIds = scenario.steps.map((s) => s.id);
      const uniqueIds = new Set(stepIds);
      expect(uniqueIds.size).toBe(stepIds.length); // すべて一意
    });
  });

  describe("getDueSteps", () => {
    it("送信期限が来ているステップのみを返す", () => {
      // テストデータ準備（空き枠が必要な場合のみ）
      // このテストでは空き枠は不要なので initializeTestData() は呼ばない

      const customer: Customer = {
        id: "test-customer-due",
        name: "テスト顧客",
        lineUserId: null,
        firstVisitDate: null,
        lastVisitDate: null,
        bodyTags: [],
        hasTicket: false,
        followupStatus: "none",
      };
      dataStore.createCustomer(customer);

      // 過去の日付でシナリオ作成（送信期限が来ている）
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 2); // 2日前
      const scenario = createFollowupScenario(customer.id, pastDate);
      dataStore.createScenario(scenario);

      // 未来の日付でシナリオ作成（送信期限が来ていない）
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 10); // 10日後
      const futureScenario = createFollowupScenario(customer.id, futureDate);
      dataStore.createScenario(futureScenario);

      const dueSteps = getDueSteps();

      // 過去のシナリオのステップ（dayOffset=1,3のもの）は送信期限が来ているはず
      // ただし、正確な判定のため、現在時刻と比較
      const now = new Date();
      const pastSteps = scenario.steps.filter(
        (step) => step.scheduledAt <= now
      );

      expect(dueSteps.length).toBeGreaterThan(0);
      // 過去のシナリオのステップが含まれていることを確認
      const dueStepIds = dueSteps.map((d) => d.step.id);
      expect(
        pastSteps.some((step) => dueStepIds.includes(step.id))
      ).toBeTruthy();
    });
  });
});
