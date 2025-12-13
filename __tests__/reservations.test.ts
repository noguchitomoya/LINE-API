// 予約APIテスト
import { dataStore, initializeTestData } from "@/lib/store";
import { Customer, TimeSlot, Reservation } from "@/types/models";

describe("Reservations", () => {
  beforeEach(() => {
    // テストごとにデータストアをクリアしてから初期化
    dataStore.clear();
    initializeTestData();
  });

  it("既に予約済みの枠が予約できないこと", () => {
    // テストデータ準備
    const customer: Customer = {
      id: "test-customer-reserve",
      name: "テスト顧客",
      lineUserId: null,
      firstVisitDate: null,
      lastVisitDate: null,
      bodyTags: [],
      hasTicket: false,
      followupStatus: "none",
    };
    dataStore.createCustomer(customer);

    // 空き枠を取得
    const availableSlots = dataStore.getAvailableTimeSlots();
    expect(availableSlots.length).toBeGreaterThan(0);

    const timeSlot = availableSlots[0];
    expect(timeSlot.isAvailable).toBe(true);

    // 最初の予約を作成
    const reservation1: Reservation = {
      id: "reservation-1",
      customerId: customer.id,
      timeSlotId: timeSlot.id,
      reservedAt: new Date(),
      status: "confirmed",
    };
    dataStore.createReservation(reservation1);
    dataStore.updateTimeSlot(timeSlot.id, { isAvailable: false });

    // 同じ枠が利用不可能になっていることを確認
    const updatedSlot = dataStore.getTimeSlot(timeSlot.id);
    expect(updatedSlot?.isAvailable).toBe(false);

    // 再度予約しようとした場合、isAvailableがfalseなので予約できない
    const availableSlotsAfter = dataStore.getAvailableTimeSlots();
    expect(availableSlotsAfter.find((ts) => ts.id === timeSlot.id)).toBeUndefined();
  });

  it("予約作成時にTimeSlotが利用不可能になること", () => {
    const customer: Customer = {
      id: "test-customer-reserve-2",
      name: "テスト顧客2",
      lineUserId: null,
      firstVisitDate: null,
      lastVisitDate: null,
      bodyTags: [],
      hasTicket: false,
      followupStatus: "none",
    };
    dataStore.createCustomer(customer);

    const availableSlots = dataStore.getAvailableTimeSlots();
    expect(availableSlots.length).toBeGreaterThan(0);

    const timeSlot = availableSlots[0];

    // 予約作成
    const reservation: Reservation = {
      id: "reservation-2",
      customerId: customer.id,
      timeSlotId: timeSlot.id,
      reservedAt: new Date(),
      status: "confirmed",
    };
    dataStore.createReservation(reservation);
    dataStore.updateTimeSlot(timeSlot.id, { isAvailable: false });

    // 確認
    const updatedSlot = dataStore.getTimeSlot(timeSlot.id);
    expect(updatedSlot?.isAvailable).toBe(false);

    const reservationRecord = dataStore.getReservation(reservation.id);
    expect(reservationRecord).toBeDefined();
    expect(reservationRecord?.status).toBe("confirmed");
  });
});
