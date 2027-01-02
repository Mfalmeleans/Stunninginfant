"use client";

import { useActionState } from "react";
import { collectNow, type CollectState } from "./actions";

const initial: CollectState = { status: "idle", message: "" };

export default function CollectButton() {
  const [state, action, pending] = useActionState(collectNow, initial);

  return (
    <div className="mt-5">
      <form action={action}>
        <button type="submit" className="rounded-full bg-violet px-4 py-2 text-[13px] font-semibold text-void transition-colors hover:bg-violet-deep hover:text-ink" disabled={pending}>
          {pending ? "Reading the networks…" : "Collect now"}
        </button>
      </form>

      {state.status !== "idle" ? (
        <div className="mt-4 rounded-xl border border-hairline bg-surface p-4 text-[13px]">
          <p className={state.status === "error" ? "text-[#ff8a8a]" : "text-ink"}>{state.message}</p>
          {state.results?.length ? (
            <ul className="mt-3 grid gap-1.5">
              {state.results.map((r) => (
                <li key={r.network} className="flex flex-wrap gap-x-2 text-ink-dim">
                  <span className={r.outcome === "collected" ? "text-[#63d68f]" : "text-[#ff8a8a]"}>{r.network}</span>
                  <span>{r.detail}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
