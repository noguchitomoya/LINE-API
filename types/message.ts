import { Customer } from "./models";

export interface MessagePayload {
  title: string;
  body: string;
  actionUrl?: string; // 予約画面へのリンクなど
}

export interface MessageSender {
  sendToCustomer(
    customer: Customer,
    payload: MessagePayload
  ): Promise<void>;
}
