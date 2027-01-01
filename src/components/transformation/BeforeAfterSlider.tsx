"use client";

import { useCallback, useRef, useState } from "react";
import type { Comparison } from "@/content/transformation";

/**
 * A draggable before-and-after frame.
 *
 * Both images are stacked and the "before" layer is clipped to the handle, so
 * dragging right uncovers the after. Works with a mouse, a finger and the
 * keyboard: arrows nudge, Home and End jump to either end.
 */
export default function BeforeAfterSlider({ comparison }: { comparison: Comparison }) {
  const [position, setPosition] = useState(50);
  const frame = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const moveTo = useCallback((clientX: number) => {
    const rect = frame.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(100, Math.max(0, next)));
  }, []);

  const start = (clientX: number) => {
    dragging.current = true;
    moveTo(clientX);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    start(event.clientX);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    moveTo(event.clientX);
  };

  const stop = () => {
    dragging.current = false;
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? 10 : 2;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      setPosition((value) => Math.max(0, value - step));
    } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      setPosition((value) => Math.min(100, value + step));
    } else if (event.key === "Home") {
      event.preventDefault();
      setPosition(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setPosition(100);
    }
  };

  const rounded = Math.round(position);

  return (
    <figure className="group">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-[15px] font-semibold tracking-[-0.01em]">{comparison.title}</h3>
        {comparison.conceptLabel ? (
          <span className="text-[10px] uppercase tracking-[0.22em] text-ink-soft">
            {comparison.conceptLabel}
          </span>
        ) : null}
      </div>
      {comparison.summary ? (
        <p className="mt-2 max-w-md text-[13px] leading-relaxed text-ink-dim">{comparison.summary}</p>
      ) : null}

      <div className="mt-5 flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-ink-dim">
        <span>{comparison.before.label}</span>
        <span>{comparison.after.label}</span>
      </div>

      <div
        ref={frame}
        className="relative mt-3 aspect-[16/10] w-full cursor-ew-resize touch-none select-none overflow-hidden rounded-lg border border-hairline bg-ink/5"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stop}
        onPointerCancel={stop}
        onPointerLeave={stop}
      >
        <img
          src={comparison.after.src}
          alt={comparison.after.alt}
          width={comparison.after.width}
          height={comparison.after.height}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <img
          src={comparison.before.src}
          alt={comparison.before.alt}
          width={comparison.before.width}
          height={comparison.before.height}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        />

        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 w-px bg-white/70 mix-blend-difference"
          style={{ left: `${position}%` }}
        />

        <button
          type="button"
          role="slider"
          aria-label={`Reveal the after: ${comparison.title}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={rounded}
          aria-valuetext={`${rounded}% before`}
          onKeyDown={onKeyDown}
          className="absolute top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/60 bg-white/85 text-[11px] font-semibold text-ink shadow-sm backdrop-blur focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
          style={{ left: `${position}%` }}
        >
          <span aria-hidden>↔</span>
        </button>
      </div>

      {comparison.before.note || comparison.after.note ? (
        <figcaption className="mt-4 grid gap-3 text-[12px] leading-relaxed text-ink-soft sm:grid-cols-2">
          <p>{comparison.before.note}</p>
          <p className="sm:text-right">{comparison.after.note}</p>
        </figcaption>
      ) : null}
    </figure>
  );
}
