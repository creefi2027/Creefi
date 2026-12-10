import Link from "next/link";
import { BrandMark } from "@/components/brand/BrandMark";
import { cn } from "@/lib/utils";

/**
 * Mark + wordmark. The wordmark is Space Grotesk, per the brand guidelines
 * ("pair with the wordmark in Space Grotesk"). On dark surfaces pass
 * tone="light": the mark moves onto a light plate and the wordmark turns white.
 */
export function Logo({
  className,
  href = "/",
  tone = "dark",
  size = 34,
  plate,
}: {
  className?: string;
  href?: string;
  tone?: "dark" | "light";
  size?: number;
  /** Defaults to true on dark (brand guide: light plate behind the mark on dark). */
  plate?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn("group inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01CFF0]", className)}
      aria-label="Creefi home"
    >
      <BrandMark
        size={size}
        plate={plate ?? tone === "light"}
        decorative
        priority
        className={cn(
          "transition-transform duration-300 group-hover:rotate-[-8deg] motion-reduce:transition-none",
          tone === "light" && "rounded-xl",
        )}
      />
      <span
        className={cn(
          "font-wordmark text-xl font-bold transition-colors duration-300",
          tone === "light" ? "text-white" : "text-[#0A1838]",
        )}
      >
        Creefi
      </span>
    </Link>
  );
}
