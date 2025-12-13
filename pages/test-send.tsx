// テスト用メッセージ送信画面
import { useState, useEffect } from "react";
import { Customer } from "@/types/models";

export default function TestSend() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [message, setMessage] = useState("テストメッセージです。");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // 顧客一覧取得
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const response = await fetch("/api/customers");
        if (response.ok) {
          const data = await response.json();
          setCustomers(data);
          if (data.length > 0 && !selectedCustomerId) {
            setSelectedCustomerId(data[0].id);
          }
        }
      } catch (err) {
        console.error("Failed to fetch customers:", err);
      }
    };
    fetchCustomers();
  }, []);

  const handleSend = async () => {
    if (!selectedCustomerId) {
      setError("顧客を選択してください");
      return;
    }

    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const response = await fetch("/api/test-send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerId: selectedCustomerId,
          message: message,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || "Failed to send message");
      }

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  return (
    <div style={{ padding: "20px", maxWidth: "800px", margin: "0 auto" }}>
      <h1>テストメッセージ送信</h1>
      <p style={{ fontSize: "14px", color: "#666", marginBottom: "20px" }}>
        実際のLINEアカウントにメッセージを送信してテストできます。
      </p>

      {/* 顧客選択 */}
      <div style={{ marginBottom: "20px", padding: "15px", backgroundColor: "#f5f5f5", borderRadius: "5px" }}>
        <label style={{ display: "block", marginBottom: "10px", fontWeight: "bold" }}>
          送信先顧客:
        </label>
        <select
          value={selectedCustomerId}
          onChange={(e) => setSelectedCustomerId(e.target.value)}
          style={{ width: "100%", padding: "8px" }}
        >
          <option value="">選択してください</option>
          {customers.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name} ({customer.id})
              {customer.lineUserId ? ` - LINE ID: ${customer.lineUserId.substring(0, 20)}...` : " - LINE User ID未設定"}
            </option>
          ))}
        </select>
        {selectedCustomer && (
          <div style={{ marginTop: "10px", fontSize: "12px", color: "#666" }}>
            <p>顧客ID: <code>{selectedCustomer.id}</code></p>
            <p>名前: {selectedCustomer.name}</p>
            <p>
              LINE User ID:{" "}
              {selectedCustomer.lineUserId ? (
                <code style={{ backgroundColor: "#e3f2fd", padding: "2px 6px", borderRadius: "3px" }}>
                  {selectedCustomer.lineUserId}
                </code>
              ) : (
                <span style={{ color: "#c62828" }}>未設定（メッセージ送信できません）</span>
              )}
            </p>
          </div>
        )}
      </div>

      {/* メッセージ入力 */}
      <div style={{ marginBottom: "20px", padding: "15px", backgroundColor: "#f5f5f5", borderRadius: "5px" }}>
        <label style={{ display: "block", marginBottom: "10px", fontWeight: "bold" }}>
          メッセージ:
        </label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          style={{ width: "100%", padding: "8px" }}
          placeholder="送信するメッセージを入力してください"
        />
      </div>

      {/* 送信ボタン */}
      <button
        onClick={handleSend}
        disabled={loading || !selectedCustomerId || !selectedCustomer?.lineUserId}
        style={{
          padding: "10px 20px",
          fontSize: "16px",
          cursor: loading || !selectedCustomerId || !selectedCustomer?.lineUserId ? "not-allowed" : "pointer",
          backgroundColor: loading || !selectedCustomerId || !selectedCustomer?.lineUserId ? "#ccc" : "#2196f3",
          color: "white",
          border: "none",
          borderRadius: "4px",
        }}
      >
        {loading ? "送信中..." : "メッセージを送信"}
      </button>

      {/* 結果表示 */}
      {result && (
        <div style={{ marginTop: "20px", padding: "15px", backgroundColor: result.success ? "#e8f5e9" : "#ffebee", borderRadius: "5px" }}>
          <h3 style={{ marginTop: 0 }}>{result.success ? "✓ 送信成功" : "✗ 送信失敗"}</h3>
          <p>{result.message}</p>
          {result.details && (
            <pre style={{ backgroundColor: "#fff", padding: "10px", borderRadius: "3px", overflow: "auto", fontSize: "12px" }}>
              {JSON.stringify(result.details, null, 2)}
            </pre>
          )}
          {result.error && (
            <div style={{ marginTop: "10px", padding: "10px", backgroundColor: "#fff", borderRadius: "3px" }}>
              <strong>エラー:</strong> {result.error}
            </div>
          )}
        </div>
      )}

      {error && (
        <div style={{ marginTop: "20px", padding: "15px", backgroundColor: "#ffebee", color: "#c62828", borderRadius: "5px" }}>
          <strong>エラー:</strong> {error}
        </div>
      )}

      {/* 注意事項 */}
      <div style={{ marginTop: "30px", padding: "15px", backgroundColor: "#fff3e0", borderRadius: "5px" }}>
        <h2>注意事項</h2>
        <ul style={{ lineHeight: "1.8" }}>
          <li>
            <strong>LINE User IDが設定されている必要があります</strong>
            <ul>
              <li>顧客一覧画面で確認できます</li>
              <li>未設定の場合は、友だち追加やメッセージ送信で自動設定されます</li>
            </ul>
          </li>
          <li>
            <strong>環境変数の確認</strong>
            <ul>
              <li><code>LINE_CHANNEL_ACCESS_TOKEN</code> が設定されている必要があります</li>
              <li>サーバーを再起動して環境変数を読み込んでください</li>
            </ul>
          </li>
          <li>
            <strong>エラーが発生した場合</strong>
            <ul>
              <li>サーバーのログ（ターミナル）を確認してください</li>
              <li>詳細なエラー情報が表示されます</li>
            </ul>
          </li>
        </ul>
      </div>
    </div>
  );
}
