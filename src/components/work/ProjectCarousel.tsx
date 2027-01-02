"use client";

import Image from "next/image";
import CoverImage from "./CoverImage";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { showcase } from "@/content/projects";
import type { ShowcaseProject } from "@/content/projects";

/**
 * Five projects on a cylinder inside a perspective stage.
 *
 * The ring holds one rotation value and everything else is derived from it:
 * each card's offset from the front decides its turn, scale, opacity, lift and
 * depth. Motion runs on a critically damped spring rather than a tween, so a
 * throw carries its momentum and settles instead of stopping dead.
 */

const DEFAULT_COUNT = showcase.length;
const DEFAULT_STEP = 360 / DEFAULT_COUNT;
const DEG_PER_PX = 0.26;
const AUTOPLAY_MS = 6200;
const IDLE_MS = 5200;
const TAP_SLOP = 8;
const CLICK_GRACE = 350;

/** Signed shortest angle, -180 to 180. */
const wrap = (deg: number) => (((deg + 180) % 360) + 360) % 360 - 180;

const indexAt = (angle: number, step = DEFAULT_STEP, count = DEFAULT_COUNT) =>
  ((Math.round(-angle / step) % count) + count) % count;

export default function ProjectCarousel({ projects }: { projects?: ShowcaseProject[] } = {}) {
  // Content arrives from the CMS; the bundled showcase is the fallback.
  const items = projects && projects.length > 0 ? projects : showcase;
  const COUNT = items.length || DEFAULT_COUNT;
  const STEP = 360 / COUNT;
  const stage = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLUListElement>(null);

  const angle = useRef(0);
  const target = useRef(0);
  const velocity = useRef(0);
  const dragging = useRef(false);
  const pointer = useRef({ x: 0, angle: 0, moved: 0, lastX: 0, lastT: 0 });
  const dragEndedAt = useRef(0);
  const interactedAt = useRef(0);
  const active = useRef(0);
  const reduce = useRef(false);
  const onScreen = useRef(true);
  const filtersOn = useRef(true);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  /** Write the ring and every card's derived style. Transforms only. */
  const paint = useCallback(() => {
    const ringEl = ring.current;
    if (!ringEl) return;

    ringEl.style.transform = `rotateY(${angle.current}deg)`;

    const slots = ringEl.children;

    for (let i = 0; i < slots.length; i += 1) {
      const face = (slots[i] as HTMLElement).firstElementChild as HTMLElement | null;
      if (!face) continue;

      const offset = wrap(i * STEP + angle.current);
      const distance = Math.min(1, Math.abs(offset) / 180);
      const front = Math.abs(offset) < STEP / 2;

      face.style.opacity = String(1 - distance * 0.5);
      // Cards sit radially on the cylinder, but one 72 degrees round would be
      // edge-on. Counter-rotating by part of the offset keeps it a readable,
      // angled card while the ring stays a ring.
      face.style.transform =
        `translateY(${(distance * 16).toFixed(2)}px) ` +
        `rotateY(${(-offset * 0.6).toFixed(2)}deg) ` +
        `scale(${(1.12 - distance * 0.2).toFixed(3)})`;
      face.style.zIndex = String(1000 - Math.round(distance * 900));

      if (filtersOn.current) {
        face.style.filter =
          `brightness(${(1 - distance * 0.32).toFixed(3)}) ` +
          `saturate(${(1 - distance * 0.16).toFixed(3)})`;
      }

      const flag = front ? "true" : "false";
      if (face.dataset.active !== flag) face.dataset.active = flag;
    }
  }, []);

  /** Spring the ring toward its target, once per frame. */
  useEffect(() => {
    const tick = (_time: number, deltaTime: number) => {
      if (!onScreen.current) return;

      const dt = Math.min(deltaTime / 1000, 0.05);

      if (reduce.current) {
        angle.current = target.current;
        velocity.current = 0;
      } else if (dragging.current) {
        // Follow the finger closely, but never exactly, so it reads as weight.
        angle.current += (target.current - angle.current) * Math.min(1, dt * 18);
      } else {
        // Critically damped: arrives quickly, settles without bouncing.
        const stiffness = 110;
        const damping = 20;
        const accel =
          (target.current - angle.current) * stiffness - velocity.current * damping;
        velocity.current += accel * dt;
        angle.current += velocity.current * dt;

        if (
          Math.abs(target.current - angle.current) < 0.02 &&
          Math.abs(velocity.current) < 0.4
        ) {
          angle.current = target.current;
          velocity.current = 0;
        }
      }

      paint();

      const next = indexAt(angle.current);
      if (next !== active.current) {
        active.current = next;
        setIndex(next);
      }
    };

    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [paint]);

  const goTo = useCallback(
    (i: number) => {
      const n = ((i % COUNT) + COUNT) % COUNT;
      const wanted = -n * STEP;
      target.current = angle.current + wrap(wanted - angle.current);
      if (reduce.current) {
        angle.current = target.current;
        velocity.current = 0;
        paint();
      }
      interactedAt.current = Date.now();
    },
    [paint],
  );

  const step = useCallback(
    (direction: 1 | -1) => {
      // Base on the target, not the current angle, so fast clicks accumulate.
      const slot = Math.round(-target.current / STEP);
      target.current = -(slot + direction) * STEP;
      if (reduce.current) {
        angle.current = target.current;
        velocity.current = 0;
        paint();
      }
      interactedAt.current = Date.now();
    },
    [paint],
  );

  /** Card width and ring radius for the current viewport. */
  const measure = useCallback(() => {
    const el = stage.current;
    if (!el) return;

    const vw = window.innerWidth;
    const mobile = vw < 640;
    const perspective = mobile ? 1500 : 1250;
    const ringFactor = mobile ? 1.34 : 1.54;
    const perWidth = ringFactor / (2 * Math.tan(Math.PI / COUNT));
    const activeScale = 1.12;

    // The front card is magnified by the perspective, so it is the projected
    // width, not the layout width, that has to fit the viewport. Solve for the
    // card width whose magnified size lands inside the gutter, rather than
    // shrinking the ring and then hiding whatever overflows.
    const gutter = mobile ? 0.84 : 0.62;
    const target = Math.min(vw * gutter, mobile ? 358 : 470);
    const cardW = Math.round(
      (target * perspective) / (activeScale * perspective + perWidth * target),
    );
    const radius = Math.round(cardW * perWidth);

    el.style.setProperty("--card-w", `${cardW}px`);
    el.style.setProperty("--carousel-radius", `${radius}px`);
    el.style.setProperty("--stage-perspective", `${perspective}px`);

    // Filters on five large cards are cheap on a desktop and not on a phone.
    const next = vw >= 768;
    if (next !== filtersOn.current) {
      filtersOn.current = next;
      if (!next) {
        ring.current
          ?.querySelectorAll<HTMLElement>("[data-face]")
          .forEach((face) => {
            face.style.filter = "";
          });
      }
    }

    paint();
    el.dataset.ready = "true";
  }, [paint]);

  useEffect(() => {
    measure();

    const el = stage.current;
    const observer = new ResizeObserver(() => measure());
    if (el) observer.observe(el);
    window.addEventListener("resize", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        onScreen.current = entry.isIntersecting;
      },
      { rootMargin: "160px" },
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduce.current = query.matches;

    const onChange = () => {
      reduce.current = query.matches;
    };
    query.addEventListener("change", onChange);

    return () => query.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const el = stage.current;
    if (el) el.style.setProperty("--accent", items[index].accent);
  }, [index]);

  /** Horizontal wheel turns the ring; vertical wheel keeps scrolling the page. */
  useEffect(() => {
    const el = stage.current;
    if (!el) return;

    let carry = 0;
    const onWheel = (event: WheelEvent) => {
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!horizontal) return;

      event.preventDefault();
      carry += event.deltaX;

      if (Math.abs(carry) > 48) {
        step(carry > 0 ? 1 : -1);
        carry = 0;
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [step]);

  useEffect(() => {
    if (paused || hovering || reduce.current) return;

    const id = window.setInterval(() => {
      if (document.hidden) return;
      if (Date.now() - interactedAt.current < IDLE_MS) return;
      step(1);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(id);
  }, [paused, hovering, step]);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    dragging.current = true;
    setIsDragging(true);
    velocity.current = 0;
    target.current = angle.current;
    pointer.current = {
      x: event.clientX,
      angle: angle.current,
      moved: 0,
      lastX: event.clientX,
      lastT: event.timeStamp,
    };
    interactedAt.current = event.timeStamp;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;

    const p = pointer.current;
    const dx = event.clientX - p.x;
    p.moved = Math.max(p.moved, Math.abs(dx));
    target.current = p.angle + dx * DEG_PER_PX;

    const now = event.timeStamp;
    const dt = Math.max(8, now - p.lastT);
    velocity.current = ((event.clientX - p.lastX) * DEG_PER_PX) / dt;
    p.lastX = event.clientX;
    p.lastT = now;
  };

  const onPointerUp = (event?: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;

    dragging.current = false;
    setIsDragging(false);

    // Project the throw forward, capped so a flick never spins the ring twice.
    const throwDeg = Math.max(
      -STEP * 1.6,
      Math.min(STEP * 1.6, velocity.current * 150),
    );
    const projected = angle.current + throwDeg;
    const slot = Math.round(-projected / STEP);
    const snapped = -slot * STEP;

    // Take the equivalent angle nearest where we already are.
    target.current = snapped + 360 * Math.round((angle.current - snapped) / 360);

    dragEndedAt.current = event?.timeStamp ?? Number.POSITIVE_INFINITY;
    interactedAt.current = dragEndedAt.current;
  };

  const onCardClick = (event: React.MouseEvent, i: number) => {
    const justDragged =
      event.timeStamp - dragEndedAt.current < CLICK_GRACE &&
      pointer.current.moved > TAP_SLOP;

    if (justDragged) {
      event.preventDefault();
      return;
    }

    // An off-centre card turns to the front rather than navigating.
    if (i !== active.current) {
      event.preventDefault();
      goTo(i);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goTo(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(COUNT - 1);
    }
  };

  return (
    <div className="carousel">
      <div className="carousel-clip">
        <div
          ref={stage}
          className="carousel-stage"
          data-dragging={isDragging}
          role="group"
          aria-roledescription="carousel"
          aria-label="Selected work"
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerEnter={() => setHovering(true)}
          onPointerLeave={() => {
            setHovering(false);
            onPointerUp();
          }}
          onFocus={() => setHovering(true)}
          onBlur={() => setHovering(false)}
          onKeyDown={onKeyDown}
        >
          <span aria-hidden className="carousel-floor" />

          <ul ref={ring} className="carousel-ring">
            {items.map((project, i) => (
              <li
                key={project.slug}
                className="carousel-slot"
                style={{ "--slot-angle": `${i * STEP}deg` } as React.CSSProperties}
              >
                <div className="carousel-face" data-face data-active="false">
                  <Link
                    href={`/work/${project.slug}`}
                    className="carousel-card"
                    draggable={false}
                    onDragStart={(event) => event.preventDefault()}
                    onClick={(event) => onCardClick(event, i)}
                    onFocus={() => {
                      if (i !== active.current) goTo(i);
                    }}
                    aria-current={i === index ? "true" : undefined}
                  >
                    <span className="carousel-art">
                      {project.cover ? (
                        <CoverImage
                          src={project.cover.src}
                          alt={project.cover.alt}
                          slug={project.slug}
                          sizes="(max-width: 640px) 66vw, 380px"
                        />
                      ) : (
                        <>
                          <span aria-hidden className="carousel-grid" />
                          <span className="carousel-mark">{project.monogram}</span>
                          <span className="carousel-pending">
                            Screenshot pending
                          </span>
                        </>
                      )}
                      <span aria-hidden className="carousel-sheen" />
                    </span>

                    <span className="carousel-copy">
                      <span className="carousel-category">{project.category}</span>
                      <span className="carousel-title">{project.name}</span>
                      <span className="carousel-focus">{project.focus}</span>
                      <span className="carousel-foot">
                        <span className="carousel-status">
                          {project.status === "to confirm"
                            ? "To confirm"
                            : project.status}
                        </span>
                        <span className="carousel-go">Case study</span>
                      </span>
                    </span>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="carousel-controls">
        <div className="carousel-group">
          <button
            type="button"
            className="carousel-control"
            onClick={() => step(-1)}
            aria-label="Previous project"
          >
            <svg viewBox="0 0 16 16" aria-hidden width="14" height="14">
              <path
                d="M10 3 5 8l5 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            className="carousel-control"
            onClick={() => step(1)}
            aria-label="Next project"
          >
            <svg viewBox="0 0 16 16" aria-hidden width="14" height="14">
              <path
                d="M6 3l5 5-5 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div className="carousel-group" role="tablist" aria-label="Choose a project">
          {items.map((project, i) => (
            <button
              key={project.slug}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={project.name}
              className="carousel-dot"
              onClick={() => goTo(i)}
            />
          ))}
        </div>

        <div className="carousel-group">
          <span className="carousel-count" aria-hidden>
            {String(index + 1).padStart(2, "0")} / {String(COUNT).padStart(2, "0")}
          </span>
          <button
            type="button"
            className="carousel-control"
            onClick={() => setPaused((value) => !value)}
            aria-pressed={paused}
            aria-label={
              paused ? "Resume automatic rotation" : "Pause automatic rotation"
            }
          >
            {paused ? (
              <svg viewBox="0 0 16 16" aria-hidden width="12" height="12">
                <path d="M4 3l9 5-9 5z" fill="currentColor" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" aria-hidden width="12" height="12">
                <path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {`${items[index].name}, project ${index + 1} of ${COUNT}`}
      </p>
    </div>
  );
}
