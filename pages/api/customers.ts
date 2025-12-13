// GET /api/customers
// 顧客一覧を取得
import type { NextApiRequest, NextApiResponse } from "next";
import { dataStore, initializeTestData } from "@/lib/store";
import { Customer } from "@/types/models";

// 初期化（初回のみ）
let initialized = false;
if (!initialized) {
  initializeTestData();
  initialized = true;
}

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<Customer[] | { error: { message: string } }>
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }

  try {
    const { lineUserId } = req.query;

    // LINE User IDで検索
    if (lineUserId && typeof lineUserId === "string") {
      const customers = dataStore.getAllCustomers();
      const customer = customers.find((c) => c.lineUserId === lineUserId);

      if (customer) {
        return res.status(200).json([customer]);
      } else {
        return res.status(200).json([]);
      }
    }

    // 全顧客を取得
    const customers = dataStore.getAllCustomers();
    return res.status(200).json(customers);
  } catch (error) {
    console.error("Error fetching customers:", error);
    return res.status(500).json({
      error: { message: "Internal server error" },
    });
  }
}
