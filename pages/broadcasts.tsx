// 配信キャンペーン一覧画面
import { useState, useEffect } from "react";
import { BroadcastCampaign } from "@/types/models";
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

export default function Broadcasts() {
  const width = useWindowWidth();
  const bp = getBreakpoint(width);
  const spacing = getSpacing(bp);
  const typo = getTypography(bp);
  const cardStyle = getCardStyle(bp);

  const [campaigns, setCampaigns] = useState<BroadcastCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // キャンペーン一覧取得
  const fetchCampaigns = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/broadcasts");
      if (!response.ok) {
        throw new Error("Failed to fetch campaigns");
      }
      const data = await response.json();
      setCampaigns(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "scheduled":
        return "スケジュール済み";
      case "sent":
        return "送信済み";
      case "canceled":
        return "キャンセル";
      case "failed":
        return "失敗";
      default:
        return status;
    }
  };

  const getStatusChipStyle = (status: string) => {
    const styles = {
      sent: {
        backgroundColor: COLORS.successBg,
        color: COLORS.success,
      },
      scheduled: {
        backgroundColor: "#FFF8E1",
        color: "#F57C00",
      },
      failed: {
        backgroundColor: COLORS.errorBg,
        color: COLORS.error,
      },
      canceled: {
        backgroundColor: COLORS.bg,
        color: COLORS.muted,
      },
    };
    return {
      display: "inline-block",
      padding: "4px 10px",
      borderRadius: RADIUS.chip,
      ...typo.small,
      fontWeight: 500 as const,
      ...(styles[status as keyof typeof styles] || styles.canceled),
    };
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

        {/* 近接：ページタイトル、アクションを明確にグルーピング */}
        <div
          style={{
            marginBottom: spacing.sectionGap,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: bp === "mobile" ? ("wrap" as const) : ("nowrap" as const),
            gap: spacing.formFieldGap,
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: 32,
              fontWeight: 700 as const,
              lineHeight: 1.2,
              color: COLORS.text,
            }}
          >
            配信キャンペーン一覧
          </h1>
          <a
            href="/broadcasts/create"
            style={{
              ...getButtonStyle("primary", bp),
              textDecoration: "none",
              display: "inline-block",
            }}
          >
            新規キャンペーン作成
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

        {loading ? (
          <div style={{ padding: "40px", textAlign: "center" }}>
            <p style={{ ...typo.body, color: COLORS.muted }}>読み込み中...</p>
          </div>
        ) : campaigns.length === 0 ? (
          <div
            style={{
              ...cardStyle,
              padding: spacing.sectionGap * 2,
              textAlign: "left",
            }}
          >
            <p style={{ ...typo.body, color: COLORS.muted, margin: 0, lineHeight: 1.6 }}>
              まだ配信キャンペーンがありません。テンプレートを選んで配信すると、ここに履歴が表示されます。
            </p>
          </div>
        ) : (
          /* 反復：一覧行の表示ルールをテンプレ一覧と揃える */
          <div
            style={{
              ...cardStyle,
              overflow: "hidden",
              overflowX: "auto" as const,
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse" as const, minWidth: "700px" }}>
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
                    配信名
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
                    テンプレート名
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
                    カテゴリ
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
                    状態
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
                    配信日時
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
                    作成日時
                  </th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((campaign, idx) => {
                  // 配信日時：sentAt > scheduledAt の優先順位
                  const deliveryDateTime = campaign.sentAt
                    ? new Date(campaign.sentAt)
                    : campaign.scheduledAt
                    ? new Date(campaign.scheduledAt)
                    : null;

                  return (
                    <tr
                      key={campaign.id}
                      style={{
                        borderBottom: idx < campaigns.length - 1 ? `1px solid ${COLORS.border}` : "none",
                        transition: "background-color 0.2s",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = COLORS.bg;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "transparent";
                      }}
                    >
                      <td
                        style={{
                          padding: spacing.tableCellPadding,
                          ...typo.body,
                          fontWeight: 500 as const,
                          color: COLORS.text,
                        }}
                      >
                        {campaign.name}
                      </td>
                      <td style={{ padding: spacing.tableCellPadding, ...typo.body, color: COLORS.text }}>
                        {campaign.templateName || "-"}
                      </td>
                      <td style={{ padding: spacing.tableCellPadding }}>
                        <span style={getChipStyle(campaign.category)}>{campaign.category}</span>
                      </td>
                      {/* コントラスト：状態を一目で分かるバッジにする（色は控えめ） */}
                      <td style={{ padding: spacing.tableCellPadding }}>
                        <span style={getStatusChipStyle(campaign.status)}>{getStatusLabel(campaign.status)}</span>
                      </td>
                      <td
                        style={{
                          padding: spacing.tableCellPadding,
                          ...typo.small,
                          color: COLORS.muted,
                          textAlign: "right",
                        }}
                      >
                        {deliveryDateTime ? deliveryDateTime.toLocaleString("ja-JP") : "-"}
                      </td>
                      <td
                        style={{
                          padding: spacing.tableCellPadding,
                          ...typo.small,
                          color: COLORS.muted,
                          textAlign: "right",
                        }}
                      >
                        {campaign.createdAt ? new Date(campaign.createdAt).toLocaleString("ja-JP") : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
