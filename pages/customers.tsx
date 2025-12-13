// 顧客一覧画面
import { useState, useEffect } from "react";
import { Customer } from "@/types/models";

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchLineUserId, setSearchLineUserId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [createLineUserId, setCreateLineUserId] = useState("");
  const [createName, setCreateName] = useState("");
  const [creating, setCreating] = useState(false);

  // 顧客一覧取得
  const fetchCustomers = async (lineUserId?: string) => {
    setLoading(true);
    setError(null);

    try {
      const url = lineUserId
        ? `/api/customers?lineUserId=${encodeURIComponent(lineUserId)}`
        : "/api/customers";

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Failed to fetch customers");
      }
      const data = await response.json();
      setCustomers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleSearch = () => {
    if (searchLineUserId.trim()) {
      fetchCustomers(searchLineUserId.trim());
    } else {
      fetchCustomers();
    }
  };

  // 顧客を手動で作成（一括登録対応）
  const handleCreateCustomer = async () => {
    if (!createLineUserId.trim()) {
      setError("LINE User IDを入力してください");
      return;
    }

    setCreating(true);
    setError(null);

    try {
      // 複数行のLINE User IDを処理（一括登録）
      const lineUserIds = createLineUserId
        .split("\n")
        .map((id) => id.trim())
        .filter((id) => id.length > 0);

      if (lineUserIds.length === 0) {
        setError("有効なLINE User IDを入力してください");
        setCreating(false);
        return;
      }

      // 一括登録APIを呼び出し
      const response = await fetch("/api/register-all-friends", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          lineUserIds: lineUserIds,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || "Failed to register customers");
      }

      // 顧客一覧を更新
      await fetchCustomers();
      setCreateLineUserId("");
      setCreateName("");

      // 結果を表示
      const message = `登録完了: ${data.registeredCount}件登録、${data.skippedCount}件スキップ${data.errors.length > 0 ? `、${data.errors.length}件エラー` : ""}`;
      alert(message);

      if (data.errors.length > 0) {
        console.error("登録エラー:", data.errors);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div style={{ padding: "20px", maxWidth: "1000px", margin: "0 auto" }}>
      <h1>顧客一覧</h1>

      {/* 一括登録フォーム */}
      <div style={{ marginBottom: "20px", padding: "15px", backgroundColor: "#fff3e0", borderRadius: "5px" }}>
        <h2>既存の友だちを一括登録</h2>
        <p style={{ fontSize: "14px", color: "#666", marginBottom: "10px" }}>
          LINE Developers Consoleの「Webhookイベント」から取得したLINE User IDを複数入力して、一括で顧客として登録できます。
          <br />
          各行に1つのLINE User IDを入力してください。
        </p>
        <textarea
          value={createLineUserId}
          onChange={(e) => setCreateLineUserId(e.target.value)}
          placeholder={`U1234567890abcdef1234567890abcdef\nU0987654321fedcba0987654321fedcba\n...`}
          rows={5}
          style={{ width: "100%", padding: "8px", marginBottom: "10px", fontFamily: "monospace", fontSize: "12px" }}
        />
        <button
          onClick={handleCreateCustomer}
          disabled={creating || !createLineUserId.trim()}
          style={{
            padding: "8px 20px",
            cursor: creating || !createLineUserId.trim() ? "not-allowed" : "pointer",
            backgroundColor: creating || !createLineUserId.trim() ? "#ccc" : "#ff9800",
            color: "white",
            border: "none",
            borderRadius: "4px",
          }}
        >
          {creating ? "登録中..." : "一括登録"}
        </button>
        <div style={{ fontSize: "12px", color: "#666", marginTop: "10px" }}>
          <p style={{ margin: "0 0 5px 0" }}>
            <strong>LINE User IDの取得方法:</strong>
          </p>
          <ol style={{ margin: "5px 0", paddingLeft: "20px", lineHeight: "1.6" }}>
            <li>LINE Developers Consoleにログイン</li>
            <li>チャネルを選択 → 「Messaging API設定」タブを開く</li>
            <li>「Webhookイベント」セクションで、イベントタイプ「follow」を探す</li>
            <li>イベントをクリック → JSONデータから <code>source.userId</code> をコピー</li>
          </ol>
          <p style={{ margin: "5px 0 0 0", fontSize: "11px", color: "#999" }}>
            詳細は <code>GET_LINE_USER_ID.md</code> を参照してください。
          </p>
        </div>
      </div>

      {/* 個別登録フォーム */}
      <div style={{ marginBottom: "20px", padding: "15px", backgroundColor: "#e3f2fd", borderRadius: "5px" }}>
        <h2>既存の友だちを個別で登録</h2>
        <p style={{ fontSize: "14px", color: "#666", marginBottom: "10px" }}>
          既に友だち追加されているLINE User IDを入力して、顧客として登録できます。
        </p>
        <div style={{ display: "flex", gap: "10px", marginBottom: "10px", flexWrap: "wrap" }}>
          <input
            type="text"
            value={createLineUserId}
            onChange={(e) => setCreateLineUserId(e.target.value)}
            placeholder="LINE User ID（例: U1234567890abcdef...）"
            style={{ flex: 1, minWidth: "200px", padding: "8px" }}
          />
          <input
            type="text"
            value={createName}
            onChange={(e) => setCreateName(e.target.value)}
            placeholder="名前（オプション）"
            style={{ flex: 1, minWidth: "150px", padding: "8px" }}
          />
          <button
            onClick={handleCreateCustomer}
            disabled={creating || !createLineUserId.trim()}
            style={{
              padding: "8px 20px",
              cursor: creating || !createLineUserId.trim() ? "not-allowed" : "pointer",
              backgroundColor: creating || !createLineUserId.trim() ? "#ccc" : "#2196f3",
              color: "white",
              border: "none",
              borderRadius: "4px",
            }}
          >
            {creating ? "登録中..." : "顧客を登録"}
          </button>
        </div>
        <p style={{ fontSize: "12px", color: "#666", margin: 0 }}>
          LINE User IDは、LINE Developers Consoleの「Messaging API」→「Webhookイベント」から確認できます。
        </p>
      </div>

      {/* 検索フォーム */}
      <div style={{ marginBottom: "20px", padding: "15px", backgroundColor: "#f5f5f5", borderRadius: "5px" }}>
        <h2>LINE User IDで検索</h2>
        <div style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
          <input
            type="text"
            value={searchLineUserId}
            onChange={(e) => setSearchLineUserId(e.target.value)}
            placeholder="LINE User IDを入力"
            style={{ flex: 1, padding: "8px" }}
          />
          <button
            onClick={handleSearch}
            style={{ padding: "8px 20px", cursor: "pointer" }}
          >
            検索
          </button>
          <button
            onClick={() => {
              setSearchLineUserId("");
              fetchCustomers();
            }}
            style={{ padding: "8px 20px", cursor: "pointer" }}
          >
            全件表示
          </button>
        </div>
        <p style={{ fontSize: "14px", color: "#666", margin: 0 }}>
          LINE User IDは、LINEで友だち追加した際にWebhookで取得されます。
          <br />
          サーバーのログを確認するか、LINE Developers ConsoleのWebhookイベントから確認できます。
        </p>
      </div>

      {error && (
        <div style={{ marginBottom: "15px", padding: "10px", backgroundColor: "#ffebee", color: "#c62828" }}>
          エラー: {error}
        </div>
      )}

      {loading ? (
        <p>読み込み中...</p>
      ) : customers.length === 0 ? (
        <p>顧客が見つかりませんでした。</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "20px" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #ccc", backgroundColor: "#f5f5f5" }}>
              <th style={{ padding: "10px", textAlign: "left" }}>顧客ID</th>
              <th style={{ padding: "10px", textAlign: "left" }}>名前</th>
              <th style={{ padding: "10px", textAlign: "left" }}>LINE User ID</th>
              <th style={{ padding: "10px", textAlign: "left" }}>フォロー状態</th>
              <th style={{ padding: "10px", textAlign: "left" }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer.id} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: "10px" }}>
                  <code style={{ backgroundColor: "#f5f5f5", padding: "2px 6px", borderRadius: "3px" }}>
                    {customer.id}
                  </code>
                </td>
                <td style={{ padding: "10px" }}>{customer.name}</td>
                <td style={{ padding: "10px" }}>
                  {customer.lineUserId ? (
                    <code style={{ backgroundColor: "#e3f2fd", padding: "2px 6px", borderRadius: "3px", fontSize: "12px" }}>
                      {customer.lineUserId.substring(0, 20)}...
                    </code>
                  ) : (
                    <span style={{ color: "#999" }}>未設定</span>
                  )}
                </td>
                <td style={{ padding: "10px" }}>
                  <span
                    style={{
                      padding: "4px 8px",
                      borderRadius: "3px",
                      fontSize: "12px",
                      backgroundColor:
                        customer.followupStatus === "running"
                          ? "#e8f5e9"
                          : customer.followupStatus === "completed"
                          ? "#fff3e0"
                          : "#f5f5f5",
                      color:
                        customer.followupStatus === "running"
                          ? "#2e7d32"
                          : customer.followupStatus === "completed"
                          ? "#e65100"
                          : "#666",
                    }}
                  >
                    {customer.followupStatus === "running"
                      ? "実行中"
                      : customer.followupStatus === "completed"
                      ? "完了"
                      : "未開始"}
                  </span>
                </td>
                <td style={{ padding: "10px" }}>
                  <a
                    href={`/?customerId=${customer.id}`}
                    style={{
                      padding: "5px 10px",
                      backgroundColor: "#2196f3",
                      color: "white",
                      textDecoration: "none",
                      borderRadius: "3px",
                      fontSize: "12px",
                    }}
                  >
                    フォロー開始
                  </a>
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
            <strong>LINE User IDの取得方法：</strong>
            <ul>
              <li>LINEで友だち追加した後、サーバーのログ（ターミナル）を確認</li>
              <li>LINE Developers Consoleの「Messaging API」→「Webhookイベント」から確認</li>
              <li>上記の検索フォームでLINE User IDを入力して検索</li>
            </ul>
          </li>
          <li>
            <strong>顧客IDの確認：</strong>
            <ul>
              <li>上記の表の「顧客ID」列を確認</li>
              <li>「フォロー開始」ボタンをクリックすると、フォロー開始画面に遷移します</li>
            </ul>
          </li>
          <li>
            <strong>LINE User IDが未設定の場合：</strong>
            <ul>
              <li>LINEで友だち追加してもらう</li>
              <li>または、Webhookでメッセージを送ってもらう</li>
              <li>自動的にLINE User IDが設定されます</li>
            </ul>
          </li>
        </ol>
      </div>
    </div>
  );
}
