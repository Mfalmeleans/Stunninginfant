"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import InfantChat from "./InfantChat";

type InfantContextValue = {
  open: () => void;
  close: () => void;
  isOpen: boolean;
  enabled: boolean;
};

const InfantContext = createContext<InfantContextValue>({
  open: () => {},
  close: () => {},
  isOpen: false,
  enabled: false,
});

export function useInfant(): InfantContextValue {
  return useContext(InfantContext);
}

/**
 * Wraps the whole site so any "Start a project" button can open Infant.
 * When ANTHROPIC_API_KEY is not configured the button keeps its old job and
 * scrolls to the contact form, so the CTA never dead-ends.
 */
export default function InfantProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  const open = useCallback(() => {
    if (!enabled) {
      const target = document.getElementById("contact");
      if (target) target.scrollIntoView({ behavior: "smooth" });
      else router.push("/#contact");
      return;
    }
    setIsOpen(true);
  }, [enabled, router]);

  const close = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    const handler = () => open();
    window.addEventListener("infant:open", handler);
    return () => window.removeEventListener("infant:open", handler);
  }, [open]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [isOpen, close]);

  const value = useMemo(() => ({ open, close, isOpen, enabled }), [open, close, isOpen, enabled]);

  return (
    <InfantContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {isOpen ? (
          <motion.div
            key="infant-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Chat with Infant, the AI project assistant"
            className="fixed inset-0 z-[90] flex items-stretch justify-end bg-void/70 backdrop-blur-sm sm:items-center sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) close();
            }}
          >
            <motion.div
              className="flex h-[100svh] w-full flex-col overflow-hidden border border-hairline bg-surface shadow-2xl sm:h-[min(700px,calc(100svh-3rem))] sm:w-[420px] sm:rounded-3xl"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <InfantChat variant="overlay" onClose={close} />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </InfantContext.Provider>
  );
}
