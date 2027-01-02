"use client";

import { useActionState, useEffect, useState } from "react";
import { cancelPostAction, updatePostAction, type RowState } from "./actions";
import { NETWORKS, formatScheduled, toScheduledInput } from "@/lib/social/compose";
import { STATE_LABEL, canChange, postState, type ScheduledPost } from "@/lib/social/queue";
import { CAPTION_LIMIT, label, type Network } from "@/lib/social/types";

const idle: RowState = { status: "idle", message: "" };

const CHIP: Record<string, string> = {
  scheduled: "border-hairline text-ink-dim",
  retrying: "border-[#8a6d2a] text-[#e0b45a]",
  partial: "border-[#8a6d2a] text-[#e0b45a]",
  sent: "border-[#2f6f4a] text-[#7fd6a2]",
  failed: "border-[#7a3535] text-[#ff8a8a]",
};

function CancelForm({ id }: { id: string }) {
  return (
    <form action={cancelPostAction}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="rounded-full border border-hairline px-3 py-1.5 text-[12px] text-ink-dim transition-colors hover:border-[#7a3535] hover:text-[#ff8a8a]"
      >
        Cancel
      </button>
    </form>
  );
}

function EditForm({ post, onDone }: { post: ScheduledPost; onDone: () => void }) {
  const [state, action, pending] = useActionState(updatePostAction, idle);
  const [targets, setTargets] = useState<Network[]>(
    NETWORKS.filter((network) => post.targets.includes(network)),
  );

  useEffect(() => {
    if (state.status === "ok") onDone();
  }, [state.status, onDone]);

  const error = (key: string) => state.errors?.[key];
  const toggle = (network: Network, on: boolean) =>
    setTargets((current) =>
      on ? [...current, network] : current.filter((item) => item !== network),
    );

  return (
    <form action={action} className="mt-4 grid gap-4 rounded-xl border border-hairline p-4">
      <input type="hidden" name="id" value={post.id} />
      <input type="hidden" name="mediaUrl" value={post.mediaUrl ?? ""} />

      <div>
        <label htmlFor={`caption-${post.id}`} className="block text-[12px] uppercase tracking-[0.18em] text-ink-dim">
          Caption
        </label>
        <textarea
          id={`caption-${post.id}`}
          name="caption"
          rows={3}
          defaultValue={post.caption}
          aria-invalid={Boolean(error("caption"))}
          className="mt-2 w-full rounded-xl border border-hairline bg-transparent px-4 py-3 text-[14px] leading-relaxed outline-none focus-visible:border-ink/40"
        />
        {error("caption") ? (
          <p className="mt-2 text-[12px] text-[#ff8a8a]">{error("caption")}</p>
        ) : null}
      </div>

      <fieldset>
        <legend className="text-[12px] uppercase tracking-[0.18em] text-ink-dim">Publish to</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {NETWORKS.map((network) => (
            <label
              key={network}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-hairline px-3 py-1.5 text-[12px] has-checked:border-violet"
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
        <div className="grid gap-3">
          {targets.map((network) => (
            <div key={network}>
              <label
                htmlFor={`override-${post.id}-${network}`}
                className="block text-[12px] text-ink-dim"
              >
                {label[network]} caption{" "}
                <span className="text-ink-dim/70">
                  (empty uses the main one, max {CAPTION_LIMIT[network]})
                </span>
              </label>
              <textarea
                id={`override-${post.id}-${network}`}
                name={`override:${network}`}
                rows={2}
                defaultValue={post.overrides[network] ?? ""}
                aria-invalid={Boolean(error(`override:${network}`))}
                className="mt-1.5 w-full rounded-xl border border-hairline bg-transparent px-4 py-2.5 text-[13px] leading-relaxed outline-none focus-visible:border-ink/40"
              />
              {error(`override:${network}`) ? (
                <p className="mt-1.5 text-[12px] text-[#ff8a8a]">{error(`override:${network}`)}</p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      <div>
        <label htmlFor={`when-${post.id}`} className="block text-[12px] uppercase tracking-[0.18em] text-ink-dim">
          When <span className="normal-case tracking-normal">(Nairobi time)</span>
        </label>
        <input
          id={`when-${post.id}`}
          name="scheduledAt"
          type="datetime-local"
          defaultValue={toScheduledInput(post.scheduledAt)}
          aria-invalid={Boolean(error("scheduledAt"))}
          className="mt-2 w-full max-w-xs rounded-xl border border-hairline bg-transparent px-4 py-2.5 text-[14px] outline-none focus-visible:border-ink/40"
        />
        {error("scheduledAt") ? (
          <p className="mt-2 text-[12px] text-[#ff8a8a]">{error("scheduledAt")}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded-full border border-hairline px-3 py-1.5 text-[12px] text-ink-dim"
        >
          Close
        </button>
        {state.status === "error" && !state.errors ? (
          <p role="alert" className="text-[12px] text-[#ff8a8a]">
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}

function Row({ post }: { post: ScheduledPost }) {
  const [editing, setEditing] = useState(false);
  const state = postState(post);
  const editable = canChange(post);
  const failures = Object.entries(post.status ?? {}).filter(
    ([, entry]) => entry.error && entry.state !== "sent",
  );

  return (
    <li className="rounded-2xl border border-hairline px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] uppercase tracking-[0.14em] ${CHIP[state]}`}
        >
          {STATE_LABEL[state]}
        </span>
        <span className="text-[12px] text-ink-dim">
          {formatScheduled(post.scheduledAt)} EAT
        </span>
        <span className="text-[12px] text-ink-dim">
          · {post.targets.map((target) => label[target as Network] ?? target).join(" / ")}
        </span>
        {post.mediaUrl ? <span className="text-[12px] text-ink-dim">· media</span> : null}
      </div>

      <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed">
        {post.caption.length > 280 ? post.caption.slice(0, 280) + "…" : post.caption}
      </p>

      {failures.length ? (
        <ul className="mt-2 grid gap-1">
          {failures.map(([network, entry]) => (
            <li key={network} className="text-[12px] text-[#ff8a8a]">
              {label[network as Network] ?? network}: {entry.error}
            </li>
          ))}
        </ul>
      ) : null}

      {editable ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing((open) => !open)}
            aria-expanded={editing}
            className="rounded-full border border-hairline px-3 py-1.5 text-[12px] text-ink-dim transition-colors hover:border-ink/40 hover:text-ink"
          >
            {editing ? "Close editor" : "Edit"}
          </button>
          <CancelForm id={post.id} />
        </div>
      ) : null}

      {editing && editable ? <EditForm post={post} onDone={() => setEditing(false)} /> : null}
    </li>
  );
}

export default function Queue({ posts }: { posts: ScheduledPost[] }) {
  if (!posts.length) {
    return (
      <p className="mt-6 text-[13px] text-ink-dim">
        Nothing queued yet. The worker claims whatever is due every five minutes.
      </p>
    );
  }

  return (
    <ul className="mt-6 grid gap-3">
      {posts.map((post) => (
        <Row key={post.id} post={post} />
      ))}
    </ul>
  );
}
