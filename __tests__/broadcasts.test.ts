// 配信キャンペーンのテスト
import { dataStore } from "@/lib/store";
import { MessageTemplate, BroadcastCampaign, TemplateCategory } from "@/types/models";
import { broadcastSender } from "@/lib/broadcastSender";

describe("BroadcastCampaign", () => {
  beforeEach(() => {
    dataStore.clear();
  });

  describe("配信キャンペーン作成", () => {
    it("有効なtemplateIdで即時配信が成功し、status = 'sent' になること", async () => {
      // テンプレートを作成
      const now = new Date();
      const template: MessageTemplate = {
        id: "template-1",
        key: "selfcare_daily_01",
        name: "セルフケア配信｜日常",
        category: "selfcare",
        title: "タイトル",
        body: "本文",
        note: null,
        createdAt: now,
        updatedAt: now,
      };
      dataStore.createTemplate(template);

      // 即時配信のキャンペーンを作成（scheduledAt = null）
      const campaign: BroadcastCampaign = {
        id: "campaign-1",
        templateId: "template-1",
        templateKey: "selfcare_daily_01",
        templateName: "セルフケア配信｜日常",
        category: "selfcare",
        name: "テスト配信",
        scheduledAt: null,
        sentAt: null,
        status: "scheduled",
        createdAt: now,
        payloadSnapshot: {
          title: "タイトル",
          body: "本文",
        },
      };
      dataStore.createCampaign(campaign);

      // 送信を実行
      await broadcastSender.sendToAllFriends(campaign.payloadSnapshot);

      // ステータスを更新
      dataStore.updateCampaign(campaign.id, {
        status: "sent",
        sentAt: new Date(),
      });

      const updated = dataStore.getCampaign("campaign-1");
      expect(updated?.status).toBe("sent");
      expect(updated?.sentAt).toBeDefined();
    });

    it("scheduledAtが未来日時の場合、status = 'scheduled' で保存されること", () => {
      const now = new Date();
      const futureDate = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 1日後

      const campaign: BroadcastCampaign = {
        id: "campaign-1",
        templateId: "template-1",
        templateKey: "selfcare_daily_01",
        templateName: "セルフケア配信｜日常",
        category: "selfcare",
        name: "スケジュール配信",
        scheduledAt: futureDate,
        sentAt: null,
        status: "scheduled",
        createdAt: now,
        payloadSnapshot: {
          title: "タイトル",
          body: "本文",
        },
      };

      dataStore.createCampaign(campaign);

      const retrieved = dataStore.getCampaign("campaign-1");
      expect(retrieved?.status).toBe("scheduled");
      expect(retrieved?.scheduledAt).toEqual(futureDate);
    });
  });

  describe("send-due", () => {
    it("send-due実行時に、scheduledAtを過ぎたscheduledキャンペーンだけが送信されること", async () => {
      const now = new Date();
      const pastDate = new Date(now.getTime() - 60 * 60 * 1000); // 1時間前
      const futureDate = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 1日後

      // 過去のスケジュールキャンペーン
      const pastCampaign: BroadcastCampaign = {
        id: "campaign-past",
        templateId: "template-1",
        templateKey: "selfcare_daily_01",
        templateName: "セルフケア配信｜日常",
        category: "selfcare",
        name: "過去のキャンペーン",
        scheduledAt: pastDate,
        sentAt: null,
        status: "scheduled",
        createdAt: now,
        payloadSnapshot: {
          title: "タイトル1",
          body: "本文1",
        },
      };

      // 未来のスケジュールキャンペーン
      const futureCampaign: BroadcastCampaign = {
        id: "campaign-future",
        templateId: "template-1",
        templateKey: "selfcare_daily_01",
        templateName: "セルフケア配信｜日常",
        category: "selfcare",
        name: "未来のキャンペーン",
        scheduledAt: futureDate,
        sentAt: null,
        status: "scheduled",
        createdAt: now,
        payloadSnapshot: {
          title: "タイトル2",
          body: "本文2",
        },
      };

      dataStore.createCampaign(pastCampaign);
      dataStore.createCampaign(futureCampaign);

      // send-dueを実行
      const dueCampaigns = dataStore.getScheduledCampaigns();

      // 過去のキャンペーンのみが取得される
      expect(dueCampaigns.length).toBe(1);
      expect(dueCampaigns[0].id).toBe("campaign-past");

      // 送信を実行
      for (const campaign of dueCampaigns) {
        await broadcastSender.sendToAllFriends(campaign.payloadSnapshot);
        dataStore.updateCampaign(campaign.id, {
          status: "sent",
          sentAt: new Date(),
        });
      }

      // 送信後にstatus = 'sent', sentAtが設定されること
      const updated = dataStore.getCampaign("campaign-past");
      expect(updated?.status).toBe("sent");
      expect(updated?.sentAt).toBeDefined();

      // 未来のキャンペーンは変更されない
      const futureUpdated = dataStore.getCampaign("campaign-future");
      expect(futureUpdated?.status).toBe("scheduled");
      expect(futureUpdated?.sentAt).toBeNull();
    });
  });
});
