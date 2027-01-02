import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { loadDeskAlerts } from "@/lib/social/analytics";
import TopBarTools from "./top-bar-tools";

async function Bell() {
  await connection();
  const alerts = await loadDeskAlerts();

  return (
    <Link
      href="/desk#insights"
      className="relative grid h-9 w-9 place-items-center rounded-full border border-hairline text-ink-dim transition-colors hover:text-ink"
      aria-label={alerts.length ? `${alerts.length} things to look at` : "Nothing needs attention"}
    >
      <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 16v-5a6 6 0 10-12 0v5l-1.5 2h15zM10 20a2 2 0 004 0" />
      </svg>
      {alerts.length ? (
        <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-violet px-1 text-[10px] font-bold text-void">
          {alerts.length}
        </span>
      ) : null}
    </Link>
  );
}

export default function TopBar() {
  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center gap-2 border-b border-hairline bg-void/90 px-4 py-3 backdrop-blur md:gap-3 md:px-8">
      <Suspense fallback={<div className="h-9 flex-1" />}>
        <TopBarTools />
      </Suspense>
      <Suspense fallback={<div className="h-9 w-9" />}>
        <Bell />
      </Suspense>
      <div className="ml-auto flex items-center gap-3">
        <a
          href="/admin"
          className="rounded-lg border border-hairline px-3 py-1.5 text-[11px] text-ink-dim transition-colors hover:text-ink"
        >
          CMS
        </a>
      </div>
      <div className="hidden items-center gap-2.5 sm:flex">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-violet/20 text-[11px] font-semibold text-violet">SI</span>
        <span className="leading-tight">
          <span className="block text-[12px] font-semibold">Stunning Infant</span>
          <span className="block text-[11px] text-ink-dim">Social desk</span>
        </span>
      </div>
    </header>
  );
}
