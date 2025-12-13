// メッセージテンプレート定義
// 注意: このファイルは個別フォロー用のテンプレート定義です
// 全体配信システムでは使用されていませんが、後方互換性のため残しています
import { MessageTemplate, Customer, TemplateCategory } from "@/types/models";
import { MessagePayload } from "@/types/message";

// テンプレート定義（個別フォロー用 - 全体配信では使用しない）
const templates: MessageTemplate[] = [
  {
    id: "legacy-day1",
    key: "day1",
    name: "施術翌日フォロー（レガシー）",
    category: "selfcare" as TemplateCategory,
    title: "本日はご来店ありがとうございました",
    body: "{{customerName}}様、本日はご来店いただきありがとうございました。\n\n施術後は、ほぐれた部分が定着していく大切な時期です。今日は無理をせず、ゆっくりとお過ごしください。\n\n変化を感じるポイント：\n- 肩の可動域が広がっているか\n- 首の回転がスムーズになっているか\n\n{{nextVisitHint}}",
    note: "レガシーテンプレート（個別フォロー用）",
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: "legacy-day3",
    key: "day3",
    name: "3日後フォロー（レガシー）",
    category: "selfcare" as TemplateCategory,
    title: "施術から3日が経ちました",
    body: "{{customerName}}様、施術から3日が経ちました。\n\nこの時期は、ほぐれた部分が定着していく段階です。体が新しい状態に慣れようとしているため、少し違和感を感じることもあるかもしれませんが、それは正常な反応です。\n\n注意点：\n- 無理な姿勢を長時間続けない\n- 急激な運動は控える\n\n{{nextVisitHint}}",
    note: "レガシーテンプレート（個別フォロー用）",
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: "legacy-day7",
    key: "day7",
    name: "1週間フォロー（レガシー）",
    category: "selfcare" as TemplateCategory,
    title: "1週間が経ちました",
    body: "{{customerName}}様、施術から1週間が経ちました。\n\nこの時期は、体の戻りが少し出やすいタイミングです。日常のクセや姿勢が再び影響し始める頃でもあります。\n\n軽いセルフケア：\n- 首をゆっくり回す\n- 肩を上下に動かす\n- 深呼吸を意識する\n\n{{nextVisitHint}}",
    note: "レガシーテンプレート（個別フォロー用）",
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: "legacy-day14",
    key: "day14",
    name: "2週間フォロー（レガシー）",
    category: "selfcare" as TemplateCategory,
    title: "2週間が経ちました",
    body: "{{customerName}}様、施術から2週間が経ちました。\n\n日常のクセや姿勢が再び拘縮を生みやすい時期です。意識的に良い姿勢を保つことが大切です。\n\n生活習慣のアドバイス：\n- デスクワークの合間にストレッチを\n- 枕の高さを見直す\n- 同じ姿勢を長時間続けない\n\n{{nextVisitHint}}",
    note: "レガシーテンプレート（個別フォロー用）",
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: "legacy-day21",
    key: "day21",
    name: "3週間フォロー（レガシー）",
    category: "ticket" as TemplateCategory,
    title: "3週間が経ちました",
    body: "{{customerName}}様、施術から3週間が経ちました。\n\n理想的な来店周期は1ヶ月に1回です。定期的なメンテナンスにより、体の状態を良い状態に保つことができます。\n\nメンテナンスの意味：\n- 日常のクセで生じた拘縮をリセット\n- 体の状態を定期的にチェック\n- 長期的な健康維持\n\n{{nextVisitHint}}",
    note: "レガシーテンプレート（個別フォロー用）",
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: "legacy-day28",
    key: "day28",
    name: "1ヶ月フォロー（レガシー）",
    category: "ticket" as TemplateCategory,
    title: "1ヶ月が経ちました",
    body: "{{customerName}}様、施術から1ヶ月が経ちました。\n\n体の状態はいかがでしょうか？定期的なメンテナンスで、より良い状態を保つことができます。\n\n次回のご予約をご検討いただけますと幸いです。空き枠をご確認いただけます。\n\n{{nextVisitHint}}",
    note: "レガシーテンプレート（個別フォロー用）",
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

// テンプレート取得
export function getTemplate(key: string): MessageTemplate | undefined {
  return templates.find((t) => t.key === key);
}

// メッセージ生成（プレースホルダー置換）
export function generateMessage(
  template: MessageTemplate,
  customer: Customer,
  baseUrl?: string
): MessagePayload {
  let body = template.body;
  let actionUrl: string | undefined;

  // プレースホルダー置換
  body = body.replace(/{{customerName}}/g, customer.name);

  // 予約導線のURL生成
  if (baseUrl) {
    actionUrl = `${baseUrl}/reserve?customerId=${customer.id}`;
  }

  // {{nextVisitHint}} の置換
  if (body.includes("{{nextVisitHint}}")) {
    if (actionUrl) {
      body = body.replace(
        /{{nextVisitHint}}/g,
        `\n\n空き枠を確認する: ${actionUrl}`
      );
    } else {
      body = body.replace(/{{nextVisitHint}}/g, "");
    }
  }

  // bodyTags の活用（必要に応じて）
  if (customer.bodyTags.length > 0) {
    // タグに応じたカスタマイズは必要に応じて追加
  }

  return {
    title: template.title,
    body: body,
    actionUrl: actionUrl,
  };
}
