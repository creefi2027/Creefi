import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * A point of light travelling along its container's border.
 * Adapted from Magic UI "Border Beam" (via 21st.dev). The styling lives in
 * globals.css (.border-beam) so it degrades cleanly: browsers without
 * offset-path rect() and reduced-motion visitors simply see no beam.
 * Parent must be `relative` with a border radius.
 */
export function BorderBeam({
  className,
  size = 180,
  duration = 12,
  anchor = 90,
  borderWidth = 1.5,
  colorFrom = "#01CFF0",
  colorTo = "#005BD6",
  delay = 0,
}: {
  className?: string;
  size?: number;
  duration?: number;
  anchor?: number;
  borderWidth?: number;
  colorFrom?: string;
  colorTo?: string;
  delay?: number;
}) {
  return (
    <div
      aria-hidden
      className={cn("border-beam", className)}
      style={
        {
          "--size": size,
          "--duration": duration,
          "--anchor": anchor,
          "--border-width": borderWidth,
          "--color-from": colorFrom,
          "--color-to": colorTo,
          "--delay": `-${delay}s`,
        } as CSSProperties
      }
    />
  );
}
