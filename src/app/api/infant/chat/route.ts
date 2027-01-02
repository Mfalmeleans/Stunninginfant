import { NextResponse } from "next/server";
import { runInfantTurn, type InfantEvent } from "@/lib/infant/chat";
import { ModelError } from "@/lib/infant/anthropic";

const SESSION_PATTERN = /^[a-zA-Z0-9-]{8,64}$/;

/**
 * Infant's chat endpoint. One POST per visitor message; the reply is a stream
 * of newline-delimited JSON events: {t:"delta"|"status"|"done"|"error"}.
 */
export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY?.trim()) {
    return NextResponse.json(
      { error: "not_configured", message: "Infant is not switched on yet. Please use the contact form." },
      { status: 503 },
    );
  }

  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > 20_000) {
    return NextResponse.json({ error: "too_large", message: "That message is too long." }, { status: 413 });
  }

  let body: { sessionId?: unknown; message?: unknown } | null = null;
  try {
    body = (await request.json()) as { sessionId?: unknown; message?: unknown };
  } catch {
    body = null;
  }

  const sessionId = typeof body?.sessionId === "string" ? body.sessionId : "";
  const message = typeof body?.message === "string" ? body.message : "";

  if (!SESSION_PATTERN.test(sessionId)) {
    return NextResponse.json({ error: "bad_session", message: "Missing conversation id." }, { status: 400 });
  }
  if (!message.trim()) {
    return NextResponse.json({ error: "empty", message: "Type a message first." }, { status: 400 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: InfantEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // The visitor closed the tab mid-reply; the turn still finishes and saves.
        }
      };
      try {
        await runInfantTurn({ sessionId, message, ip, onEvent: send });
        send({ t: "done" });
      } catch (error) {
        console.error("[infant] route failure", error);
        send({ t: "error", v: visitorMessage(error) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store, no-transform",
      "x-accel-buffering": "no",
    },
  });
}

/**
 * Turn a model failure into something a visitor can act on. The real reason
 * (billing, bad key, overload) stays in the server log, never in the reply.
 */
function visitorMessage(error: unknown): string {
  const status = error instanceof ModelError ? error.status : 0;
  const detail = error instanceof Error ? error.message : "";
  if (status === 429 || status === 529 || /overloaded/i.test(detail)) {
    return "Infant is getting a lot of requests right now. Please try again in a minute, or use the contact form below.";
  }
  if (status === 401 || status === 403 || status === 400) {
    return "Infant cannot reply right now. Please use the contact form and Macleans will reply directly.";
  }
  return "Infant could not finish that reply. Please try again, or use the contact form below.";
}
