"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { nav as navStatic, site as siteStatic } from "@/content/site";
import type { NavItem } from "@/content/site";
import { useInfant } from "@/components/infant/InfantProvider";

const sectionIds = navStatic
  .map((item) => item.href.split("#")[1])
  .filter((id): id is string => Boolean(id));

export default function SiteNav({
  nav: navProp,
  site: siteProp,
}: {
  nav?: NavItem[];
  site?: { name: string; owner: string; role: string; location: string };
} = {}) {
  const nav = navProp && navProp.length > 0 ? navProp : navStatic;
  const site = siteProp ?? siteStatic;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>("");
  const infant = useInfant();
  const closeRef = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    // The section whose top has passed the bar is the one being read. An
    // IntersectionObserver reports whichever box straddles a line, which with
    // tall adjacent sections means two of them fight over the highlight.
    let frame = 0;

    const compute = () => {
      frame = 0;
      const line = 140;
      let current = "";

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top - line <= 0) current = id;
      }

      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;

      if (atBottom && sectionIds.length) {
        current = sectionIds[sectionIds.length - 1];
      }

      setActive(current);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(compute);
    };

    compute();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="shell pt-4 md:pt-5">
        <div
          data-scrolled={scrolled}
          className="nav-bar flex items-center justify-between gap-6"
        >
          <Link
            href="/"
            className="flex items-center gap-3"
            aria-label={`${site.name} home`}
          >
            <span
              aria-hidden
              className="grid size-9 place-items-center rounded-full border border-hairline font-display text-[13px] text-ink"
            >
              SI
            </span>
            <span className="hidden font-display text-[15px] tracking-tight sm:block">
              {site.name}
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {nav.map((item) => {
                const id = item.href.split("#")[1] ?? "";
                const isActive = id !== "" && active === id;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive ? "true" : undefined}
                      className="nav-link relative block px-3 py-2 text-[13px] text-ink-dim transition-colors hover:text-ink"
                      data-active={isActive}
                    >
                      {item.label}
                      {isActive ? (
                        <motion.span
                          layoutId="nav-active"
                          className="absolute inset-x-3 -bottom-px h-px bg-violet"
                          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => infant.open()}
              className="btn btn-primary hidden !px-4 !py-2 !text-[12.5px] sm:inline-flex"
            >
              Start a project
            </button>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              className="grid size-10 place-items-center rounded-full border border-hairline text-ink transition-colors hover:border-ink/40 lg:hidden"
            >
              <span className="sr-only">Open menu</span>
              <span aria-hidden className="flex w-4 flex-col gap-1.5">
                <span className="h-px w-full bg-ink" />
                <span className="h-px w-full bg-ink" />
              </span>
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={reduce ? undefined : { opacity: 0 }}
            animate={reduce ? undefined : { opacity: 1 }}
            exit={reduce ? undefined : { opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 flex flex-col bg-void lg:hidden"
          >
            <div className="shell flex items-center justify-between pt-5">
              <span className="font-display text-[15px]">{site.name}</span>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                className="grid size-10 place-items-center rounded-full border border-hairline text-ink"
              >
                <span className="sr-only">Close menu</span>
                <span aria-hidden className="relative block size-4">
                  <span className="absolute left-0 top-1/2 h-px w-full rotate-45 bg-ink" />
                  <span className="absolute left-0 top-1/2 h-px w-full -rotate-45 bg-ink" />
                </span>
              </button>
            </div>

            <nav aria-label="Mobile" className="shell flex flex-1 flex-col justify-center">
              <ul className="flex flex-col gap-1">
                {nav.map((item, index) => (
                  <motion.li
                    key={item.href}
                    initial={reduce ? undefined : { opacity: 0, y: 14 }}
                    animate={reduce ? undefined : { opacity: 1, y: 0 }}
                    transition={{
                      delay: reduce ? 0 : 0.06 + index * 0.045,
                      duration: 0.4,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="block border-b border-hairline py-4 font-display text-[clamp(1.9rem,9vw,2.6rem)] leading-none tracking-[-0.02em]"
                    >
                      {item.label}
                    </Link>
                  </motion.li>
                ))}
              </ul>

              <div className="mt-10 pb-10">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    infant.open();
                  }}
                  className="btn btn-primary w-full justify-center"
                >
                  Start a project
                </button>
                <p className="mt-6 text-[12px] leading-relaxed text-ink-dim">
                  {site.role} · {site.location}
                </p>
              </div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
