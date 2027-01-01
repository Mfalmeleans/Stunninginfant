"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "../login/actions";

const ITEMS = [
  { href: "/admin/social", label: "Overview", icon: "M3 3h7v7H3zM14 3h7v4h-7zM14 11h7v10h-7zM3 14h7v7H3z" },
  { href: "/admin/social/leads", label: "Leads", icon: "M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z" },
  { href: "/admin/social/queue", label: "Queue", icon: "M4 6h16M4 12h16M4 18h10" },
  { href: "/admin/social/channels", label: "Channels", icon: "M9 15l6-6M8 12l-2 2a3 3 0 004 4l2-2M16 12l2-2a3 3 0 00-4-4l-2 2" },
  { href: "/admin/social/insights", label: "Insights", icon: "M4 19V5M4 19h16M8 15l3-4 3 2 4-6" },
  { href: "/admin/social/setup", label: "Setup", icon: "M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M8 14v6" },
];

const ANALYTICS = [
  { href: "/admin/social/audience", label: "Audience", icon: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" },
  { href: "/admin/social/engagement", label: "Engagement", icon: "M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" },
  { href: "/admin/social/best-times", label: "Best Times", icon: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2" },
  { href: "/admin/social/hashtags", label: "Hashtags", icon: "M4 9h16M4 15h16M10 3L8 21M16 3l-2 18" },
];

const ALL_ITEMS = [...ITEMS, ...ANALYTICS];

function isActive(pathname: string, href: string) {
  if (href === "/admin/social") return pathname === "/admin/social";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function SideNav() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[236px] flex-col border-r border-hairline bg-surface px-4 py-6 lg:flex">
        <Link href="/admin/social" className="flex items-center gap-3 px-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet text-[13px] font-bold text-void">SI</span>
          <span className="leading-tight">
            <span className="block font-display text-[15px] tracking-[-0.01em]">Stunning Infant</span>
            <span className="block text-[11px] uppercase tracking-[0.2em] text-ink-dim">Social desk</span>
          </span>
        </Link>

        <nav className="mt-8 grid gap-1" aria-label="Social desk">
          {ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-colors ${
                  active ? "bg-violet/15 text-ink" : "text-ink-dim hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <span className={active ? "text-violet" : ""}>
                  <Icon d={item.icon} />
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <p className="mt-7 px-3 text-[10px] uppercase tracking-[0.24em] text-ink-dim">Analytics</p>
        <nav className="mt-2 grid gap-1" aria-label="Analytics">
          {ANALYTICS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-colors ${
                  active ? "bg-violet/15 text-ink" : "text-ink-dim hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <span className={active ? "text-violet" : ""}>
                  <Icon d={item.icon} />
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto grid gap-2 pt-6">
          <Link href="/" className="rounded-xl px-3 py-2 text-[13px] text-ink-dim transition-colors hover:text-ink">
            Back to the site
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              className="w-full rounded-xl border border-hairline px-3 py-2 text-left text-[13px] text-ink-dim transition-colors hover:border-ink/30 hover:text-ink"
            >
              Lock desk
            </button>
          </form>
        </div>
      </aside>

      {/* Phone: a strip of pills under the bar */}
      <nav className="flex gap-2 overflow-x-auto px-4 pb-3 pt-1 md:px-8 lg:hidden" aria-label="Social desk">
        {ALL_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] ${
                active ? "border-violet/50 bg-violet/15 text-ink" : "border-hairline text-ink-dim"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
