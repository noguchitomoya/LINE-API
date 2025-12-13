// テンプレート管理のテスト
import { dataStore } from "@/lib/store";
import { MessageTemplate } from "@/types/models";

describe("MessageTemplate", () => {
  beforeEach(() => {
    dataStore.clear();
  });

  describe("テンプレート作成", () => {
    it("正常に作成されること", () => {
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

      const retrieved = dataStore.getTemplate("template-1");
      expect(retrieved).toBeDefined();
      expect(retrieved?.key).toBe("selfcare_daily_01");
      expect(retrieved?.name).toBe("セルフケア配信｜日常");
      expect(retrieved?.category).toBe("selfcare");
    });

    it("key重複時にエラーになること", () => {
      const now = new Date();
      const template1: MessageTemplate = {
        id: "template-1",
        key: "selfcare_daily_01",
        name: "テンプレート1",
        category: "selfcare",
        title: "タイトル1",
        body: "本文1",
        note: null,
        createdAt: now,
        updatedAt: now,
      };

      const template2: MessageTemplate = {
        id: "template-2",
        key: "selfcare_daily_01", // 同じkey
        name: "テンプレート2",
        category: "selfcare",
        title: "タイトル2",
        body: "本文2",
        note: null,
        createdAt: now,
        updatedAt: now,
      };

      dataStore.createTemplate(template1);

      expect(() => {
        dataStore.createTemplate(template2);
      }).toThrow('Template with key "selfcare_daily_01" already exists');
    });
  });
});
