import { z } from "zod";

export interface ChatMessage {
  id: string;
  sender: "buyer" | "seller";
  body: string;
  createdAt: string;
}

export const messageBodySchema = z.string().trim().min(1, "پیام خالی است.").max(1000, "پیام حداکثر ۱۰۰۰ نویسه است.");

export function createChatThreadId(buyerId: string, sellerId: string, itemId: string) {
  return [buyerId, sellerId, itemId].join(":");
}

export function addChatMessage(messages: ChatMessage[], message: ChatMessage) {
  return [...messages, message].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function countUnreadMessages(messages: ChatMessage[], viewer: ChatMessage["sender"]) {
  return messages.filter((message) => message.sender !== viewer).length;
}

/** Only the two participants of a thread may read or post in it. */
export function canAccessThread(thread: { buyerId: string; sellerId: string }, userId: string) {
  return thread.buyerId === userId || thread.sellerId === userId;
}

export function normalizeMessageBody(raw: string) {
  return messageBodySchema.parse(raw);
}

/** Share a reachable contact without publishing the full number in the thread. */
export function maskPhone(phone: string) {
  const digits = phone.replace(/[\s-]/g, "");
  if (digits.length < 8) return "***";
  return `${digits.slice(0, 4)}***${digits.slice(-4)}`;
}
