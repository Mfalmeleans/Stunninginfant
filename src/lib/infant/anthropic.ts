/**
 * Minimal Anthropic Messages API client over plain fetch: streaming text plus
 * tool use. No SDK, so the route stays on the Node runtime with nothing new
 * to install. ANTHROPIC_BASE_URL exists so tests can point at a local mock.
 */

export type ToolDef = {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
};

export type TextBlock = { type: "text"; text: string };
export type ToolUseBlock = { type: "tool_use"; id: string; name: string; input: Record<string, unknown> };
export type ToolResultBlock = { type: "tool_result"; tool_use_id: string; content: string; is_error?: boolean };
export type ContentBlock = TextBlock | ToolUseBlock | ToolResultBlock;
export type Message = { role: "user" | "assistant"; content: string | ContentBlock[] };

export class ModelError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = "ModelError";
    this.status = status;
  }
}

const API_VERSION = "2023-06-01";
const FALLBACK_MODEL = "claude-sonnet-4-5";

function baseUrl(): string {
  return (process.env.ANTHROPIC_BASE_URL?.trim() || "https://api.anthropic.com").replace(/\/+$/, "");
}

let modelCache: { key: string; model: string } | undefined;

/**
 * INFANT_MODEL wins when set. Otherwise ask Anthropic for the newest Sonnet
 * the key can use, and fall back to a known id if that lookup fails.
 */
export async function resolveModel(apiKey: string): Promise<string> {
  const explicit = process.env.INFANT_MODEL?.trim();
  if (explicit) return explicit;

  const key = `${baseUrl()}|${apiKey.slice(-6)}`;
  if (modelCache && modelCache.key === key) return modelCache.model;

  try {
    const response = await fetch(`${baseUrl()}/v1/models?limit=100`, {
      headers: { "x-api-key": apiKey, "anthropic-version": API_VERSION },
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) {
      const json = (await response.json()) as {
        data?: Array<{ id?: string; display_name?: string; created_at?: string }>;
      };
      const sonnets = (json.data ?? [])
        .filter((model) => typeof model.id === "string" && /sonnet/i.test(`${model.id} ${model.display_name ?? ""}`))
        .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
      if (sonnets[0]?.id) {
        modelCache = { key, model: sonnets[0].id };
        return sonnets[0].id;
      }
    }
  } catch {
    // Fall through to the known id.
  }
  return FALLBACK_MODEL;
}

type RawBlock =
  | { type: "text"; text: string }
  | { type: "tool_use"; id: string; name: string; json: string };

export async function streamClaude(args: {
  apiKey: string;
  model: string;
  system: string;
  messages: Message[];
  tools: ToolDef[];
  maxTokens: number;
  onText: (text: string) => void;
  signal?: AbortSignal;
}): Promise<{ content: ContentBlock[]; stopReason: string }> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl()}/v1/messages`, {
      method: "POST",
      headers: {
        "x-api-key": args.apiKey,
        "anthropic-version": API_VERSION,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: args.model,
        max_tokens: args.maxTokens,
        system: args.system,
        messages: args.messages,
        tools: args.tools,
        stream: true,
      }),
      signal: args.signal,
    });
  } catch (error) {
    throw new ModelError(`Could not reach Anthropic: ${error instanceof Error ? error.message : "network error"}`, 502);
  }

  if (!response.ok || !response.body) {
    const detail = await response.text().catch(() => "");
    let message = `Anthropic responded ${response.status}`;
    try {
      const json = JSON.parse(detail) as { error?: { type?: string; message?: string } };
      if (json.error?.message) message = `${json.error.type ?? "error"}: ${json.error.message}`;
    } catch {
      // Keep the status line.
    }
    throw new ModelError(message, response.status);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const blocks: Array<RawBlock | undefined> = [];
  let stopReason = "end_turn";

  const handleEvent = (raw: string) => {
    const dataLines = raw
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .filter(Boolean);

    for (const line of dataLines) {
      let event: {
        type?: string;
        index?: number;
        content_block?: { type?: string; id?: string; name?: string; text?: string };
        delta?: { type?: string; text?: string; partial_json?: string; stop_reason?: string };
        error?: { type?: string; message?: string };
      };
      try {
        event = JSON.parse(line);
      } catch {
        continue;
      }

      if (event.type === "content_block_start" && typeof event.index === "number" && event.content_block) {
        if (event.content_block.type === "tool_use") {
          blocks[event.index] = {
            type: "tool_use",
            id: event.content_block.id ?? "",
            name: event.content_block.name ?? "",
            json: "",
          };
        } else {
          blocks[event.index] = { type: "text", text: event.content_block.text ?? "" };
        }
      } else if (event.type === "content_block_delta" && typeof event.index === "number") {
        const block = blocks[event.index];
        if (!block) continue;
        if (event.delta?.type === "text_delta" && block.type === "text") {
          const text = event.delta.text ?? "";
          block.text += text;
          if (text) args.onText(text);
        } else if (event.delta?.type === "input_json_delta" && block.type === "tool_use") {
          block.json += event.delta.partial_json ?? "";
        }
      } else if (event.type === "message_delta" && event.delta?.stop_reason) {
        stopReason = event.delta.stop_reason;
      } else if (event.type === "error") {
        throw new ModelError(event.error?.message ?? "Anthropic stream error", 502);
      }
    }
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let cut: number;
    while ((cut = buffer.indexOf("\n\n")) >= 0) {
      handleEvent(buffer.slice(0, cut));
      buffer = buffer.slice(cut + 2);
    }
  }
  if (buffer.trim()) handleEvent(buffer);

  const content: ContentBlock[] = [];
  for (const block of blocks) {
    if (!block) continue;
    if (block.type === "text") {
      if (block.text.trim()) content.push({ type: "text", text: block.text });
    } else {
      let input: Record<string, unknown> = {};
      try {
        input = block.json.trim() ? (JSON.parse(block.json) as Record<string, unknown>) : {};
      } catch {
        input = {};
      }
      content.push({ type: "tool_use", id: block.id, name: block.name, input });
    }
  }

  return { content, stopReason };
}
