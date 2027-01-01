import {
  ModelError,
  resolveModel,
  streamClaude,
  type ContentBlock,
  type Message,
  type TextBlock,
  type ToolUseBlock,
} from "./anthropic";
import { systemPrompt } from "./prompt";
import * as store from "./store";
import { INFANT_TOOLS, runInfantTool, TOOL_LABEL } from "./tools";

export type InfantEvent =
  | { t: "delta"; v: string }
  | { t: "status"; v: string }
  | { t: "done" }
  | { t: "error"; v: string; code?: string };

const RATE = { windowMs: 10 * 60 * 1000, max: 30 };
const MAX_MESSAGE = 2000;
const MAX_STEPS = 6;
const MAX_TOKENS = 900;
const MAX_SESSION_MESSAGES = 60;

/** Per-instance counter, same approach as the contact form. */
const recent = new Map<string, number[]>();

export function rateLimited(key: string, now = Date.now()): boolean {
  const hits = (recent.get(key) ?? []).filter((stamp) => now - stamp < RATE.windowMs);
  hits.push(now);
  recent.set(key, hits);
  if (recent.size > 2000) {
    for (const [address, stamps] of recent) {
      if (!stamps.some((stamp) => now - stamp < RATE.windowMs)) recent.delete(address);
    }
  }
  return hits.length > RATE.max;
}

/** Reset hook for tests. */
export function resetRateLimit(): void {
  recent.clear();
}

/**
 * The Messages API wants alternating roles. Stored transcripts are plain text
 * and a failed turn can leave two user messages in a row, so fold them.
 */
export function normalizeMessages(history: store.ChatMessage[]): Message[] {
  const merged: store.ChatMessage[] = [];
  for (const item of history) {
    if (!item.content.trim()) continue;
    const last = merged[merged.length - 1];
    if (last && last.role === item.role) {
      last.content = `${last.content}\n\n${item.content}`;
    } else {
      merged.push({ role: item.role, content: item.content });
    }
  }
  while (merged.length && merged[0].role !== "user") merged.shift();
  return merged.map((item) => ({ role: item.role, content: item.content }));
}

function friendlyModelError(error: unknown): string {
  if (error instanceof ModelError) {
    if (error.status === 401 || error.status === 403) {
      return "Infant's connection to Claude is not authorised right now. Please use the contact form and Macleans will reply directly.";
    }
    if (error.status === 429) {
      return "Infant is getting a lot of requests right now. Please try again in a moment, or use the contact form.";
    }
    if (error.status === 400 && /credit|billing/i.test(error.message)) {
      return "Infant's Claude account needs attention. Please use the contact form and Macleans will reply directly.";
    }
  }
  return "Infant could not finish that reply. Please try again, or use the contact form below.";
}

export async function runInfantTurn(args: {
  sessionId: string;
  message: string;
  ip: string;
  onEvent: (event: InfantEvent) => void;
}): Promise<void> {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    args.onEvent({ t: "error", v: "Infant is not switched on yet. Please use the contact form.", code: "not_configured" });
    return;
  }

  const message = args.message
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim()
    .slice(0, MAX_MESSAGE);
  if (!message) {
    args.onEvent({ t: "error", v: "Type a message first." });
    return;
  }

  if (rateLimited(`ip:${args.ip}`)) {
    args.onEvent({
      t: "error",
      v: "That is a lot of messages in a short time. Please wait a few minutes, or use the contact form below.",
    });
    return;
  }

  const storage = store.storageReady();
  try {
    if (storage) {
      const count = await store.countMessages(args.sessionId);
      if (count >= MAX_SESSION_MESSAGES) {
        args.onEvent({
          t: "error",
          v: "This conversation is full. Please start a new one, or use the contact form below.",
        });
        return;
      }
      await store.appendMessage(args.sessionId, "user", message);
    }

    const history = storage
      ? await store.loadHistory(args.sessionId, 24)
      : [{ role: "user" as const, content: message }];
    const messages = normalizeMessages(history);
    if (messages.length === 0) messages.push({ role: "user", content: message });

    const lead = storage ? await store.getLeadBySession(args.sessionId) : null;
    const system = systemPrompt(lead);
    const model = await resolveModel(apiKey);

    let visible = "";
    let steps = 0;

    while (steps < MAX_STEPS) {
      steps += 1;
      const { content } = await streamClaude({
        apiKey,
        model,
        system,
        messages,
        tools: INFANT_TOOLS,
        maxTokens: MAX_TOKENS,
        onText: (text) => {
          visible += text;
          args.onEvent({ t: "delta", v: text });
        },
      });

      const toolUses = content.filter((block): block is ToolUseBlock => block.type === "tool_use");
      if (toolUses.length === 0) break;

      messages.push({ role: "assistant", content });
      const results: ContentBlock[] = [];
      for (const toolUse of toolUses) {
        args.onEvent({ t: "status", v: TOOL_LABEL[toolUse.name] ?? "Working on it" });
        const outcome = await runInfantTool(args.sessionId, toolUse.name, toolUse.input ?? {});
        results.push({ type: "tool_result", tool_use_id: toolUse.id, content: JSON.stringify(outcome.result) });
      }
      messages.push({ role: "user", content: results });
      args.onEvent({ t: "status", v: "" });
    }

    const finalText = visible.trim();
    if (storage && finalText) {
      await store.appendMessage(args.sessionId, "assistant", finalText);
    } else if (storage && !finalText) {
      // A turn that ended without visible text still needs an assistant entry
      // so the next request does not see two user messages in a row.
      const fallback = "Sorry, I did not manage to put that into words. Could you say that again?";
      args.onEvent({ t: "delta", v: fallback });
      await store.appendMessage(args.sessionId, "assistant", fallback);
    }
  } catch (error) {
    console.error("[infant] turn failed", error);
    args.onEvent({ t: "error", v: friendlyModelError(error) });
  }
}

/** Used by tests: the text blocks of a content array joined. */
export function textOf(content: ContentBlock[]): string {
  return content
    .filter((block): block is TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("");
}
