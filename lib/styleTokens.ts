// スタイルトークン（全画面で統一）
import { Breakpoint } from "./useWindowWidth";

export const COLORS = {
  bg: "#F7F6F4", // ほんのり暖色の背景（サロン感）
  card: "#FFFFFF",
  border: "#E7E3DE",
  text: "#1F2937",
  muted: "#6B7280",
  primary: "#2F6F68", // 落ち着いたティール
  primary2: "#245B55",
  accent: "#D9C9B8", // ベージュ系アクセント（控えめ）
  infoBg: "#F1F6F5", // プレビューなどの淡い背景
  chipSelf: "#E7F3F1",
  chipEdu: "#F3EFEA",
  chipTicket: "#EEF2F0",
  error: "#DC2626",
  errorBg: "#FEF2F2",
  success: "#059669",
  successBg: "#ECFDF5",
};

export const RADIUS = {
  card: 14,
  button: 12,
  chip: 999,
};

export const SHADOW = {
  card: "0 6px 20px rgba(31,41,55,0.06)", // ふわっと、強すぎ禁止
};

export function getSpacing(bp: Breakpoint) {
  return {
    pagePadding: bp === "mobile" ? 16 : bp === "tablet" ? 22 : 28,
    sectionGap: bp === "mobile" ? 18 : 24,
    cardPadding: bp === "mobile" ? 16 : 22,
    formFieldGap: 14,
    tableCellPadding: bp === "mobile" ? 10 : 12,
  };
}

export function getTypography(bp: Breakpoint) {
  return {
    h1: {
      fontSize: bp === "mobile" ? 26 : bp === "tablet" ? 30 : 34,
      fontWeight: 700 as const,
      lineHeight: 1.2,
    },
    h2: {
      fontSize: 18,
      fontWeight: 700 as const,
      lineHeight: 1.3,
    },
    body: {
      fontSize: bp === "mobile" ? 14 : 15,
      fontWeight: 400 as const,
      lineHeight: 1.6,
    },
    small: {
      fontSize: bp === "mobile" ? 12 : 13,
      fontWeight: 400 as const,
      lineHeight: 1.5,
    },
  };
}

export function getCardStyle(bp: Breakpoint) {
  const spacing = getSpacing(bp);
  return {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.card,
    border: `1px solid ${COLORS.border}`,
    boxShadow: SHADOW.card,
    padding: spacing.cardPadding,
  };
}

export function getButtonStyle(type: "primary" | "secondary", bp: Breakpoint) {
  const base = {
    padding: "10px 16px",
    fontSize: bp === "mobile" ? 14 : 15,
    fontWeight: 500 as const,
    borderRadius: RADIUS.button,
    border: "none",
    cursor: "pointer" as const,
    transition: "all 0.2s",
  };

  if (type === "primary") {
    return {
      ...base,
      backgroundColor: COLORS.primary,
      color: "#FFFFFF",
    };
  } else {
    return {
      ...base,
      backgroundColor: COLORS.card,
      color: COLORS.text,
      border: `1px solid ${COLORS.border}`,
    };
  }
}

export function getChipStyle(category: "selfcare" | "education" | "ticket") {
  const bgColors = {
    selfcare: COLORS.chipSelf,
    education: COLORS.chipEdu,
    ticket: COLORS.chipTicket,
  };

  return {
    display: "inline-block",
    padding: "4px 10px",
    borderRadius: RADIUS.chip,
    fontSize: 12,
    fontWeight: 500 as const,
    backgroundColor: bgColors[category],
    color: COLORS.muted, // テキスト色を薄く
    opacity: 0.9, // 彩度を落とす
  };
}
