// レスポンシブ用のhooks
import { useState, useEffect } from "react";

export function useWindowWidth() {
  const [width, setWidth] = useState<number>(1024); // デフォルトはdesktop

  useEffect(() => {
    // SSR対応：クライアント側でのみ実行
    if (typeof window === "undefined") return;

    const handleResize = () => {
      setWidth(window.innerWidth);
    };

    // 初回設定
    handleResize();

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return width;
}

export type Breakpoint = "mobile" | "tablet" | "desktop";

export function getBreakpoint(width: number): Breakpoint {
  if (width < 768) return "mobile";
  if (width < 1024) return "tablet";
  return "desktop";
}
