"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const STATE_KEY = "__sk";
const STORAGE_KEY = "aadityad:scroll";
const MAX_STORED = 60;

const positions = new Map<string, number>();
let storageLoaded = false;
let keyCounter = 0;

let activePathname = "";
let activeKey = "";
let pendingRestore: { key: string; y: number; path: string } | null = null;
let stopRestoreGuard: (() => void) | null = null;

function normPath(path: string) {
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

function loadStorage() {
  if (storageLoaded || typeof window === "undefined") return;
  storageLoaded = true;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const entries = JSON.parse(raw) as [string, number][];
    for (const [k, v] of entries) {
      if (typeof k === "string" && typeof v === "number") positions.set(k, v);
    }
  } catch {
    // Storage may be unavailable; in-memory restoration still works.
  }
}

function persistStorage() {
  try {
    const entries = Array.from(positions.entries()).slice(-MAX_STORED);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore quota or privacy-mode storage errors.
  }
}

function getHistoryKey(state: unknown = typeof history !== "undefined" ? history.state : null): string | null {
  if (!state || typeof state !== "object") return null;
  const val = (state as Record<string, unknown>)[STATE_KEY];
  return typeof val === "string" ? val : null;
}

function makeKey(): string {
  return `${Date.now().toString(36)}-${(++keyCounter).toString(36)}`;
}

function tagHistoryEntry(existingKey?: string): string {
  const key = existingKey || makeKey();
  const prev = history.state && typeof history.state === "object" ? (history.state as Record<string, unknown>) : {};
  if (prev[STATE_KEY] !== key) {
    // Preserves Next.js internal state (__NA / __PRIVATE_NEXTJS_INTERNALS_TREE) without triggering a router update.
    history.replaceState({ ...prev, [STATE_KEY]: key }, "");
  }
  activeKey = key;
  return key;
}

function recordScroll(key: string, y: number) {
  loadStorage();
  positions.set(key, y);
  persistStorage();
}

function getSavedScroll(key: string): number | undefined {
  loadStorage();
  return positions.get(key);
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function scrollBehavior(instant?: boolean): ScrollBehavior {
  return instant || prefersReducedMotion() ? "instant" : "smooth";
}

export function smoothScrollToY(top: number, instant?: boolean) {
  stopRestoreGuard?.();
  window.scrollTo({ top, behavior: scrollBehavior(instant) });
}

export type JumpOptions = {
  /** True focuses the target's h1/h2 heading (or target itself); an element focuses that element directly. */
  focus?: boolean | HTMLElement;
  /** Update the URL via pushState or replaceState before scrolling. */
  history?: "push" | "replace";
  url?: string | URL;
  /** Force instant scroll even when reduced motion is off (e.g. skip links). */
  instant?: boolean;
};

/** Deliberate in-page jump: updates history, moves focus without scrolling, and scrolls smoothly unless reduced motion is set. */
export function jumpTo(element: HTMLElement, options: JumpOptions = {}) {
  stopRestoreGuard?.();

  // Save the outgoing history entry's scroll position before changing history.
  if (typeof window !== "undefined" && normPath(location.pathname) === activePathname) {
    const outKey = getHistoryKey() ?? tagHistoryEntry(activeKey || undefined);
    recordScroll(outKey, window.scrollY);
  }

  if (options.history && options.url) {
    const targetUrl = options.url instanceof URL ? options.url : new URL(options.url, location.href);
    if (options.history === "push") {
      if (location.href !== targetUrl.href) {
        history.pushState(null, "", targetUrl);
        tagHistoryEntry();
      }
    } else {
      const keepKey = getHistoryKey() ?? activeKey;
      history.replaceState(null, "", targetUrl);
      tagHistoryEntry(keepKey || undefined);
    }
  }

  if (options.focus) {
    const target = options.focus instanceof HTMLElement ? options.focus : (element.querySelector<HTMLElement>("h1, h2") ?? element);
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }

  element.scrollIntoView({ behavior: scrollBehavior(options.instant), block: "start" });
}

function runRestore(targetY: number, key: string) {
  stopRestoreGuard?.();

  const apply = () => {
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const desired = Math.min(targetY, maxY);
    if (Math.abs(window.scrollY - desired) > 1) {
      window.scrollTo({ top: desired, behavior: "instant" });
    }
  };

  let alive = true;
  let raf1 = 0;
  let raf2 = 0;
  let timer = 0;

  const finish = () => {
    if (!alive) return;
    alive = false;
    cancelAnimationFrame(raf1);
    cancelAnimationFrame(raf2);
    window.clearTimeout(timer);
    window.removeEventListener("scroll", onGuardScroll);
    window.removeEventListener("wheel", finish);
    window.removeEventListener("touchstart", finish);
    window.removeEventListener("pointerdown", finish);
    window.removeEventListener("keydown", finish);
    if (pendingRestore?.key === key) pendingRestore = null;
    if (stopRestoreGuard === finish) stopRestoreGuard = null;
    if (normPath(location.pathname) === activePathname) {
      recordScroll(key, window.scrollY);
    }
  };

  // If the browser fires a delayed fragment scroll (e.g. #walkthrough or #work) right after mount, win back the saved position.
  const onGuardScroll = () => {
    if (!alive) return;
    apply();
  };

  stopRestoreGuard = finish;
  apply();
  raf1 = requestAnimationFrame(() => {
    if (!alive) return;
    apply();
    raf2 = requestAnimationFrame(() => {
      if (!alive) return;
      apply();
    });
  });

  window.addEventListener("scroll", onGuardScroll, { passive: true });
  window.addEventListener("wheel", finish, { passive: true, once: true });
  window.addEventListener("touchstart", finish, { passive: true, once: true });
  window.addEventListener("pointerdown", finish, { passive: true, once: true });
  window.addEventListener("keydown", finish, { passive: true, once: true });
  timer = window.setTimeout(finish, 300);
}

function onAnchorClick(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(link instanceof HTMLAnchorElement)) return;
  // ProjectNav and HeroScene handle their own links.
  if (link.closest(".pn-sections, .scene")) return;
  if (link.hasAttribute("download") || (link.target && link.target !== "_self")) return;

  const url = new URL(link.href, location.href);
  if (!url.hash || url.origin !== location.origin || normPath(url.pathname) !== normPath(location.pathname)) return;
  const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
  if (!target) return;

  event.preventDefault();
  const isSkip = link.classList.contains("skip-link");
  jumpTo(target, {
    focus: isSkip ? target : true,
    history: "push",
    url,
    instant: isSkip,
  });
}

export default function ScrollJumps() {
  const pathname = usePathname();

  useEffect(() => {
    loadStorage();
    activePathname = normPath(location.pathname);
    activeKey = getHistoryKey() ?? tagHistoryEntry();
    recordScroll(activeKey, window.scrollY);

    let scrollFrame = 0;
    const flushScroll = () => {
      scrollFrame = 0;
      if (pendingRestore) return;
      if (normPath(location.pathname) !== activePathname) return;
      // Re-attach the key if an external replaceState (e.g. role filter) replaced history.state on the same page.
      const key = getHistoryKey() ?? tagHistoryEntry(activeKey || undefined);
      recordScroll(key, window.scrollY);
    };
    const onScroll = () => {
      if (pendingRestore) return;
      if (normPath(location.pathname) !== activePathname) return;
      const key = getHistoryKey() ?? tagHistoryEntry(activeKey || undefined);
      positions.set(key, window.scrollY);
      if (!scrollFrame) scrollFrame = requestAnimationFrame(flushScroll);
    };

    const onPopState = (event: PopStateEvent) => {
      const key = getHistoryKey(event.state) ?? getHistoryKey();
      const savedY = key ? getSavedScroll(key) : undefined;
      if (!key || savedY === undefined) return;
      const targetPath = normPath(location.pathname);
      pendingRestore = { key, y: savedY, path: targetPath };
      if (targetPath === activePathname) {
        activeKey = key;
        runRestore(savedY, key);
      }
    };

    const onPageHide = () => {
      if (pendingRestore || normPath(location.pathname) !== activePathname) return;
      const key = getHistoryKey() ?? activeKey;
      if (key) recordScroll(key, window.scrollY);
    };

    document.addEventListener("click", onAnchorClick, true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onPopState);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      if (scrollFrame) cancelAnimationFrame(scrollFrame);
      stopRestoreGuard?.();
      document.removeEventListener("click", onAnchorClick, true);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  useEffect(() => {
    const nextPath = normPath(pathname);
    activePathname = nextPath;

    if (pendingRestore && pendingRestore.path === nextPath) {
      const { key, y } = pendingRestore;
      activeKey = key;
      runRestore(y, key);
      return;
    }

    const key = getHistoryKey() ?? tagHistoryEntry();
    activeKey = key;
    recordScroll(key, window.scrollY);
  }, [pathname]);

  return null;
}
