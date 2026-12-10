import { HeroArt, type HeroArtKind } from "./HeroArt";
import { cn } from "@/lib/utils";

/**
 * Light "sky" hero for inner pages (v6): airy blue gradient with a mist floor,
 * big navy headline on the left and a per-page glass scene (HeroArt) on the right. The
 * floating pill header sits over its top edge (-mt/pt equal the header's 76px).
 */
export function PageHero({
  eyebrow,
  title,
  description,
  children,
  className,
  art = "channel",
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  /** Which glass scene sits on the right: one per page, about what that page explains. */
  art?: HeroArtKind;
  /** Retired in v4 (straight section edges); kept so existing calls compile. */
  divider?: "connector" | "arc" | "liquid";
}) {
  return (
    <section className={cn("bg-sky hero-band -mt-[76px] overflow-hidden pt-[76px]", className)}>
      <div className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:grid-cols-[1.35fr_1fr] lg:px-8">
        <div className="flex flex-col items-start gap-6">
          {eyebrow && <span className="chip-glass">{eyebrow}</span>}
          <h1 className="text-ink text-[2.6rem] font-bold leading-[1.02] tracking-[-0.04em] sm:text-6xl lg:text-[4.25rem]">
            {title}
          </h1>
          {description && (
            <p className="max-w-2xl text-lg leading-relaxed text-[#46587d] sm:text-xl">{description}</p>
          )}
          {children}
        </div>
        <HeroArt kind={art} className="mx-auto hidden w-full max-w-[420px] lg:block" />
      </div>
    </section>
  );
}
