"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import type { Beat } from "../../content";
import type { FigureProps } from "../../figures";
import { Fig } from "../parts";
import { jumpTo, smoothScrollToY } from "../ScrollJumps";

type ReelProps = {
  beats: Beat[];
  figure: ComponentType<FigureProps>;
  title: string;
  caption: string;
};

const READING_LINE = 0.5;
// Cap the reading line so 1440px-tall monitors do not start inside beat 0 at scrollY 0;
// identical to 0.5 * vh on 800-1080px screens.
const MAX_READING_LINE = 560;
const readingLine = () => Math.min(window.innerHeight * READING_LINE, MAX_READING_LINE);
const FORM_CONTROL = 'input, textarea, select, [contenteditable], [role="slider"], [role="spinbutton"], [role="listbox"]';
const SPACE_INTERACTIVE = `${FORM_CONTROL}, button, a[href], summary, [role="button"], [role="tab"], [role="link"], [role="checkbox"], [role="switch"], [role="radio"]`;

export default function Reel({ beats, figure: F, title, caption }: ReelProps) {
  // Before the first step reaches the reading line the figure is whole and live, so the page never opens on a half-drawn figure.
  const [active, setActive] = useState<number | null>(null);
  // "Try it yourself" frees the figure in place until the visitor goes back to the walkthrough.
  const [free, setFree] = useState(false);
  const [wide, setWide] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tryBtn = useRef<HTMLButtonElement>(null);
  const freeRef = useRef(free);

  useEffect(() => {
    freeRef.current = free;
  }, [free]);

  // Sticky storytelling only at desktop rail width (>= 1000 px); narrower screens get the figure once, free.
  useEffect(() => {
    const mq = matchMedia("(min-width: 1000px)");
    const sync = () => {
      if (!mq.matches && document.activeElement === tryBtn.current) {
        stage.current?.focus({ preventScroll: true });
      }
      setWide(mq.matches);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!wide) return;
    const items = list.current?.querySelectorAll<HTMLElement>(".reel-beat");
    if (!items?.length) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      if (window.scrollY <= 4) {
        if (!freeRef.current && document.activeElement === tryBtn.current) {
          stage.current?.focus({ preventScroll: true });
        }
        setActive(null);
        return;
      }
      const line = readingLine();
      let index = 0;
      for (const item of items) {
        const { top, bottom } = item.getBoundingClientRect();
        if (top <= line && line < bottom) {
          setActive(index);
          return;
        }
        index++;
      }
      if (!freeRef.current && document.activeElement === tryBtn.current) {
        stage.current?.focus({ preventScroll: true });
      }
      setActive(null);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [beats.length, wide]);

  // Keyboard paging through the sticky story lands on every beat instead of skipping beats.
  useEffect(() => {
    if (!wide || free) return;
    let pending: { index: number; until: number } | null = null;
    const clearPending = () => {
      pending = null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const isPageDown = e.key === "PageDown";
      const isPageUp = e.key === "PageUp";
      const isSpace = e.key === " ";
      if (!isPageDown && !isPageUp && !isSpace) return;
      if (document.querySelector("dialog:modal")) return;

      const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (focused) {
        if (focused.isContentEditable || focused.closest(isSpace ? SPACE_INTERACTIVE : FORM_CONTROL)) return;
      }

      const items = list.current?.querySelectorAll<HTMLElement>(".reel-beat");
      if (!items?.length) return;

      const dir = isPageDown || (isSpace && !e.shiftKey) ? 1 : -1;
      const vh = window.innerHeight;
      const line = readingLine();
      const curY = window.scrollY;

      const ranges = Array.from(items, (item) => {
        const r = item.getBoundingClientRect();
        const docTop = r.top + curY;
        const start = docTop - line;
        const end = docTop + r.height - line;
        const center = Math.max(0, Math.round(docTop + r.height / 2 - line));
        return { start, end, center };
      });

      const now = performance.now();
      let current = -1;
      if (pending && now < pending.until) {
        current = pending.index;
      } else {
        pending = null;
        for (let i = 0; i < ranges.length; i++) {
          if (curY >= ranges[i].start - 1 && curY < ranges[i].end - 1) {
            current = i;
            break;
          }
        }
      }

      let nextIndex = -1;
      const pageStep = vh * 0.9;
      if (current >= 0) {
        const candidate = current + dir;
        if (candidate >= 0 && candidate < ranges.length) {
          nextIndex = candidate;
        }
      } else if (dir > 0 && curY < ranges[0].start && curY + pageStep >= ranges[0].end) {
        // Prevent a native PageDown from above the story from overshooting the first beat.
        nextIndex = 0;
      } else if (dir < 0 && curY >= ranges[ranges.length - 1].end && curY - pageStep < ranges[ranges.length - 1].start) {
        // Prevent a native PageUp from below the story from overshooting the last beat.
        nextIndex = ranges.length - 1;
      }

      if (nextIndex < 0) return;

      e.preventDefault();
      pending = { index: nextIndex, until: now + 600 };
      smoothScrollToY(ranges[nextIndex].center);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("wheel", clearPending, { passive: true });
    window.addEventListener("touchstart", clearPending, { passive: true });
    window.addEventListener("pointerdown", clearPending, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", clearPending);
      window.removeEventListener("touchstart", clearPending);
      window.removeEventListener("pointerdown", clearPending);
    };
  }, [beats.length, wide, free]);

  // Freed, the figure stops following the walkthrough and scrolls like the page, so a tall figure is never cut off.
  const toggle = () => {
    const next = !free;
    setFree(next);
    if (next) {
      requestAnimationFrame(() => {
        if (stage.current) jumpTo(stage.current, { focus: stage.current });
      });
    } else {
      stage.current?.focus({ preventScroll: true });
    }
  };

  const beat = wide && !free ? active : null;

  return (
    <section className="reel" aria-labelledby="reel-h" data-mode={beat === null ? "free" : "beat"} data-freed={free || undefined}>
      <h2 id="reel-h" className="visually-hidden">{title} highlights</h2>
      <div className="reel-figure">
        <div className="reel-stage" ref={stage} tabIndex={-1}>
          <Fig caption={caption}>
            <F beat={beat} />
          </Fig>
        </div>
        {wide && (active !== null || free) && (
          <p className="reel-try">
            <button ref={tryBtn} type="button" className="btn quiet small" aria-pressed={free} onClick={toggle}>
              {free ? "Back to the walkthrough" : "Try it yourself"}
            </button>
          </p>
        )}
      </div>
      <ol className="reel-beats" ref={list}>
        {beats.map((b, i) => (
          <li key={i} className="reel-beat" aria-current={beat === i ? "step" : undefined}>
            <div>
              <h3>{b.title}</h3>
              <p>{b.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
