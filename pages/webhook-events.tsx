// Webhookイベント一覧画面
import { useState, useEffect } from "react";

interface WebhookEvent {
  timestamp: string;
  type: string;
  lineUserId: string | null;
  data: any;
}

export default function WebhookEvents() {
  const [events, setEvents] = useState<WebhookEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>("all");

  // イベント一覧取得
  const fetchEvents = async () => {
    setLoading(true);
    setError(null);

    try {
      const url = filterType === "all"
        ? "/api/webhook-events"
        : `/api/webhook-events?type=${filterType}`;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Failed to fetch events");
      }
      const data = await response.json();
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
    // 5秒ごとに自動更新
    const interval = setInterval(fetchEvents, 5000);
    return () => clearInterval(interval);
  }, [filterType]);

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString("ja-JP");
  };

  const getEventTypeLabel = (type: string) => {
    switch (type) {
      case "follow":
        return "友だち追加";
      case "message":
        return "メッセージ";
      default:
        return type;
    }
  };

  return (
    <div style={{ padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
      <h1>Webhookイベント一覧</h1>
      <p style={{ fontSize: "14px", color: "#666", marginBottom: "20px" }}>
        受信したWebhookイベントの一覧です。友だち追加やメッセージ受信が確認できます。
        <br />
        <strong>注意:</strong> サーバー再起動でログは消えます。最新100件のみ保持されます。
      </p>

      {/* フィルター */}
      <div style={{ marginBottom: "20px", padding: "15px", backgroundColor: "#f5f5f5", borderRadius: "5px" }}>
        <label style={{ marginRight: "10px" }}>
          イベントタイプ:
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            style={{ marginLeft: "5px", padding: "5px" }}
          >
            <option value="all">すべて</option>
            <option value="follow">友だち追加</option>
            <option value="message">メッセージ</option>
          </select>
        </label>
        <button
          onClick={fetchEvents}
          style={{ marginLeft: "10px", padding: "5px 15px", cursor: "pointer" }}
        >
          更新
        </button>
      </div>

      {error && (
        <div style={{ marginBottom: "15px", padding: "10px", backgroundColor: "#ffebee", color: "#c62828" }}>
          エラー: {error}
        </div>
      )}

      {loading ? (
        <p>読み込み中...</p>
      ) : events.length === 0 ? (
        <div style={{ padding: "20px", backgroundColor: "#fff3e0", borderRadius: "5px" }}>
          <p>イベントがありません。</p>
          <p style={{ marginTop: "10px", fontSize: "14px" }}>
            友だち追加やメッセージ送信を行うと、ここにイベントが表示されます。
          </p>
        </div>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "20px" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #ccc", backgroundColor: "#f5f5f5" }}>
              <th style={{ padding: "10px", textAlign: "left" }}>日時</th>
              <th style={{ padding: "10px", textAlign: "left" }}>イベントタイプ</th>
              <th style={{ padding: "10px", textAlign: "left" }}>LINE User ID</th>
              <th style={{ padding: "10px", textAlign: "left" }}>詳細</th>
            </tr>
          </thead>
          <tbody>
            {events.map((event, index) => (
              <tr key={index} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: "10px", fontSize: "12px" }}>
                  {formatDate(event.timestamp)}
                </td>
                <td style={{ padding: "10px" }}>
                  <span
                    style={{
                      padding: "4px 8px",
                      borderRadius: "3px",
                      fontSize: "12px",
                      backgroundColor:
                        event.type === "follow"
                          ? "#e8f5e9"
                          : event.type === "message"
                          ? "#e3f2fd"
                          : "#f5f5f5",
                      color:
                        event.type === "follow"
                          ? "#2e7d32"
                          : event.type === "message"
                          ? "#1976d2"
                          : "#666",
                    }}
                  >
                    {getEventTypeLabel(event.type)}
                  </span>
                </td>
                <td style={{ padding: "10px" }}>
                  {event.lineUserId ? (
                    <code
                      style={{
                        backgroundColor: "#f5f5f5",
                        padding: "2px 6px",
                        borderRadius: "3px",
                        fontSize: "11px",
                      }}
                    >
                      {event.lineUserId.substring(0, 20)}...
                    </code>
                  ) : (
                    <span style={{ color: "#999" }}>なし</span>
                  )}
                </td>
                <td style={{ padding: "10px", fontSize: "12px" }}>
                  {event.type === "message" && event.data?.text && (
                    <span>「{event.data.text}」</span>
                  )}
                  {event.type === "follow" && (
                    <span style={{ color: "#2e7d32" }}>友だち追加されました</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div style={{ marginTop: "30px", padding: "15px", backgroundColor: "#e3f2fd", borderRadius: "5px" }}>
        <h2>使い方</h2>
        <ol style={{ lineHeight: "1.8" }}>
          <li>
            <strong>友だち追加の確認:</strong>
            <ul>
              <li>イベントタイプで「友だち追加」を選択</li>
              <li>LINE User IDをコピー</li>
              <li>顧客一覧画面で一括登録</li>
            </ul>
          </li>
          <li>
            <strong>自動更新:</strong>
            <ul>
              <li>5秒ごとに自動的に更新されます</li>
              <li>「更新」ボタンで手動更新も可能</li>
            </ul>
          </li>
          <li>
            <strong>注意:</strong>
            <ul>
              <li>サーバー再起動でログは消えます</li>
              <li>最新100件のみ保持されます</li>
            </ul>
          </li>
        </ol>
      </div>
    </div>
  );
}
