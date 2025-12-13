// トップページ
// このシステムは全体配信専用である
// 個別フォロー・施術日起点配信はスコープ外
// フォロー開始機能は削除され、全体配信キャンペーン管理に統一された
import Link from "next/link";
import { useWindowWidth, getBreakpoint } from "@/lib/useWindowWidth";
import { COLORS, getSpacing, getTypography, getCardStyle, SHADOW, RADIUS } from "@/lib/styleTokens";

export default function Home() {
  const width = useWindowWidth();
  const bp = getBreakpoint(width);
  const spacing = getSpacing(bp);
  const typo = getTypography(bp);
  const cardStyle = getCardStyle(bp);

  return (
    <div style={{ backgroundColor: COLORS.bg, minHeight: "100vh", padding: spacing.pagePadding }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        {/* 近接：タイトル/説明を1グループ化 */}
        <div style={{ marginBottom: 32 }}>
          <h1
            style={{
              margin: "0 0 12px 0",
              fontSize: 32,
              fontWeight: 700 as const,
              lineHeight: 1.2,
              color: COLORS.text,
            }}
          >
            LINE 一斉配信システム
          </h1>
          <p
            style={{
              margin: "0",
              fontSize: 14,
              fontWeight: 400 as const,
              lineHeight: 1.6,
              color: COLORS.muted,
            }}
          >
            友だち全員に一斉配信するメッセージを作成・管理・送信できます。
          </p>
        </div>

        {/* 反復：カードの同一サイズ・同一余白・同一角丸・同一影 */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: bp === "mobile" ? "1fr" : "repeat(2, 1fr)",
            gap: bp === "mobile" ? spacing.sectionGap + 2 : spacing.sectionGap,
          }}
        >
          <Link
            href="/templates"
            style={{
              ...cardStyle,
              textDecoration: "none",
              display: "block",
              position: "relative",
              paddingLeft: spacing.cardPadding + 4,
              borderLeft: `4px solid ${COLORS.primary}`,
              cursor: "pointer",
              transition: "box-shadow 0.25s ease, transform 0.25s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 10px 28px rgba(31,41,55,0.10)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = SHADOW.card;
            }}
            onFocus={(e) => {
              e.currentTarget.style.outline = "none";
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 10px 28px rgba(31,41,55,0.10)";
            }}
            onBlur={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = SHADOW.card;
            }}
            onMouseDown={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
            }}
            onMouseUp={(e) => {
              e.currentTarget.style.transform = "translateY(-2px)";
            }}
          >
            {/* コントラスト：見出し（大）→補足（小）の2段で統一 */}
            <h2
              style={{
                margin: "0 0 8px 0",
                ...typo.h2,
                color: COLORS.text,
                pointerEvents: "none",
              }}
            >
              テンプレート管理
            </h2>
            <p
              style={{
                margin: "0",
                ...typo.body,
                color: COLORS.muted,
                pointerEvents: "none",
              }}
            >
              メッセージテンプレートの作成・編集
            </p>
          </Link>

          <Link
            href="/broadcasts"
            style={{
              ...cardStyle,
              textDecoration: "none",
              display: "block",
              position: "relative",
              paddingLeft: spacing.cardPadding + 4,
              borderLeft: `4px solid ${COLORS.accent}`,
              cursor: "pointer",
              transition: "box-shadow 0.25s ease, transform 0.25s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 10px 28px rgba(31,41,55,0.10)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = SHADOW.card;
            }}
            onFocus={(e) => {
              e.currentTarget.style.outline = "none";
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 10px 28px rgba(31,41,55,0.10)";
            }}
            onBlur={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = SHADOW.card;
            }}
            onMouseDown={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
            }}
            onMouseUp={(e) => {
              e.currentTarget.style.transform = "translateY(-2px)";
            }}
          >
            {/* コントラスト：見出し（大）→補足（小）の2段で統一 */}
            <h2
              style={{
                margin: "0 0 8px 0",
                ...typo.h2,
                color: COLORS.text,
                pointerEvents: "none",
              }}
            >
              配信キャンペーン
            </h2>
            <p
              style={{
                margin: "0",
                ...typo.body,
                color: COLORS.muted,
                pointerEvents: "none",
              }}
            >
              一斉配信キャンペーンの作成・管理
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}
