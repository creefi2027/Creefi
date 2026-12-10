import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The founder-supplied Creefi mark (source/brand/creefi-mark-original-4096.png),
 * exported with a transparent background by scripts/brand/make-logo-assets.mjs.
 * Never redrawn or recoloured (brand guidelines §01).
 *
 * `plate` puts the mark on a light glass plate — required on dark backgrounds
 * ("don't place on dark backgrounds without a light plate"). Minimum render
 * size is 24px (guidelines: the channel closes up below that).
 */
export function BrandMark({
  size = 36,
  plate = false,
  className,
  priority = false,
  decorative = false,
}: {
  size?: number;
  plate?: boolean;
  className?: string;
  priority?: boolean;
  decorative?: boolean;
}) {
  const px = Math.max(24, size);
  const src = px <= 32 ? "/brand/creefi-mark-64.png" : px <= 128 ? "/brand/creefi-mark-256.png" : px <= 256 ? "/brand/creefi-mark-512.png" : "/brand/creefi-mark-1024.png";
  const img = (
    <Image
      src={src}
      alt={decorative ? "" : "Creefi"}
      width={px}
      height={px}
      priority={priority}
      className={cn("select-none", !plate && className)}
      draggable={false}
    />
  );
  if (!plate) return img;
  return (
    <span
      className={cn("glass-plate inline-grid shrink-0 place-items-center rounded-2xl", className)}
      style={{ width: px + Math.round(px * 0.35), height: px + Math.round(px * 0.35) }}
    >
      {img}
    </span>
  );
}
