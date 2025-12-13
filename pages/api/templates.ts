// GET /api/templates - テンプレート一覧取得
// POST /api/templates - テンプレート新規作成
// このシステムは全体配信専用である
// 個別フォロー・施術日起点配信はスコープ外
import type { NextApiRequest, NextApiResponse } from "next";
import { dataStore, initializeTestData } from "@/lib/store";
import { MessageTemplate, TemplateCategory } from "@/types/models";

// 初期化（初回のみ）
let initialized = false;
if (!initialized) {
  initializeTestData();
  initialized = true;
}

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<MessageTemplate[] | MessageTemplate | { error: { message: string } }>
) {
  // GET: テンプレート一覧取得
  if (req.method === "GET") {
    try {
      const templates = dataStore.getAllTemplates();
      return res.status(200).json(templates);
    } catch (error) {
      console.error("Error fetching templates:", error);
      return res.status(500).json({
        error: { message: "Internal server error" },
      });
    }
  }

  // POST: テンプレート新規作成
  // このシステムは全体配信専用である
  // 個別フォロー・施術日起点配信はスコープ外
  if (req.method === "POST") {
    try {
      const { key, name, category, title, body, note }: Partial<MessageTemplate> = req.body;

      // バリデーション
      if (!key || typeof key !== "string") {
        return res.status(400).json({ error: { message: "key is required" } });
      }
      if (!name || typeof name !== "string") {
        return res.status(400).json({ error: { message: "name is required" } });
      }
      if (!category || !["selfcare", "education", "ticket"].includes(category)) {
        return res.status(400).json({ error: { message: "category is required and must be one of: selfcare, education, ticket" } });
      }
      if (!body || typeof body !== "string" || body.trim() === "") {
        return res.status(400).json({ error: { message: "body is required and cannot be empty" } });
      }

      // ガードルール: day◯という命名は禁止
      if (key.match(/^day\d+$/)) {
        return res.status(400).json({
          error: { message: 'Template key cannot start with "day" followed by numbers. This system is for broadcast only, not individual follow-up.' },
        });
      }

      // keyの重複チェック
      if (dataStore.getTemplateByKey(key)) {
        return res.status(409).json({
          error: { message: `Template with key "${key}" already exists` },
        });
      }

      // テンプレート作成
      const now = new Date();
      const template: MessageTemplate = {
        id: `template-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        key: key,
        name: name,
        category: category as TemplateCategory,
        title: title || "",
        body: body,
        note: note || null,
        createdAt: now,
        updatedAt: now,
      };

      dataStore.createTemplate(template);

      return res.status(201).json(template);
    } catch (error) {
      if (error instanceof Error && error.message.includes("already exists")) {
        return res.status(409).json({
          error: { message: error.message },
        });
      }
      console.error("Error creating template:", error);
      return res.status(500).json({
        error: { message: "Internal server error" },
      });
    }
  }

  return res.status(405).json({ error: { message: "Method not allowed" } });
}
