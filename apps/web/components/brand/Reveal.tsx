import { cn } from "@/lib/utils";

/**
 * Reveal-on-scroll as a CSS progressive enhancement.
 *
 * Content is server-rendered VISIBLE. Browsers that support scroll-driven
 * animations (animation-timeline: view()) fade/rise it in as it enters the
 * viewport; everything else simply shows it. Nothing depends on JavaScript,
 * so a slow bundle, a crawler or a hydration error can never leave a section
 * invisible. `mode="load"` plays a short time-based entrance instead (for
 * above-the-fold hero content). Both are disabled under prefers-reduced-motion.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  as = "div",
  mode = "scroll",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li" | "section";
  mode?: "scroll" | "load";
}) {
  const Comp = as;
  const style = {
    "--reveal-delay": `${delay}s`,
    "--reveal-shift": `${Math.round(Math.min(delay, 0.4) * 60)}%`,
  } as React.CSSProperties;
  return (
    <Comp className={cn(mode === "load" ? "reveal-load" : "reveal", className)} style={style}>
      {children}
    </Comp>
  );
}
