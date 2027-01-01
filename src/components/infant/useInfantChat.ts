"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { INFANT_GREETING } from "@/lib/infant/greeting";

export type ChatItem = { id: string; role: "user" | "assistant"; text: string; error?: boolean };

const STORAGE_KEY = "si_infant_session";
const SESSION_PATTERN = /^[a-zA-Z0-9-]{8,64}$/;

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `s-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readSession(): string {
  try {
    const existing = sessionStorage.getItem(STORAGE_KEY);
    if (existing && SESSION_PATTERN.test(existing)) return existing;
    const fresh = newId();
    sessionStorage.setItem(STORAGE_KEY, fresh);
    return fresh;
  } catch {
    return newId();
  }
}

/**
 * Conversation state for one Infant chat surface. The session id lives in
 * sessionStorage so a reload continues the same brief on the server; "New
 * chat" mints a fresh one.
 */
export function useInfantChat() {
  const [items, setItems] = useState<ChatItem[]>([
    { id: "greeting", role: "assistant", text: INFANT_GREETING },
  ]);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState("");
  const sessionRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    sessionRef.current = readSession();
    return () => abortRef.current?.abort();
  }, []);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim().slice(0, 2000);
      if (!text || sending) return;
      if (!sessionRef.current) sessionRef.current = readSession();

      const replyId = newId();
      setItems((prev) => [
        ...prev,
        { id: newId(), role: "user", text },
        { id: replyId, role: "assistant", text: "" },
      ]);
      setSending(true);
      setStatus("");

      const controller = new AbortController();
      abortRef.current = controller;
      const patch = (change: (item: ChatItem) => ChatItem) =>
        setItems((prev) => prev.map((item) => (item.id === replyId ? change(item) : item)));

      try {
        const response = await fetch("/api/infant/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ sessionId: sessionRef.current, message: text }),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          const data = (await response.json().catch(() => ({}))) as { message?: string };
          throw new Error(data.message || "Infant could not reply right now. Please try again.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let cut: number;
          while ((cut = buffer.indexOf("\n")) >= 0) {
            const line = buffer.slice(0, cut).trim();
            buffer = buffer.slice(cut + 1);
            if (!line) continue;
            let event: { t?: string; v?: string };
            try {
              event = JSON.parse(line) as { t?: string; v?: string };
            } catch {
              continue;
            }
            if (event.t === "delta" && event.v) {
              patch((item) => ({ ...item, text: item.text + event.v }));
            } else if (event.t === "status") {
              setStatus(event.v ?? "");
            } else if (event.t === "error") {
              patch((item) => ({
                ...item,
                text: item.text ? `${item.text}\n\n${event.v ?? "Something went wrong."}` : event.v ?? "Something went wrong.",
                error: true,
              }));
            }
          }
        }
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          const detail = error instanceof Error ? error.message : "";
          const message =
            detail && !/fetch failed|network|load failed/i.test(detail)
              ? detail
              : "I could not reach the server. Please try again, or use the contact form on the page.";
          patch((item) => ({ ...item, text: item.text || message, error: !item.text }));
        }
      } finally {
        setSending(false);
        setStatus("");
        abortRef.current = null;
      }
    },
    [sending],
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage blocked; a fresh id is minted in memory below.
    }
    sessionRef.current = readSession();
    setItems([{ id: "greeting", role: "assistant", text: INFANT_GREETING }]);
    setStatus("");
    setSending(false);
  }, []);

  return { items, sending, status, send, reset };
}
