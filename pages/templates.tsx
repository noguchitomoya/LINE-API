// テンプレート一覧・編集画面
// このシステムは全体配信専用である
// 個別フォロー・施術日起点配信はスコープ外
// テンプレートは目的別に設計されている
import { useState, useEffect } from "react";
import { MessageTemplate, TemplateCategory } from "@/types/models";
import { useWindowWidth, getBreakpoint } from "@/lib/useWindowWidth";
import {
  COLORS,
  getSpacing,
  getTypography,
  getCardStyle,
  getButtonStyle,
  getChipStyle,
  RADIUS,
} from "@/lib/styleTokens";

export default function Templates() {
  const width = useWindowWidth();
  const bp = getBreakpoint(width);
  const spacing = getSpacing(bp);
  const typo = getTypography(bp);
  const cardStyle = getCardStyle(bp);

  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<MessageTemplate | null>(null);
  const [formData, setFormData] = useState({
    key: "",
    name: "",
    category: "selfcare" as TemplateCategory,
    title: "",
    body: "",
    note: "",
  });
  const [isCreating, setIsCreating] = useState(false);

  // テンプレート一覧取得
  const fetchTemplates = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/templates");
      if (!response.ok) {
        throw new Error("Failed to fetch templates");
      }
      const data = await response.json();
      setTemplates(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  // 新規作成フォームを開く
  const handleNewTemplate = () => {
    setEditingTemplate(null);
    setFormData({
      key: "",
      name: "",
      category: "selfcare" as TemplateCategory,
      title: "",
      body: "",
      note: "",
    });
    setIsCreating(true);
  };

  // 編集フォームを開く
  const handleEdit = (template: MessageTemplate) => {
    setEditingTemplate(template);
    setFormData({
      key: template.key,
      name: template.name,
      category: template.category,
      title: template.title,
      body: template.body,
      note: template.note || "",
    });
    setIsCreating(false);
  };

  // 保存
  const handleSave = async () => {
    setError(null);
    setSuccess(null);

    // バリデーション
    if (!formData.key.trim()) {
      setError("Keyは必須です");
      return;
    }
    if (!formData.name.trim()) {
      setError("Nameは必須です");
      return;
    }
    if (!formData.body.trim()) {
      setError("Bodyは必須です");
      return;
    }

    try {
      if (isCreating) {
        // 新規作成
        const response = await fetch("/api/templates", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            key: formData.key,
            name: formData.name,
            category: formData.category,
            title: formData.title,
            body: formData.body,
            note: formData.note || null,
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error?.message || "Failed to create template");
        }
      } else if (editingTemplate) {
        // 更新
        const response = await fetch(`/api/templates/${editingTemplate.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: formData.name,
            category: formData.category,
            title: formData.title,
            body: formData.body,
            note: formData.note || null,
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error?.message || "Failed to update template");
        }
      }

      // 一覧を再取得
      await fetchTemplates();
      setEditingTemplate(null);
      setIsCreating(false);
      setSuccess(isCreating ? "テンプレートを作成しました" : "テンプレートを更新しました");
      setFormData({
        key: "",
        name: "",
        category: "selfcare" as TemplateCategory,
        title: "",
        body: "",
        note: "",
      });

      // 3秒後に成功メッセージを消す
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "10px 12px",
    fontSize: typo.body.fontSize,
    border: `1px solid ${COLORS.border}`,
    borderRadius: RADIUS.button,
    fontFamily: "inherit",
    color: COLORS.text,
  };

  const labelStyle = {
    display: "block",
    marginBottom: 6,
    ...typo.small,
    fontWeight: 500 as const,
    color: COLORS.text,
  };

  return (
    <div style={{ backgroundColor: COLORS.bg, minHeight: "100vh", padding: spacing.pagePadding }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        {/* ナビゲーション */}
        <div style={{ marginBottom: spacing.sectionGap }}>
          <a
            href="/"
            style={{
              ...getButtonStyle("secondary", bp),
              textDecoration: "none",
              display: "inline-block",
            }}
          >
            ← トップに戻る
          </a>
        </div>

        <h1
          style={{
            margin: `0 0 24px 0`,
            fontSize: 32,
            fontWeight: 700 as const,
            lineHeight: 1.2,
            color: COLORS.text,
          }}
        >
          メッセージテンプレート管理
        </h1>

        {error && (
          <div
            style={{
              marginBottom: spacing.sectionGap,
              padding: "12px 16px",
              backgroundColor: COLORS.errorBg,
              color: COLORS.error,
              borderRadius: RADIUS.button,
              ...typo.small,
            }}
          >
            エラー: {error}
          </div>
        )}

        {success && (
          <div
            style={{
              marginBottom: spacing.sectionGap,
              padding: "12px 16px",
              backgroundColor: COLORS.successBg,
              color: COLORS.success,
              borderRadius: RADIUS.button,
              ...typo.small,
            }}
          >
            {success}
          </div>
        )}

        {/* 近接：フォームをカード1枚にまとめ、内部をセクション分割 */}
        <div
          style={{
            ...cardStyle,
            marginBottom: spacing.sectionGap * 2,
          }}
        >
          <h2
            style={{
              margin: `0 0 ${spacing.formFieldGap * 1.5}px 0`,
              ...typo.h2,
              color: COLORS.text,
              paddingBottom: spacing.formFieldGap,
              borderBottom: `1px solid ${COLORS.border}`,
            }}
          >
            {isCreating ? "新規テンプレート作成" : editingTemplate ? "テンプレート編集" : "テンプレート操作"}
          </h2>
          {isCreating || editingTemplate ? (
            <div>
              {/* 近接：関連項目（Key/Category/Name）をブロック化 */}
              <div style={{ marginBottom: spacing.sectionGap }}>
                <div style={{ marginBottom: spacing.formFieldGap }}>
                  <label style={labelStyle}>Key {isCreating ? "" : "(編集不可)"}</label>
                  <input
                    type="text"
                    value={formData.key}
                    onChange={(e) => setFormData({ ...formData, key: e.target.value })}
                    disabled={!isCreating}
                    style={{
                      ...inputStyle,
                      backgroundColor: !isCreating ? COLORS.bg : COLORS.card,
                    }}
                    placeholder="selfcare_daily_01, education_koushuku_01 など（day◯は禁止）"
                  />
                </div>
                <div style={{ marginBottom: spacing.formFieldGap }}>
                  <label style={labelStyle}>Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as TemplateCategory })}
                    style={inputStyle}
                  >
                    <option value="selfcare">selfcare（セルフケア）</option>
                    <option value="education">education（知識）</option>
                    <option value="ticket">ticket（回数券価値）</option>
                  </select>
                </div>
                <div style={{ marginBottom: spacing.formFieldGap }}>
                  <label style={labelStyle}>Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={inputStyle}
                    placeholder="セルフケア配信｜首"
                  />
                </div>
              </div>

              {/* 近接：関連項目（Title/Body）をブロック化 */}
              <div
                style={{
                  marginBottom: spacing.sectionGap,
                  paddingTop: spacing.formFieldGap,
                  borderTop: `1px solid ${COLORS.border}`,
                }}
              >
                <div style={{ marginBottom: spacing.formFieldGap }}>
                  <label style={labelStyle}>Title</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    style={inputStyle}
                    placeholder="メッセージのタイトル"
                  />
                </div>
                <div style={{ marginBottom: spacing.formFieldGap }}>
                  <label style={labelStyle}>Body</label>
                  <textarea
                    value={formData.body}
                    onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                    rows={10}
                    style={{
                      ...inputStyle,
                      lineHeight: 1.6,
                      resize: "vertical" as const,
                    }}
                    placeholder="メッセージ本文"
                  />
                </div>
              </div>

              {/* 近接：関連項目（Note/Actions）をブロック化 */}
              <div
                style={{
                  marginBottom: spacing.sectionGap,
                  paddingTop: spacing.formFieldGap,
                  borderTop: `1px solid ${COLORS.border}`,
                }}
              >
                <div style={{ marginBottom: spacing.formFieldGap * 1.5 }}>
                  <label style={labelStyle}>Note (オプション)</label>
                  <textarea
                    value={formData.note}
                    onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                    rows={3}
                    style={{
                      ...inputStyle,
                      lineHeight: 1.6,
                      resize: "vertical" as const,
                    }}
                    placeholder="管理者向けメモ"
                  />
                </div>
                {/* コントラスト：Primary（保存）/Secondary（キャンセル）を明確に */}
                <div
                  style={{
                    display: "flex",
                    gap: spacing.formFieldGap,
                    flexDirection: bp === "mobile" ? ("column" as const) : ("row" as const),
                  }}
                >
                  <button onClick={handleSave} style={getButtonStyle("primary", bp)}>
                    保存
                  </button>
                  <button
                    onClick={() => {
                      setEditingTemplate(null);
                      setIsCreating(false);
                      setFormData({
                        key: "",
                        name: "",
                        category: "selfcare" as TemplateCategory,
                        title: "",
                        body: "",
                        note: "",
                      });
                    }}
                    style={getButtonStyle("secondary", bp)}
                  >
                    キャンセル
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button onClick={handleNewTemplate} style={getButtonStyle("primary", bp)}>
                新規テンプレート作成
              </button>
            </div>
          )}
        </div>

        {/* テンプレート一覧 */}
        <div>
          <h2
            style={{
              margin: `0 0 ${spacing.formFieldGap * 1.5}px 0`,
              ...typo.h2,
              color: COLORS.text,
            }}
          >
            テンプレート一覧
          </h2>
          {loading ? (
            <div style={{ padding: "40px", textAlign: "center" }}>
              <p style={{ ...typo.body, color: COLORS.muted }}>読み込み中...</p>
            </div>
          ) : templates.length === 0 ? (
            <div
              style={{
                ...cardStyle,
                padding: spacing.sectionGap * 2,
                textAlign: "left",
              }}
            >
              <p style={{ ...typo.body, color: COLORS.muted, margin: 0 }}>
                テンプレートがありません。「新規テンプレート作成」ボタンからテンプレートを作成してください。
              </p>
            </div>
          ) : (
            <div
              style={{
                ...cardStyle,
                overflow: "hidden",
                overflowX: "auto" as const,
              }}
            >
              <table style={{ width: "100%", borderCollapse: "collapse" as const, minWidth: "600px" }}>
                {/* コントラスト：テーブルヘッダを太字＋淡い背景で区切る */}
                <thead>
                  <tr style={{ backgroundColor: COLORS.border, borderBottom: `2px solid ${COLORS.border}` }}>
                    <th
                      style={{
                        padding: spacing.tableCellPadding,
                        textAlign: "left",
                        ...typo.small,
                        fontWeight: 600 as const,
                        color: COLORS.text,
                      }}
                    >
                      Key
                    </th>
                    <th
                      style={{
                        padding: spacing.tableCellPadding,
                        textAlign: "left",
                        ...typo.small,
                        fontWeight: 600 as const,
                        color: COLORS.text,
                      }}
                    >
                      Category
                    </th>
                    <th
                      style={{
                        padding: spacing.tableCellPadding,
                        textAlign: "left",
                        ...typo.small,
                        fontWeight: 600 as const,
                        color: COLORS.text,
                      }}
                    >
                      Name
                    </th>
                    <th
                      style={{
                        padding: spacing.tableCellPadding,
                        textAlign: "left",
                        ...typo.small,
                        fontWeight: 600 as const,
                        color: COLORS.text,
                      }}
                    >
                      Title
                    </th>
                    <th
                      style={{
                        padding: spacing.tableCellPadding,
                        textAlign: "right",
                        ...typo.small,
                        fontWeight: 600 as const,
                        color: COLORS.text,
                      }}
                    >
                      Updated At
                    </th>
                    <th
                      style={{
                        padding: spacing.tableCellPadding,
                        textAlign: "right",
                        ...typo.small,
                        fontWeight: 600 as const,
                        color: COLORS.text,
                        width: "100px",
                      }}
                    >
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {templates.map((template, idx) => (
                    <tr
                      key={template.id}
                      style={{
                        borderBottom: idx < templates.length - 1 ? `1px solid ${COLORS.border}` : "none",
                        transition: "background-color 0.2s",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = COLORS.bg;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "transparent";
                      }}
                    >
                      {/* コントラスト：Keyは等幅フォントor小さめ（脇役） */}
                      <td style={{ padding: spacing.tableCellPadding }}>
                        <code
                          style={{
                            fontFamily: "monospace",
                            fontSize: 11,
                            color: COLORS.muted,
                            backgroundColor: "#F5F5F5",
                            padding: "2px 6px",
                            borderRadius: 4,
                            opacity: 0.7,
                          }}
                        >
                          {template.key}
                        </code>
                      </td>
                      <td style={{ padding: spacing.tableCellPadding }}>
                        <span style={getChipStyle(template.category)}>{template.category}</span>
                      </td>
                      {/* コントラスト：Nameを主役に（太字・大きめ） */}
                      <td
                        style={{
                          padding: spacing.tableCellPadding,
                          fontSize: typo.body.fontSize,
                          fontWeight: 600 as const,
                          color: COLORS.text,
                        }}
                      >
                        {template.name}
                      </td>
                      <td style={{ padding: spacing.tableCellPadding, ...typo.small, color: COLORS.muted }}>
                        {template.title}
                      </td>
                      {/* 整列：UpdatedAtは右揃え */}
                      <td
                        style={{
                          padding: spacing.tableCellPadding,
                          ...typo.small,
                          color: COLORS.muted,
                          textAlign: "right",
                        }}
                      >
                        {new Date(template.updatedAt).toLocaleString("ja-JP")}
                      </td>
                      {/* 整列：編集ボタン列は固定幅で右端揃え */}
                      <td style={{ padding: spacing.tableCellPadding, textAlign: "right" }}>
                        <button
                          onClick={() => handleEdit(template)}
                          style={{
                            ...getButtonStyle("secondary", bp),
                            padding: "6px 12px",
                            fontSize: typo.small.fontSize,
                          }}
                        >
                          編集
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
