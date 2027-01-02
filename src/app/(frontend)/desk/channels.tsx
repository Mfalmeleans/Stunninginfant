import { Suspense } from "react";
import { connection } from "next/server";
import { linkedinConfigured } from "@/lib/social/linkedin-oauth";
import { listChannels } from "@/lib/social/store";
import { label, type Network } from "@/lib/social/types";

const NETWORKS: Network[] = ["facebook", "instagram", "threads", "linkedin", "x"];

/** Tokens change per request, so the list renders at request time only. */
export default function Channels({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  return (
    <Suspense fallback={<p className="mt-8 text-[13px] text-ink-dim">Reading accounts…</p>}>
      <ChannelsInner searchParams={searchParams} />
    </Suspense>
  );
}

async function ChannelsInner({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  await connection();
  const [channels, params] = await Promise.all([listChannels(), searchParams]);

  return (
    <>
      {params.connected ? (
        <p className="mt-5 rounded-xl border border-hairline bg-surface px-4 py-3 text-[14px]">
          Connected {params.connected} {params.connected === "1" ? "Page" : "Pages"}.
        </p>
      ) : null}
      {params.error ? (
        <p className="mt-5 rounded-xl border border-[#ff8a8a]/40 bg-[#ff8a8a]/10 px-4 py-3 text-[14px]">
          Could not finish that connection: {params.error}
        </p>
      ) : null}

      <ul className="mt-6 grid gap-3">
        {NETWORKS.map((network) => {
          const connected = channels.filter((c) => c.network === network);
          const expiring = connected
            .map((c) => (c.expiresAt ? Math.ceil((new Date(c.expiresAt).getTime() - Date.now()) / 86_400_000) : null))
            .filter((d): d is number => d !== null);

          return (
            <li
              key={network}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-hairline bg-surface px-5 py-4"
            >
              <div className="min-w-0">
                <p className="font-display text-[17px]">{label[network]}</p>
                <p className="mt-1 text-[13px] text-ink-dim">
                  {connected.length ? connected.map((c) => c.name).join(" · ") : "Not connected"}
                  {expiring.length
                    ? ` · token ${Math.min(...expiring) <= 0 ? "expired" : `expires in ${Math.min(...expiring)}d`}`
                    : ""}
                </p>
              </div>
              {network === "facebook" || network === "instagram" ? (
                <a href="/api/social/meta/start" className="btn btn-ghost !h-10 !px-4 !text-[13px]">
                  {connected.length ? "Reconnect" : "Connect"}
                </a>
              ) : network === "threads" ? (
                <a href="/api/social/threads/start" className="btn btn-ghost !h-10 !px-4 !text-[13px]">
                  {connected.length ? "Reconnect" : "Connect"}
                </a>
              ) : network === "linkedin" && linkedinConfigured() ? (
                <a href="/api/social/linkedin/start" className="btn btn-ghost !h-10 !px-4 !text-[13px]">
                  {connected.length ? "Reconnect" : "Connect"}
                </a>
              ) : (
                <span className="text-[12px] uppercase tracking-[0.16em] text-ink-dim">Needs its app</span>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
