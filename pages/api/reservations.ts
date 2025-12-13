// POST /api/reservations
// 顧客が空き枠を予約する
import type { NextApiRequest, NextApiResponse } from "next";
import { dataStore, initializeTestData } from "@/lib/store";
import { Reservation } from "@/types/models";

// 初期化（初回のみ）
let initialized = false;
if (!initialized) {
  initializeTestData();
  initialized = true;
}

interface CreateReservationRequest {
  customerId: string;
  timeSlotId: string;
}

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<Reservation | { error: { message: string } }>
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }

  try {
    const { customerId, timeSlotId }: CreateReservationRequest = req.body;

    // バリデーション
    if (!customerId || typeof customerId !== "string") {
      return res.status(400).json({ error: { message: "customerId is required" } });
    }

    if (!timeSlotId || typeof timeSlotId !== "string") {
      return res.status(400).json({ error: { message: "timeSlotId is required" } });
    }

    // 顧客の存在確認
    const customer = dataStore.getCustomer(customerId);
    if (!customer) {
      return res.status(404).json({ error: { message: "Customer not found" } });
    }

    // 空き枠の存在確認
    const timeSlot = dataStore.getTimeSlot(timeSlotId);
    if (!timeSlot) {
      return res.status(404).json({ error: { message: "TimeSlot not found" } });
    }

    // 空き枠が利用可能か確認
    if (!timeSlot.isAvailable) {
      return res.status(409).json({
        error: { message: "TimeSlot is not available" },
      });
    }

    // 予約作成
    const reservationId = `reservation-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const reservation: Reservation = {
      id: reservationId,
      customerId: customerId,
      timeSlotId: timeSlotId,
      reservedAt: new Date(),
      status: "confirmed",
    };

    dataStore.createReservation(reservation);

    // 空き枠を予約済みに更新
    dataStore.updateTimeSlot(timeSlotId, { isAvailable: false });

    return res.status(200).json(reservation);
  } catch (error) {
    console.error("Error creating reservation:", error);
    return res.status(500).json({
      error: { message: "Internal server error" },
    });
  }
}
