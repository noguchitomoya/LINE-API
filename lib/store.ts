// In-memory データストア
import {
  Customer,
  FollowupScenario,
  TimeSlot,
  Reservation,
  MessageTemplate,
  BroadcastCampaign,
  BroadcastLog,
} from "@/types/models";

// データストア（簡易実装：In-memory配列）
class DataStore {
  private customers: Customer[] = [];
  private scenarios: FollowupScenario[] = [];
  private timeSlots: TimeSlot[] = [];
  private reservations: Reservation[] = [];
  private messageTemplates: MessageTemplate[] = [];
  private broadcastCampaigns: BroadcastCampaign[] = [];
  private broadcastLogs: BroadcastLog[] = [];

  // Customer
  getCustomer(id: string): Customer | undefined {
    return this.customers.find((c) => c.id === id);
  }

  getAllCustomers(): Customer[] {
    return [...this.customers];
  }

  createCustomer(customer: Customer): void {
    this.customers.push(customer);
  }

  updateCustomer(id: string, updates: Partial<Customer>): void {
    const index = this.customers.findIndex((c) => c.id === id);
    if (index !== -1) {
      this.customers[index] = { ...this.customers[index], ...updates };
    }
  }

  // FollowupScenario
  getScenario(id: string): FollowupScenario | undefined {
    return this.scenarios.find((s) => s.id === id);
  }

  getScenariosByCustomerId(customerId: string): FollowupScenario[] {
    return this.scenarios.filter((s) => s.customerId === customerId);
  }

  createScenario(scenario: FollowupScenario): void {
    this.scenarios.push(scenario);
  }

  updateScenario(id: string, updates: Partial<FollowupScenario>): void {
    const index = this.scenarios.findIndex((s) => s.id === id);
    if (index !== -1) {
      this.scenarios[index] = { ...this.scenarios[index], ...updates };
    }
  }

  // FollowupStep（scenario内に含まれる）
  updateStepInScenario(
    scenarioId: string,
    stepId: string,
    updates: Partial<FollowupScenario["steps"][0]>
  ): void {
    const scenario = this.getScenario(scenarioId);
    if (scenario) {
      const stepIndex = scenario.steps.findIndex((s) => s.id === stepId);
      if (stepIndex !== -1) {
        scenario.steps[stepIndex] = {
          ...scenario.steps[stepIndex],
          ...updates,
        };
      }
    }
  }

  getAllPendingSteps(): Array<{ scenario: FollowupScenario; step: FollowupScenario["steps"][0] }> {
    const result: Array<{ scenario: FollowupScenario; step: FollowupScenario["steps"][0] }> = [];
    for (const scenario of this.scenarios) {
      for (const step of scenario.steps) {
        if (step.status === "pending") {
          result.push({ scenario, step });
        }
      }
    }
    return result;
  }

  // TimeSlot
  getTimeSlot(id: string): TimeSlot | undefined {
    return this.timeSlots.find((ts) => ts.id === id);
  }

  getAvailableTimeSlots(): TimeSlot[] {
    return this.timeSlots.filter((ts) => ts.isAvailable);
  }

  getAllTimeSlots(): TimeSlot[] {
    return [...this.timeSlots];
  }

  createTimeSlot(timeSlot: TimeSlot): void {
    this.timeSlots.push(timeSlot);
  }

  updateTimeSlot(id: string, updates: Partial<TimeSlot>): void {
    const index = this.timeSlots.findIndex((ts) => ts.id === id);
    if (index !== -1) {
      this.timeSlots[index] = { ...this.timeSlots[index], ...updates };
    }
  }

  // Reservation
  getReservation(id: string): Reservation | undefined {
    return this.reservations.find((r) => r.id === id);
  }

  getReservationsByCustomerId(customerId: string): Reservation[] {
    return this.reservations.filter((r) => r.customerId === customerId);
  }

  createReservation(reservation: Reservation): void {
    this.reservations.push(reservation);
  }

  updateReservation(id: string, updates: Partial<Reservation>): void {
    const index = this.reservations.findIndex((r) => r.id === id);
    if (index !== -1) {
      this.reservations[index] = { ...this.reservations[index], ...updates };
    }
  }

  // MessageTemplate
  getTemplate(id: string): MessageTemplate | undefined {
    return this.messageTemplates.find((t) => t.id === id);
  }

  getTemplateByKey(key: string): MessageTemplate | undefined {
    return this.messageTemplates.find((t) => t.key === key);
  }

  getAllTemplates(): MessageTemplate[] {
    return [...this.messageTemplates];
  }

  createTemplate(template: MessageTemplate): void {
    // keyの重複チェック
    if (this.messageTemplates.some((t) => t.key === template.key)) {
      throw new Error(`Template with key "${template.key}" already exists`);
    }

    // ガードルール: day◯という命名は禁止（全体配信専用のため）
    if (template.key.match(/^day\d+$/)) {
      throw new Error(`Template key cannot start with "day" followed by numbers. This system is for broadcast only, not individual follow-up.`);
    }

    // categoryは必須
    if (!template.category) {
      throw new Error("Template category is required");
    }

    this.messageTemplates.push(template);
  }

  updateTemplate(id: string, updates: Partial<MessageTemplate>): void {
    const index = this.messageTemplates.findIndex((t) => t.id === id);
    if (index !== -1) {
      // bodyが空でないことを確認
      if (updates.body !== undefined && updates.body.trim() === "") {
        throw new Error("Template body cannot be empty");
      }
      // keyの重複チェック（自分以外）
      if (updates.key && this.messageTemplates.some((t) => t.key === updates.key && t.id !== id)) {
        throw new Error(`Template with key "${updates.key}" already exists`);
      }

      // ガードルール: day◯という命名は禁止
      if (updates.key && updates.key.match(/^day\d+$/)) {
        throw new Error(`Template key cannot start with "day" followed by numbers. This system is for broadcast only, not individual follow-up.`);
      }

      this.messageTemplates[index] = {
        ...this.messageTemplates[index],
        ...updates,
        updatedAt: new Date(),
      };
    }
  }

  deleteTemplate(id: string): void {
    const index = this.messageTemplates.findIndex((t) => t.id === id);
    if (index !== -1) {
      this.messageTemplates.splice(index, 1);
    }
  }

  // BroadcastCampaign
  getCampaign(id: string): BroadcastCampaign | undefined {
    return this.broadcastCampaigns.find((c) => c.id === id);
  }

  getAllCampaigns(): BroadcastCampaign[] {
    // createdAt desc（新しい順）で返す
    return [...this.broadcastCampaigns].sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bTime - aTime; // 降順
    });
  }

  createCampaign(campaign: BroadcastCampaign): void {
    this.broadcastCampaigns.push(campaign);
  }

  updateCampaign(id: string, updates: Partial<BroadcastCampaign>): void {
    const index = this.broadcastCampaigns.findIndex((c) => c.id === id);
    if (index !== -1) {
      this.broadcastCampaigns[index] = { ...this.broadcastCampaigns[index], ...updates };
    }
  }

  getScheduledCampaigns(): BroadcastCampaign[] {
    const now = new Date();
    return this.broadcastCampaigns.filter(
      (c) => c.status === "scheduled" && c.scheduledAt && c.scheduledAt <= now
    );
  }

  // BroadcastLog
  createLog(log: BroadcastLog): void {
    this.broadcastLogs.push(log);
  }

  getLogsByCampaignId(campaignId: string): BroadcastLog[] {
    return this.broadcastLogs.filter((l) => l.campaignId === campaignId);
  }

  // テスト用：全データをクリア
  clear(): void {
    this.customers = [];
    this.scenarios = [];
    this.timeSlots = [];
    this.reservations = [];
    this.messageTemplates = [];
    this.broadcastCampaigns = [];
    this.broadcastLogs = [];
  }
}

// シングルトンインスタンス
export const dataStore = new DataStore();

// 初期データ投入（テスト用）
// 注意: 既存データがある場合は追加される。テストでは clear() を先に呼ぶこと
export function initializeTestData() {
  // 既に存在する場合は追加しない
  if (dataStore.getCustomer("customer-1")) {
    return;
  }

  // サンプル顧客
  const customer1: Customer = {
    id: "customer-1",
    name: "山田花子",
    lineUserId: null,
    firstVisitDate: new Date("2024-01-15"),
    lastVisitDate: new Date("2024-01-15"),
    bodyTags: ["肩こり", "首"],
    hasTicket: false,
    followupStatus: "none",
  };
  dataStore.createCustomer(customer1);

  // サンプル空き枠（既存のものがない場合のみ追加）
  const existingSlots = dataStore.getAllTimeSlots();
  if (existingSlots.length === 0) {
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split("T")[0];

      // 午前枠
      dataStore.createTimeSlot({
        id: `slot-${dateStr}-am`,
        date: dateStr,
        startTime: "10:00",
        endTime: "11:00",
        isAvailable: true,
      });

      // 午後枠
      dataStore.createTimeSlot({
        id: `slot-${dateStr}-pm`,
        date: dateStr,
        startTime: "14:00",
        endTime: "15:00",
        isAvailable: true,
      });
    }
  }

  // サンプルテンプレート（全体配信用・目的別）
  // このシステムは全体配信専用である
  // 個別フォロー・施術日起点配信はスコープ外
  const existingTemplates = dataStore.getAllTemplates();
  if (existingTemplates.length === 0) {
    const now = new Date();
    const sampleTemplates: MessageTemplate[] = [
      {
        id: `template-${Date.now()}-1`,
        key: "selfcare_daily_01",
        name: "セルフケア配信｜日常",
        category: "selfcare",
        title: "毎日のセルフケアで、より美しい自分を",
        body: "日々の生活の中で、少し意識するだけで体の状態を保つことができます。\n\n・首をゆっくり回す\n・肩を上下に動かす\n・深呼吸を意識する\n\nこれらの簡単な動作を、日常に取り入れてみてください。",
        note: "日常的なセルフケアを促す配信",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `template-${Date.now()}-2`,
        key: "selfcare_neck_01",
        name: "セルフケア配信｜首",
        category: "selfcare",
        title: "首のケアで、美しい姿勢を",
        body: "首のケアは、美しい姿勢の基盤です。\n\nデスクワークの合間に、首をゆっくりと回してみてください。左右に傾けたり、前後に動かしたりすることで、首周りの緊張を和らげることができます。",
        note: "首のセルフケアを促す配信",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `template-${Date.now()}-3`,
        key: "education_return_01",
        name: "知識配信｜戻りについて",
        category: "education",
        title: "体の「戻り」について",
        body: "体の状態は、日々変化します。日常のクセや姿勢が再び影響し始めることもありますが、それは自然なことです。\n\n定期的なメンテナンスにより、良い状態を保つことができます。",
        note: "体の戻りについての知識を提供",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `template-${Date.now()}-4`,
        key: "education_koushuku_01",
        name: "知識配信｜拘縮ケア",
        category: "education",
        title: "拘縮ケアの重要性",
        body: "日常のクセや姿勢が再び拘縮を生みやすい時期があります。意識的に良い姿勢を保つことが大切です。\n\nデスクワークの合間にストレッチをしたり、枕の高さを見直したりすることで、より良い状態を保つことができます。",
        note: "拘縮ケアの重要性を伝える配信",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `template-${Date.now()}-5`,
        key: "ticket_value_01",
        name: "回数券価値配信｜基本",
        category: "ticket",
        title: "定期的なメンテナンスの価値",
        body: "理想的な来店周期は1ヶ月に1回です。定期的なメンテナンスにより、体の状態を良い状態に保つことができます。\n\nメンテナンスの意味：\n・日常のクセで生じた拘縮をリセット\n・体の状態を定期的にチェック\n・長期的な健康維持",
        note: "回数券の価値を伝える配信",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `template-${Date.now()}-6`,
        key: "ticket_monthly_01",
        name: "回数券価値配信｜月次",
        category: "ticket",
        title: "1ヶ月のメンテナンスサイクル",
        body: "体の状態はいかがでしょうか？定期的なメンテナンスで、より良い状態を保つことができます。\n\n次回のご予約をご検討いただけますと幸いです。",
        note: "月次メンテナンスを促す配信",
        createdAt: now,
        updatedAt: now,
      },
    ];

    for (const template of sampleTemplates) {
      try {
        dataStore.createTemplate(template);
      } catch (err) {
        // 既に存在する場合はスキップ
        console.warn(`Template ${template.key} already exists`);
      }
    }
  }
}
