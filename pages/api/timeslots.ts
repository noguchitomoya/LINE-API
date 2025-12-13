// GET /api/timeslots
// 現在予約可能な空き枠一覧を返す
import type { NextApiRequest, NextApiResponse } from "next";
import { dataStore, initializeTestData } from "@/lib/store";
import { TimeSlot } from "@/types/models";

// 初期化（初回のみ）
let initialized = false;
if (!initialized) {
  initializeTestData();
  initialized = true;
}

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<TimeSlot[] | { error: { message: string } }>
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }

  try {
    // クエリパラメータ（オプション）
    const { dateFrom, dateTo } = req.query;

    let timeSlots = dataStore.getAvailableTimeSlots();

    // 日付フィルタリング（オプション）
    if (dateFrom && typeof dateFrom === "string") {
      timeSlots = timeSlots.filter((ts) => ts.date >= dateFrom);
    }
    if (dateTo && typeof dateTo === "string") {
      timeSlots = timeSlots.filter((ts) => ts.date <= dateTo);
    }

    // 日付順でソート
    timeSlots.sort((a, b) => {
      if (a.date !== b.date) {
        return a.date.localeCompare(b.date);
      }
      return a.startTime.localeCompare(b.startTime);
    });

    return res.status(200).json(timeSlots);
  } catch (error) {
    console.error("Error fetching timeslots:", error);
    return res.status(500).json({
      error: { message: "Internal server error" },
    });
  }
}
