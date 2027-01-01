"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { INFANT_CHIPS } from "@/lib/infant/greeting";
import { useInfantChat, type ChatItem } from "./useInfantChat";

function Orb({ size = "size-9" }: { size?: string }) {
  return (
    <span
      aria-hidden
      className={`${size} grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet via-violet to-cyan font-display text-[15px] font-semibold leading-none text-void`}
    >
      I
    </span>
  );
}

function Bubble({ item, pending }: { item: ChatItem; pending: boolean }) {
  if (item.role === "user") {
    return (
      <div className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-md bg-violet px-3.5 py-2.5 text-[13.5px] leading-relaxed text-void">
        {item.text}
      </div>
    );
  }

  const empty = !item.text;
  return (
    <div className="flex max-w-[90%] items-end gap-2">
      <Orb size="size-6 text-[11px]" />
      <div
        className={`min-h-[38px] whitespace-pre-wrap rounded-2xl rounded-bl-md border px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
          item.error
            ? "border-[#ff8a8a]/40 bg-[#ff8a8a]/10 text-[#ffc4c4]"
            : "border-hairline bg-surface-2 text-ink"
        }`}
      >
        {empty && pending ? (
          <span className="flex items-center gap-1 py-1" aria-label="Infant is typing">
            <span className="size-1.5 animate-bounce rounded-full bg-ink-dim [animation-delay:-0.2s]" />
            <span className="size-1.5 animate-bounce rounded-full bg-ink-dim [animation-delay:-0.1s]" />
            <span className="size-1.5 animate-bounce rounded-full bg-ink-dim" />
          </span>
        ) : (
          item.text
        )}
      </div>
    </div>
  );
}

export default function InfantChat({
  variant,
  onClose,
}: {
  variant: "overlay" | "page";
  onClose?: () => void;
}) {
  const { items, sending, status, send, reset } = useInfantChat();
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const showChips = items.length === 1 && !sending;

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [items, status, sending]);

  useEffect(() => {
    if (variant === "overlay") inputRef.current?.focus();
  }, [variant]);

  const submit = (value?: string) => {
    const text = (value ?? draft).trim();
    if (!text || sending) return;
    setDraft("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    void send(text);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface">
      <header className="flex items-center gap-3 border-b border-hairline px-4 py-3.5">
        <Orb />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="font-display text-[15px] tracking-[-0.01em]">Infant</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.18em] text-ink-dim">
            <span className={`size-1.5 rounded-full ${sending ? "animate-pulse bg-cyan" : "bg-[#63d68f]"}`} aria-hidden />
            {sending ? "Thinking" : "AI project assistant"}
          </p>
        </div>
        {items.length > 1 ? (
          <button
            type="button"
            onClick={reset}
            className="rounded-full border border-hairline px-2.5 py-1 text-[11px] text-ink-dim transition-colors hover:border-ink/30 hover:text-ink"
          >
            New chat
          </button>
        ) : null}
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="grid size-8 place-items-center rounded-full border border-hairline text-ink-dim transition-colors hover:border-ink/30 hover:text-ink"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        ) : null}
      </header>

      <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        {items.map((item, index) => (
          <Bubble key={item.id} item={item} pending={sending && index === items.length - 1} />
        ))}
        {status ? (
          <p className="flex items-center gap-2 pl-8 text-[11.5px] text-violet">
            <span className="size-1.5 animate-pulse rounded-full bg-violet" aria-hidden />
            {status}...
          </p>
        ) : null}
      </div>

      {showChips ? (
        <div className="flex flex-wrap gap-2 px-4 pb-2">
          {INFANT_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => submit(chip)}
              className="rounded-full border border-hairline px-3 py-1.5 text-[12.5px] text-ink-dim transition-colors hover:border-violet/60 hover:text-ink"
            >
              {chip}
            </button>
          ))}
        </div>
      ) : null}

      <form
        className="border-t border-hairline px-3 pb-3 pt-3"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="flex items-end gap-2 rounded-2xl border border-hairline bg-surface-2 px-3 py-2 transition-colors focus-within:border-violet/60">
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              const el = event.currentTarget;
              el.style.height = "auto";
              el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
            }}
            onKeyDown={onKeyDown}
            rows={1}
            maxLength={2000}
            placeholder="Tell Infant what you're building..."
            aria-label="Message Infant"
            className="max-h-28 min-h-[24px] flex-1 resize-none bg-transparent py-1 text-[16px] leading-relaxed text-ink outline-none placeholder:text-ink-dim/70 sm:text-[13.5px]"
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            aria-label="Send message"
            className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet text-void transition-opacity disabled:opacity-40"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        </div>
        <p className="mt-2 px-1 text-[10.5px] leading-relaxed text-ink-dim">
          Infant is an AI assistant. What you share is saved so Macleans can follow up. Please don&apos;t send passwords or card details.
        </p>
      </form>
    </div>
  );
}
