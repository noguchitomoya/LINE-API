// 配信キャンペーン作成画面
// このシステムは全体配信専用である
// 個別フォロー・施術日起点配信はスコープ外
// キャンペーンは「特定の価値を友だち全員に届ける配信」として設計されている
import { useState, useEffect } from "react";
import { MessageTemplate } from "@/types/models";
import { useWindowWidth, getBreakpoint } from "@/lib/useWindowWidth";
import {
  COLORS,
  getSpacing,
  getTypography,
  getCardStyle,
  getButtonStyle,
  RADIUS,
} from "@/lib/styleTokens";

export default function CreateBroadcast() {
  const width = useWindowWidth();
  const bp = getBreakpoint(width);
  const spacing = getSpacing(bp);
  const typo = getTypography(bp);
  const cardStyle = getCardStyle(bp);

  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [campaignName, setCampaignName] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [isImmediate, setIsImmediate] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // テンプレート一覧取得
  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const response = await fetch("/api/templates");
        if (response.ok) {
          const data = await response.json();
          setTemplates(data);
          if (data.length > 0) {
            setSelectedTemplateId(data[0].id);
          } else {
            setError("テンプレートがありません。先にテンプレートを作成してください。");
          }
        } else {
          setError("テンプレートの取得に失敗しました");
        }
      } catch (err) {
        console.error("Failed to fetch templates:", err);
        setError("テンプレートの取得に失敗しました");
      }
    };
    fetchTemplates();
  }, []);

  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId);

  // 送信
  const handleSubmit = async () => {
    if (!selectedTemplateId) {
      setError("テンプレートを選択してください");
      return;
    }

    if (!isImmediate && !scheduledAt) {
      setError("配信日時を指定してください");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // templateKeyを使用して送信（IDは再初期化で変わる可能性があるため）
      const selectedTemplate = templates.find((t) => t.id === selectedTemplateId);
      if (!selectedTemplate) {
        setError("テンプレートが見つかりません");
        return;
      }

      const requestBody: any = {
        templateKey: selectedTemplate.key, // keyを使用（固定値）
        templateId: selectedTemplateId, // 後方互換性のため残す
      };

      if (campaignName) {
        requestBody.name = campaignName;
      }

      if (!isImmediate && scheduledAt) {
        requestBody.scheduledAt = scheduledAt;
      } else {
        requestBody.scheduledAt = null;
      }

      console.log("Sending request:", requestBody);

      const response = await fetch("/api/broadcasts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();
      console.log("Response:", data);

      if (!response.ok) {
        console.error("Error response:", data);
        // エラーメッセージを詳細に表示
        const errorMessage = data.error?.message || data.error?.details || "Failed to create campaign";
        throw new Error(errorMessage);
      }

      setSuccess(
        isImmediate
          ? "キャンペーンを作成し、即時配信しました"
          : "キャンペーンを作成しました（スケジュール配信）"
      );

      // フォームをリセット
      setTimeout(() => {
        setCampaignName("");
        setScheduledAt("");
        setIsImmediate(true);
        setSelectedTemplateId(templates.length > 0 ? templates[0].id : "");
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  // 日時入力の最小値（現在時刻）
  const getMinDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 1); // 1分後以降
    return now.toISOString().slice(0, 16);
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
    marginBottom: 8,
    ...typo.small,
    fontWeight: 500 as const,
    color: COLORS.text,
  };

  return (
    <div style={{ backgroundColor: COLORS.bg, minHeight: "100vh", padding: spacing.pagePadding }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <h1
          style={{
            margin: `0 0 24px 0`,
            fontSize: 32,
            fontWeight: 700 as const,
            lineHeight: 1.2,
            color: COLORS.text,
          }}
        >
          配信キャンペーン作成
        </h1>

        <div style={{ marginBottom: spacing.sectionGap }}>
          <a
            href="/broadcasts"
            style={{
              ...getButtonStyle("secondary", bp),
              textDecoration: "none",
              display: "inline-block",
            }}
          >
            キャンペーン一覧に戻る
          </a>
        </div>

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
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: bp === "mobile" ? ("wrap" as const) : ("nowrap" as const),
              gap: spacing.formFieldGap,
            }}
          >
            <span>{success}</span>
            <a
              href="/broadcasts"
              style={{
                ...getButtonStyle("primary", bp),
                textDecoration: "none",
                padding: "6px 12px",
                fontSize: typo.small.fontSize,
              }}
            >
              一覧を確認
            </a>
          </div>
        )}

        {/* 近接：テンプレ選択をカード分割 */}
        <div
          style={{
            ...cardStyle,
            marginBottom: spacing.sectionGap,
          }}
        >
          <h3
            style={{
              margin: `0 0 ${spacing.formFieldGap}px 0`,
              ...typo.h2,
              color: COLORS.text,
              paddingBottom: spacing.formFieldGap,
              borderBottom: `1px solid ${COLORS.border}`,
            }}
          >
            テンプレート選択
          </h3>
          {templates.length === 0 ? (
            <div style={{ padding: spacing.sectionGap, textAlign: "center" }}>
              <p style={{ ...typo.body, color: COLORS.muted, margin: `0 0 ${spacing.formFieldGap}px 0` }}>
                テンプレートがありません。
              </p>
              <a
                href="/templates"
                style={{
                  ...getButtonStyle("primary", bp),
                  textDecoration: "none",
                  display: "inline-block",
                }}
              >
                テンプレートを作成する
              </a>
            </div>
          ) : (
            <>
              <label style={labelStyle}>テンプレート:</label>
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                style={inputStyle}
              >
                <option value="">選択してください</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    [{template.category}] {template.name} ({template.key})
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        {/* 近接：プレビューをカード分割 */}
        {selectedTemplate && (
          <div
            style={{
              ...cardStyle,
              marginBottom: spacing.sectionGap,
              backgroundColor: COLORS.infoBg,
            }}
          >
            <h3
              style={{
                margin: `0 0 ${spacing.formFieldGap}px 0`,
                ...typo.h2,
                color: COLORS.text,
                paddingBottom: spacing.formFieldGap,
                borderBottom: `1px solid ${COLORS.border}`,
              }}
            >
              プレビュー
            </h3>
            <div style={{ marginBottom: spacing.formFieldGap }}>
              <div
                style={{
                  marginBottom: 6,
                  ...typo.small,
                  fontWeight: 500 as const,
                  color: COLORS.muted,
                }}
              >
                タイトル:
              </div>
              <div
                style={{
                  padding: spacing.formFieldGap,
                  backgroundColor: COLORS.card,
                  borderRadius: RADIUS.button,
                  ...typo.body,
                  color: COLORS.text,
                  border: `1px solid ${COLORS.border}`,
                }}
              >
                {selectedTemplate.title || "(タイトルなし)"}
              </div>
            </div>
            <div>
              <div
                style={{
                  marginBottom: 6,
                  ...typo.small,
                  fontWeight: 500 as const,
                  color: COLORS.muted,
                }}
              >
                本文:
              </div>
              <div
                style={{
                  padding: spacing.formFieldGap,
                  backgroundColor: COLORS.card,
                  borderRadius: RADIUS.button,
                  ...typo.body,
                  color: COLORS.text,
                  whiteSpace: "pre-wrap" as const,
                  lineHeight: 1.6,
                  border: `1px solid ${COLORS.border}`,
                }}
              >
                {selectedTemplate.body}
              </div>
            </div>
          </div>
        )}

        {/* 近接：配信設定（名前/タイミング）をカード分割 */}
        <div
          style={{
            ...cardStyle,
            marginBottom: spacing.sectionGap,
          }}
        >
          <h3
            style={{
              margin: `0 0 ${spacing.formFieldGap * 1.5}px 0`,
              ...typo.h2,
              color: COLORS.text,
              paddingBottom: spacing.formFieldGap,
              borderBottom: `1px solid ${COLORS.border}`,
            }}
          >
            配信設定
          </h3>
          <div style={{ marginBottom: spacing.formFieldGap * 1.5 }}>
            <label style={labelStyle}>配信名（任意）:</label>
            <input
              type="text"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              style={inputStyle}
              placeholder={
                selectedTemplate
                  ? `例: ${selectedTemplate.category === "selfcare" ? "セルフケア配信｜首" : selectedTemplate.category === "education" ? "知識配信｜拘縮ケア" : "回数券価値配信｜月次"}`
                  : "例: セルフケア配信｜首"
              }
            />
          </div>
          <div
            style={{
              paddingTop: spacing.formFieldGap,
              borderTop: `1px solid ${COLORS.border}`,
            }}
          >
            <label style={labelStyle}>配信タイミング:</label>
            <div style={{ marginBottom: spacing.formFieldGap }}>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  ...typo.body,
                  cursor: "pointer",
                }}
              >
                <input
                  type="radio"
                  checked={isImmediate}
                  onChange={() => setIsImmediate(true)}
                  style={{ marginRight: 8 }}
                />
                今すぐ配信
              </label>
            </div>
            <div>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  ...typo.body,
                  cursor: "pointer",
                  marginBottom: spacing.formFieldGap / 2,
                }}
              >
                <input
                  type="radio"
                  checked={!isImmediate}
                  onChange={() => setIsImmediate(false)}
                  style={{ marginRight: 8 }}
                />
                時間を指定して配信
              </label>
              {!isImmediate && (
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  min={getMinDateTime()}
                  style={{
                    marginLeft: 24,
                    ...inputStyle,
                  }}
                />
              )}
            </div>
          </div>
        </div>

        {/* 近接：実行（配信）をカード分割、コントラスト：最終実行ボタンを1つだけ強調 */}
        <div style={cardStyle}>
          <h3
            style={{
              margin: `0 0 ${spacing.formFieldGap * 1.5}px 0`,
              ...typo.h2,
              color: COLORS.text,
              paddingBottom: spacing.formFieldGap,
              borderBottom: `1px solid ${COLORS.border}`,
            }}
          >
            実行
          </h3>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              onClick={handleSubmit}
              disabled={loading || !selectedTemplateId || (!isImmediate && !scheduledAt)}
              style={{
                ...getButtonStyle("primary", bp),
                padding: "14px 32px",
                fontSize: 18,
                fontWeight: 600 as const,
                cursor:
                  loading || !selectedTemplateId || (!isImmediate && !scheduledAt)
                    ? ("not-allowed" as const)
                    : ("pointer" as const),
                opacity: loading || !selectedTemplateId || (!isImmediate && !scheduledAt) ? 0.6 : 1,
              }}
            >
              {loading ? "送信中..." : isImmediate ? "今すぐ配信" : "スケジュール配信"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
