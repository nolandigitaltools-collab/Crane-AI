export type Me = {
  id: string; email: string; email_verified: boolean; name: string; role: "user" | "admin"; credits: number; low_credits: boolean;
  plan: { id: string; name: string; monthly_credits: number }; renews_at: string; next_plan_id: string | null;
};
export type Conversation = { id: string; title: string; module: string; updated_at: string };
export type Message = {
  id: string; role: "user" | "assistant"; content: string; status: string; model: string | null; files: string[];
};

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function fail(res: Response): Promise<never> {
  const body = await res.json().catch(() => null);
  const detail = body?.detail;
  const message = typeof detail === "string" ? detail
    : Array.isArray(detail) ? detail.map((d) => `${d.loc?.at(-1)}: ${d.msg}`).join(". ")
    : "The server could not be reached. Please try again.";
  throw new ApiError(message, res.status);
}

export async function api<T = void>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method, headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) await fail(res);
  return res.status === 204 ? (undefined as T) : res.json();
}

export type StreamEvent =
  | { type: "start"; message_id: string; model: string }
  | { type: "delta"; text: string }
  | { type: "error"; message: string }
  | { type: "done" };

export async function streamReply(conversationId: string, body: unknown, signal: AbortSignal,
  onEvent: (e: StreamEvent) => void) {
  const res = await fetch(`/api/conversations/${conversationId}/stream`, {
    method: "POST", signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  if (!res.ok || !res.body) await fail(res);
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += value;
    const events = buffer.split("\n\n");
    buffer = events.pop()!;
    for (const e of events) if (e.startsWith("data: ")) onEvent(JSON.parse(e.slice(6)));
  }
}
