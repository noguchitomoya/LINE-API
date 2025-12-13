// PUT /api/templates/:id - テンプレート更新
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
  res: NextApiResponse<MessageTemplate | { error: { message: string } }>
) {
  if (req.method !== "PUT") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }

  try {
    const { id } = req.query;
    if (!id || typeof id !== "string") {
      return res.status(400).json({ error: { message: "Template ID is required" } });
    }

    // テンプレートの存在確認
    const existingTemplate = dataStore.getTemplate(id);
    if (!existingTemplate) {
      return res.status(404).json({ error: { message: "Template not found" } });
    }

    const { name, category, title, body, note }: Partial<MessageTemplate> = req.body;

    // バリデーション: bodyを空にするのは禁止
    if (body !== undefined && (body === null || body.trim() === "")) {
      return res.status(400).json({
        error: { message: "body cannot be empty" },
      });
    }

    // ガードルール: day◯という命名は禁止（keyの更新時）
    // 注意: keyの更新は通常行わないが、念のためチェック

    // 更新
    const updates: Partial<MessageTemplate> = {};
    if (name !== undefined) updates.name = name;
    if (category !== undefined) {
      if (!["selfcare", "education", "ticket"].includes(category)) {
        return res.status(400).json({
          error: { message: "category must be one of: selfcare, education, ticket" },
        });
      }
      updates.category = category as TemplateCategory;
    }
    if (title !== undefined) updates.title = title;
    if (body !== undefined) updates.body = body;
    if (note !== undefined) updates.note = note;

    dataStore.updateTemplate(id, updates);

    const updatedTemplate = dataStore.getTemplate(id);
    return res.status(200).json(updatedTemplate!);
  } catch (error) {
    if (error instanceof Error && error.message.includes("already exists")) {
      return res.status(409).json({
        error: { message: error.message },
      });
    }
    if (error instanceof Error && error.message.includes("cannot be empty")) {
      return res.status(400).json({
        error: { message: error.message },
      });
    }
    console.error("Error updating template:", error);
    return res.status(500).json({
      error: { message: "Internal server error" },
    });
  }
}
