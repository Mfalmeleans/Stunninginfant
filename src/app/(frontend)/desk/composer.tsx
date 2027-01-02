"use client";

import { useActionState, useState } from "react";
import { schedulePost, type ComposeState } from "./actions";
import { NETWORKS, sharedTargets } from "@/lib/social/compose";
import { CAPTION_LIMIT, label, type Network } from "@/lib/social/types";

const initial: ComposeState = { status: "idle", message: "" };

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 text-[12px] text-[#ff8a8a]">
      {message}
    </p>
  );
}

export default function Composer() {
  const [state, action, pending] = useActionState(schedulePost, initial);
  const [targets, setTargets] = useState<Network[]>([]);
  const [caption, setCaption] = useState("");
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const error = (key: string) => state.errors?.[key];

  const shared = sharedTargets(targets, overrides);
  const tightest = shared.length
    ? shared.reduce((a, b) => (CAPTION_LIMIT[b] < CAPTION_LIMIT[a] ? b : a))
    : null;
  const captionOver = tightest !== null && caption.length > CAPTION_LIMIT[tightest];

  const toggle = (network: Network, on: boolean) =>
    setTargets((current) =>
      on ? [...current, network] : current.filter((item) => item !== network),
    );

  return (
    <form action={action} className="mt-8 rounded-2xl border border-hairline p-6">
      <p className="eyebrow">Compose</p>
      <h2 className="mt-3 font-display text-[19px] tracking-[-0.01em]">
        One caption, every network you pick.
      </h2>

      <label htmlFor="caption" className="mt-6 block text-[12px] uppercase tracking-[0.18em] text-ink-dim">
        Caption
      </label>
      <textarea
        id="caption"
        name="caption"
        rows={5}
        value={caption}
        onChange={(event) => setCaption(event.target.value)}
        placeholder="What are you publishing?"
        aria-invalid={Boolean(error("caption")) || captionOver}
        aria-describedby={error("caption") ? "caption-error" : "caption-hint"}
        className="mt-2 w-full rounded-xl border border-hairline bg-transparent px-4 py-3 text-[14px] leading-relaxed outline-none focus-visible:border-ink/40"
      />
      <FieldError id="caption-error" message={error("caption")} />
      {!error("caption") ? (
        <p id="caption-hint" className="mt-2 text-[11px] text-ink-dim">
          {tightest ? (
            <>
              <span className={captionOver ? "text-[#ff8a8a]" : ""}>
                {caption.length} / {CAPTION_LIMIT[tightest]}
              </span>{" "}
              for {label[tightest]} · X {CAPTION_LIMIT.x} · Threads {CAPTION_LIMIT.threads} ·
              Instagram {CAPTION_LIMIT.instagram}
            </>
          ) : targets.length ? (
            "Every chosen network has its own caption below."
          ) : (
            <>
              Threads {CAPTION_LIMIT.threads} · X {CAPTION_LIMIT.x} · Instagram{" "}
              {CAPTION_LIMIT.instagram}
            </>
          )}
        </p>
      ) : null}

      <fieldset className="mt-6">
        <legend className="text-[12px] uppercase tracking-[0.18em] text-ink-dim">
          Publish to
        </legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {NETWORKS.map((network) => (
            <label
              key={network}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-hairline px-4 py-2 text-[13px] has-checked:border-violet"
            >
              <input
                type="checkbox"
                name={`target:${network}`}
                checked={targets.includes(network)}
                onChange={(event) => toggle(network, event.target.checked)}
                className="accent-[var(--color-violet)]"
              />
              {label[network]}
            </label>
          ))}
        </div>
        {error("targets") ? (
          <p className="mt-2 text-[12px] text-[#ff8a8a]">{error("targets")}</p>
        ) : null}
      </fieldset>

      {targets.length ? (
        <fieldset className="mt-6">
          <legend className="text-[12px] uppercase tracking-[0.18em] text-ink-dim">
            Own caption per network{" "}
            <span className="normal-case tracking-normal">(optional)</span>
          </legend>
          <div className="mt-3 grid gap-4">
            {targets.map((network) => {
              const value = overrides[network] ?? "";
              const over = value.trim().length > CAPTION_LIMIT[network];
              return (
                <div key={network}>
                  <label
                    htmlFor={`override-${network}`}
                    className="flex items-baseline justify-between text-[12px] text-ink-dim"
                  >
                    <span>{label[network]}</span>
                    <span className={over ? "text-[#ff8a8a]" : ""}>
                      {value.trim().length} / {CAPTION_LIMIT[network]}
                    </span>
                  </label>
                  <textarea
                    id={`override-${network}`}
                    name={`override:${network}`}
                    rows={2}
                    value={value}
                    onChange={(event) =>
                      setOverrides((current) => ({ ...current, [network]: event.target.value }))
                    }
                    placeholder={`Leave empty to use the main caption`}
                    aria-invalid={Boolean(error(`override:${network}`)) || over}
                    aria-describedby={
                      error(`override:${network}`) ? `override-${network}-error` : undefined
                    }
                    className="mt-2 w-full rounded-xl border border-hairline bg-transparent px-4 py-3 text-[14px] leading-relaxed outline-none focus-visible:border-ink/40"
                  />
                  <FieldError
                    id={`override-${network}-error`}
                    message={error(`override:${network}`)}
                  />
                </div>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="scheduledAt" className="block text-[12px] uppercase tracking-[0.18em] text-ink-dim">
            When <span className="normal-case tracking-normal">(Nairobi time)</span>
          </label>
          <input
            id="scheduledAt"
            name="scheduledAt"
            type="datetime-local"
            aria-invalid={Boolean(error("scheduledAt"))}
            className="mt-2 w-full rounded-xl border border-hairline bg-transparent px-4 py-3 text-[14px] outline-none focus-visible:border-ink/40"
          />
          <FieldError id="scheduledAt-error" message={error("scheduledAt")} />
        </div>

        <div>
          <label htmlFor="mediaFile" className="block text-[12px] uppercase tracking-[0.18em] text-ink-dim">
            Media <span className="normal-case tracking-normal">(optional)</span>
          </label>
          <input
            id="mediaFile"
            name="mediaFile"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,video/mp4"
            aria-invalid={Boolean(error("mediaFile"))}
            className="mt-2 w-full rounded-xl border border-hairline bg-transparent px-4 py-2.5 text-[13px] outline-none file:mr-3 file:rounded-full file:border-0 file:bg-ink/10 file:px-3 file:py-1.5 file:text-[12px] focus-visible:border-ink/40"
          />
          <FieldError id="mediaFile-error" message={error("mediaFile")} />
        </div>
      </div>

      <label htmlFor="mediaUrl" className="mt-4 block text-[12px] uppercase tracking-[0.18em] text-ink-dim">
        Or a media URL <span className="normal-case tracking-normal">(optional)</span>
      </label>
      <input
        id="mediaUrl"
        name="mediaUrl"
        type="url"
        placeholder="https://…"
        aria-invalid={Boolean(error("mediaUrl"))}
        className="mt-2 w-full rounded-xl border border-hairline bg-transparent px-4 py-3 text-[14px] outline-none focus-visible:border-ink/40"
      />
      <FieldError id="mediaUrl-error" message={error("mediaUrl")} />

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Queueing…" : "Queue post"}
        </button>
        <p
          role="status"
          className={`text-[13px] ${state.status === "error" ? "text-[#ff8a8a]" : "text-ink-dim"}`}
        >
          {state.message}
        </p>
      </div>
    </form>
  );
}
