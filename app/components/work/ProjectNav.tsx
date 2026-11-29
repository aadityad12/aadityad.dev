"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { jumpTo } from "../ScrollJumps";

/* How to move around a case study. On a wide screen it is a rail in the left margin that stays in view:
   the way back, the sections of this page (the one being read is marked), and every project.
   On a narrow screen the same three things sit in a bar at the bottom; sections and projects open as sheets. */

export type NavSection = { id: string; label: string };
export type NavProject = { id: string; title: string };

type Props = {
  current: string;
  back: string;
  sections: NavSection[];
  featured: NavProject[];
  more: NavProject[];
};

// A section counts as being read once its top has passed this line from the top of the viewport.
const READ_LINE = 140;

function useReading(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let on = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= READ_LINE) on = id;
      }
      // At the very bottom the last section is the one being read, even if it is short.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) on = ids[ids.length - 1];
      setActive(on);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ids]);
  return active;
}

/** Moves to a section and gives its heading focus, so keyboard and screen-reader users land where they asked. */
function goTo(e: React.MouseEvent, id: string, after?: () => void) {
  if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  const el = document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  const sheet = e.currentTarget.closest("dialog");
  sheet?.close();
  after?.();
  const go = () => jumpTo(el, { focus: true, history: "replace", url: `#${id}` });
  if (sheet) requestAnimationFrame(go);
  else go();
}

function BackArrow() {
  return (
    <svg className="pn-back-arrow" width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M13 8H3.5M7.5 4L3.5 8l4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Sections({ sections, active, onPick }: { sections: NavSection[]; active: string; onPick?: () => void }) {
  return (
    <ul className="pn-list">
      {sections.map((s) => (
        <li key={s.id}>
          <a href={`#${s.id}`} aria-current={s.id === active ? "location" : undefined} onClick={(e) => goTo(e, s.id, onPick)}>
            {s.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

function Projects({ current, featured, more }: Pick<Props, "current" | "featured" | "more">) {
  const group = (label: string, kind: "featured" | "more", list: NavProject[]) => (
    <div className={`pn-group pn-${kind}`}>
      <p className="pn-k">{label}</p>
      <ul className="pn-list">
        {list.map((p) => (
          <li key={p.id}>
            <Link href={`/work/${p.id}/`} aria-current={p.id === current ? "page" : undefined}>
              {p.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <div className="pn-groups">
      {group("Featured", "featured", featured)}
      {group("More work", "more", more)}
    </div>
  );
}

/** A sheet that rises from the bottom bar. A native dialog keeps focus inside and closes on Escape. */
function Sheet({ id, title, subtitle, open, onClose, children }: { id: string; title: string; subtitle?: string; open: boolean; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const isDesktop = matchMedia("(min-width: 1000px)").matches;
    if (open && !isDesktop && !d.open) d.showModal();
    if ((!open || isDesktop) && d.open) d.close();
  }, [open]);
  return (
    // The click handler only catches presses on the dimmed backdrop; keyboard users have Escape and the Close button.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      id={id}
      className="pn-sheet"
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        // A press on the dimmed backdrop (the dialog itself, outside its panel) closes it.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pn-sheet-in">
        <div className="pn-sheet-head">
          <div className="pn-sheet-title">
            <p>{title}</p>
            {subtitle && <span className="pn-cur">{subtitle}</span>}
          </div>
          <button type="button" className="pn-close" onClick={onClose}>Close</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export default function ProjectNav({ current, back, sections, featured, more }: Props) {
  const key = sections.map((s) => s.id).join("|");
  const ids = useMemo(() => key.split("|"), [key]);
  const active = useReading(ids);
  const [sheet, setSheet] = useState<null | "sections" | "projects">(null);
  const close = () => setSheet(null);
  const currentTitle = useMemo(() => [...featured, ...more].find((p) => p.id === current)?.title, [featured, more, current]);

  // Close any open mobile sheet if the layout crosses to desktop rail width so no hidden modal stays inert.
  useEffect(() => {
    const mq = matchMedia("(min-width: 1000px)");
    const onChange = () => {
      if (mq.matches) setSheet(null);
    };
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <>
      <aside className="pn-rail" aria-label="Project navigation">
        <Link className="pn-back" href={back}>
          <BackArrow />
          <span className="pn-back-label">All work</span>
        </Link>
        <nav className="pn-block pn-sections" aria-labelledby="pn-h-page">
          <div className="pn-page-head">
            <p className="pn-h" id="pn-h-page">On this page</p>
            {currentTitle && <p className="pn-cur">{currentTitle}</p>}
          </div>
          <Sections sections={sections} active={active} />
        </nav>
        <nav className="pn-block pn-projects" aria-labelledby="pn-h-projects">
          <p className="pn-h" id="pn-h-projects">All projects</p>
          <Projects current={current} featured={featured} more={more} />
        </nav>
      </aside>

      <nav className="pn-bar" aria-label="Project navigation">
        <Link href={back}>
          <BackArrow />
          <span>All work</span>
        </Link>
        <button type="button" aria-haspopup="dialog" aria-expanded={sheet === "sections"} onClick={() => setSheet("sections")}>
          Sections
        </button>
        <button type="button" aria-haspopup="dialog" aria-expanded={sheet === "projects"} onClick={() => setSheet("projects")}>
          Projects
        </button>
      </nav>
      <Sheet id="pn-sections" title="On this page" subtitle={currentTitle} open={sheet === "sections"} onClose={close}>
        <div className="pn-sections">
          <Sections sections={sections} active={active} onPick={close} />
        </div>
      </Sheet>
      <Sheet id="pn-projects" title="All projects" open={sheet === "projects"} onClose={close}>
        <div className="pn-projects">
          <Projects current={current} featured={featured} more={more} />
        </div>
      </Sheet>
    </>
  );
}
