// 一斉配信用の型定義

export interface BroadcastPayload {
  title: string;
  body: string;
}

export interface BroadcastSender {
  sendToAllFriends(payload: BroadcastPayload): Promise<void>;
}
