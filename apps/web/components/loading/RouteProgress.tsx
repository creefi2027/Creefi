"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Thin brand-gradient bar across the top while an in-app navigation is in
 * flight. The App Router exposes no "navigation started" event, so the start is
 * taken from clicks on internal links; the finish is the URL actually changing.
 * A safety timeout clears it if a navigation never lands (e.g. a 404 that keeps
 * the same URL).
 */
function Progress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [width, setWidth] = useState(0);
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      clear();
      setState("loading");
      setWidth(12);
      timers.current.push(window.setTimeout(() => setWidth(45), 120));
      timers.current.push(window.setTimeout(() => setWidth(72), 600));
      timers.current.push(window.setTimeout(() => setWidth(88), 1800));
      timers.current.push(window.setTimeout(() => setState("idle"), 12000));
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Only the URL changing finishes the bar: adjusted during render when the
  // URL differs from the last one seen, then the fade-out is scheduled below.
  const url = `${pathname}?${searchParams.toString()}`;
  const [lastUrl, setLastUrl] = useState(url);
  if (url !== lastUrl) {
    setLastUrl(url);
    if (state === "loading") {
      setWidth(100);
      setState("done");
    }
  }

  useEffect(() => {
    if (state !== "done") return;
    clear();
    const t = window.setTimeout(() => setState("idle"), 320);
    return () => window.clearTimeout(t);
  }, [state]);

  useEffect(() => clear, []);

  if (state === "idle") return null;
  return (
    <div
      aria-hidden
      className="route-progress"
      style={{
        transform: `scaleX(${width / 100})`,
        opacity: state === "done" ? 0 : 1,
        transition: "transform 400ms cubic-bezier(0.22,1,0.36,1), opacity 300ms ease 120ms",
      }}
    />
  );
}

export function RouteProgress() {
  return (
    <Suspense fallback={null}>
      <Progress />
    </Suspense>
  );
}
