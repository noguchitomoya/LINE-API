// 予約画面（顧客用想定）
// パス: /reserve?customerId=xxx
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { TimeSlot } from "@/types/models";

export default function Reserve() {
  const router = useRouter();
  const { customerId } = router.query;
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [reserving, setReserving] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 空き枠取得
  useEffect(() => {
    if (!customerId || typeof customerId !== "string") {
      return;
    }

    const fetchTimeSlots = async () => {
      try {
        const response = await fetch("/api/timeslots");
        if (!response.ok) {
          throw new Error("Failed to fetch timeslots");
        }
        const data = await response.json();
        setTimeSlots(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };

    fetchTimeSlots();
  }, [customerId]);

  // 予約処理
  const handleReserve = async (timeSlotId: string) => {
    if (!customerId || typeof customerId !== "string") {
      setError("顧客IDが指定されていません");
      return;
    }

    setReserving(timeSlotId);
    setMessage(null);
    setError(null);

    try {
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerId,
          timeSlotId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || "Failed to create reservation");
      }

      setMessage("予約が完了しました");
      // 空き枠リストを更新（予約済みを除外）
      setTimeSlots((prev) => prev.filter((ts) => ts.id !== timeSlotId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setReserving(null);
    }
  };

  if (!customerId) {
    return (
      <div style={{ padding: "20px" }}>
        <p>顧客IDが指定されていません。</p>
        <p>URLに customerId パラメータを含めてください。</p>
        <p>例: /reserve?customerId=customer-1</p>
      </div>
    );
  }

  // セキュリティ注意: 実運用では customerId をURLに含めるのではなく、
  // トークンなどで保護する必要があることをコードコメントで明記
  // TODO: 認証・認可の実装が必要

  return (
    <div style={{ padding: "20px", maxWidth: "800px", margin: "0 auto" }}>
      <h1>予約画面</h1>
      <p>顧客ID: {customerId}</p>

      {message && (
        <div style={{ marginBottom: "15px", padding: "10px", backgroundColor: "#e8f5e9" }}>
          {message}
        </div>
      )}

      {error && (
        <div style={{ marginBottom: "15px", padding: "10px", backgroundColor: "#ffebee", color: "#c62828" }}>
          エラー: {error}
        </div>
      )}

      {loading ? (
        <p>読み込み中...</p>
      ) : timeSlots.length === 0 ? (
        <p>現在予約可能な空き枠がありません。</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "20px" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #ccc" }}>
              <th style={{ padding: "10px", textAlign: "left" }}>日付</th>
              <th style={{ padding: "10px", textAlign: "left" }}>時間</th>
              <th style={{ padding: "10px", textAlign: "left" }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {timeSlots.map((slot) => (
              <tr key={slot.id} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: "10px" }}>{slot.date}</td>
                <td style={{ padding: "10px" }}>
                  {slot.startTime} - {slot.endTime}
                </td>
                <td style={{ padding: "10px" }}>
                  <button
                    onClick={() => handleReserve(slot.id)}
                    disabled={reserving === slot.id || !slot.isAvailable}
                    style={{
                      padding: "5px 15px",
                      cursor: reserving === slot.id ? "not-allowed" : "pointer",
                    }}
                  >
                    {reserving === slot.id ? "予約中..." : "この時間を予約する"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
