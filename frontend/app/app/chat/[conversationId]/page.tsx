"use client";
import { useParams } from "next/navigation";
import { ChatView } from "@/components/chat/chat-view";

export default function Page() {
  const { conversationId } = useParams<{ conversationId: string }>();
  return <ChatView key={conversationId} id={conversationId} />;
}
