import Image from "next/image";
import type { LucideIcon } from "lucide-react";
import type { Photo } from "@/lib/photos";
import { cn } from "@/lib/utils";

export interface PhotoChip {
  icon: LucideIcon;
  label: string;
  sub?: string;
  /** Where the chip floats over the photo. */
  at: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  tone?: "light" | "navy";
}

const AT: Record<PhotoChip["at"], string> = {
  "top-left": "left-3 top-3 sm:left-4 sm:top-4",
  "top-right": "right-3 top-3 sm:right-4 sm:top-4",
  "bottom-left": "bottom-3 left-3 sm:bottom-4 sm:left-4",
  "bottom-right": "bottom-3 right-3 sm:bottom-4 sm:right-4",
};

/**
 * A real photograph with Creefi's glass layer on top: floating chips that
 * bob gently and a slow light sweep. Chips describe how Creefi works, never
 * the person in the photo (see lib/photos.ts).
 */
export function PhotoFrame({
  photo,
  chips = [],
  sizes,
  priority = false,
  className,
  imgClassName,
}: {
  photo: Photo;
  chips?: PhotoChip[];
  /** next/image sizes: how wide the frame renders at each breakpoint. */
  sizes: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
}) {
  return (
    <figure className={cn("pf relative isolate overflow-hidden rounded-[1.75rem] bg-[#0A1838]", className)}>
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        sizes={sizes}
        priority={priority}
        className={cn("object-cover", imgClassName)}
        style={{ objectPosition: photo.focus ?? "50% 50%" }}
      />
      <span aria-hidden className="pf-shade absolute inset-0" />
      <span aria-hidden className="pf-sheen absolute inset-0" />
      {chips.map((chip, i) => {
        const Icon = chip.icon;
        const navy = chip.tone === "navy";
        return (
          <span
            key={chip.label}
            aria-hidden
            className={cn(
              "pf-chip absolute z-[2] flex max-w-[78%] items-center gap-2.5 rounded-2xl border p-2 pr-3.5 backdrop-blur-md",
              navy
                ? "border-white/15 bg-[#0A1838]/70 text-white"
                : // on-light: keeps navy text when the frame sits inside a navy .bg-hero band
                  "on-light border-white/60 bg-white/80 text-[#0A1838] shadow-[0_18px_40px_-22px_rgba(6,22,63,0.7)]",
              AT[chip.at],
            )}
            style={{ animationDelay: `${i * -2.2}s` }}
          >
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-xl",
                navy ? "bg-white/15 text-[#01CFF0]" : "bg-[#EAF3FF] text-[#005BD6]",
              )}
            >
              <Icon className="size-4" />
            </span>
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-[13px] font-semibold">{chip.label}</span>
              {chip.sub && (
                <span className={cn("truncate text-[11px]", navy ? "text-[#C3D2EE]" : "text-[#4A5B7D]")}>{chip.sub}</span>
              )}
            </span>
          </span>
        );
      })}
    </figure>
  );
}
