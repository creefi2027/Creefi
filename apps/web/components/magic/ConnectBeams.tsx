"use client";

import { createRef, forwardRef, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import {
  LockKeyholeIcon,
  MessagesSquareIcon,
  ShoppingBagIcon,
  SparklesIcon,
  StoreIcon,
  UtensilsIcon,
} from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { TierBadge } from "@/components/creefi/TierBadge";
import type { Tier } from "@/lib/creatorsData";
import { cn } from "@/lib/utils";
import { AnimatedBeam } from "./AnimatedBeam";

const Node = forwardRef<HTMLDivElement, { children: ReactNode; label: string; className?: string; lit?: boolean }>(
  function Node({ children, label, className, lit }, ref) {
    return (
      <div className="flex flex-col items-center gap-2">
        <div
          ref={ref}
          data-lit={lit === undefined ? undefined : String(lit)}
          className={cn(
            "chan-node relative z-[2] grid size-12 place-items-center rounded-2xl border border-[#E3ECFA] bg-white shadow-[0_8px_24px_-14px_rgba(1,42,166,0.45)] sm:size-14",
            className,
          )}
        >
          {children}
        </div>
        <span className="max-w-[6.5rem] text-center text-[11px] font-medium leading-tight text-[#33476E] sm:text-xs">
          {label}
        </span>
      </div>
    );
  },
);

const BRANDS = [
  { icon: UtensilsIcon, label: "Cloud kitchen, Kolkata" },
  { icon: ShoppingBagIcon, label: "D2C skincare" },
  { icon: StoreIcon, label: "Local retailer" },
];
const CREATORS: { tier: Tier; initials: string; label: string }[] = [
  { tier: "nano", initials: "AR", label: "Food · Howrah" },
  { tier: "micro", initials: "PS", label: "Beauty · Pune" },
  { tier: "nano", initials: "KD", label: "Vernacular · Siliguri" },
];

const STEP_MS = 4500;

/**
 * "The channel, end to end": three steps on the left play in turn, and the
 * diagram on the right lights the part of the channel each step is about.
 * Beams are decorative; the step text carries the meaning, so nothing depends
 * on seeing the motion. Autoplay pauses off-screen and under reduced motion.
 */
export function ConnectBeams({
  protectedCredits,
  responseWindowHours,
  header,
  footer,
}: {
  protectedCredits: boolean;
  responseWindowHours: number;
  header?: ReactNode;
  footer?: ReactNode;
}) {
  const section = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const hub = useRef<HTMLDivElement>(null);
  // One stable ref per node, created once. Held in state (not an array of
  // useRef calls) so the list is plain data the render can index into.
  const [brandRefs] = useState(() => BRANDS.map(() => createRef<HTMLDivElement>()));
  const [creatorRefs] = useState(() => CREATORS.map(() => createRef<HTMLDivElement>()));

  const reduce = useReducedMotion();
  const inView = useInView(section, { margin: "-20% 0px" });
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (reduce || !inView) return;
    const id = window.setTimeout(() => setActive((v) => (v + 1) % 3), STEP_MS);
    return () => window.clearTimeout(id);
  }, [active, reduce, inView]);

  const steps = [
    {
      icon: SparklesIcon,
      tag: "Brief sent",
      title: protectedCredits ? "Brand sends a brief, one credit reserved" : "Brand sends a brief for one credit",
      body: protectedCredits
        ? `Locked, not spent: used only when the request is accepted within ${responseWindowHours} hours. Otherwise it comes back.`
        : "Charged on send, before any contact exists. No commission on the deal afterwards.",
    },
    {
      icon: MessagesSquareIcon,
      tag: "Chat open",
      title: "Creator says yes, chat opens",
      body: "A private in-platform thread. Declining costs the creator nothing.",
    },
    {
      icon: LockKeyholeIcon,
      tag: "Creator's grant",
      title: "Contact moves only on the creator's grant",
      body: "Phone, email and handle stay gated until the creator chooses which fields to share.",
    },
  ];
  const current = steps[active];

  return (
    <div ref={section} className="grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      <div className="flex flex-col gap-8">
        {header}
        <ol className="flex flex-col gap-3">
          {steps.map((step, i) => (
            <li key={step.title}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-current={active === i ? "step" : undefined}
                data-active={active === i}
                style={{ "--dur": `${STEP_MS}ms` } as CSSProperties}
                className="chan-step focus-visible:outline-none focus-visible:ring-2"
              >
                <span
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-xl transition-colors duration-300",
                    active === i ? "bg-[#01CFF0] text-[#012AA6]" : "bg-white/[0.08] text-[#5BE8FF]",
                  )}
                >
                  <step.icon className="size-[1.1rem]" aria-hidden />
                </span>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="text-[0.95rem] font-semibold leading-snug text-white">
                    <span className="font-number mr-2 text-[#5BE8FF]">0{i + 1}</span>
                    {step.title}
                  </span>
                  <span className="text-sm leading-relaxed text-white/65">{step.body}</span>
                </span>
                <span className="chan-bar" aria-hidden />
              </button>
            </li>
          ))}
        </ol>
        {footer}
      </div>

      <div
        ref={container}
        aria-hidden
        className="glass relative flex w-full items-center justify-between overflow-hidden rounded-[2rem] px-4 pb-12 pt-20 sm:px-10 sm:pb-14 sm:pt-24"
      >
        {/* Which step the diagram is showing. */}
        <div className="absolute left-1/2 top-6 -translate-x-1/2">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={active}
              initial={{ y: 8, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -8, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur"
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#01CFF0] opacity-70 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-[#01CFF0]" />
              </span>
              Step 0{active + 1} · {current.tag}
            </motion.span>
          </AnimatePresence>
        </div>

        <div className="flex flex-col gap-6 sm:gap-8">
          {BRANDS.map((brand, i) => (
            <Node
              key={brand.label}
              ref={brandRefs[i]}
              label={brand.label}
              lit={active === 0 || (active === 2 && i === 2)}
            >
              <brand.icon className="size-5 text-[#005BD6] sm:size-6" aria-hidden />
            </Node>
          ))}
        </div>

        <div className="flex flex-col items-center gap-2">
          <div
            ref={hub}
            data-lit="true"
            className="chan-node relative z-[2] grid size-20 place-items-center rounded-[1.75rem] border border-[#CCE1FE] bg-white shadow-[0_18px_44px_-18px_rgba(0,91,214,0.6)] sm:size-28"
          >
            <span className="absolute inset-0 rounded-[1.75rem] ring-4 ring-[#EAFCFF]" aria-hidden />
            <BrandMark size={64} decorative className="size-12 sm:size-16" />
            <AnimatePresence>
              {active === 2 && (
                <motion.span
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 26 }}
                  className="absolute -right-2 -top-2 grid size-8 place-items-center rounded-full bg-[#01CFF0] text-[#012AA6] shadow-[0_0_20px_rgba(1,207,240,0.7)]"
                >
                  <LockKeyholeIcon className="size-4" />
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <span className="font-heading text-sm font-semibold text-[#0A1838]">Creefi</span>
        </div>

        <div className="flex flex-col gap-6 sm:gap-8">
          {CREATORS.map((creator, i) => (
            <Node
              key={creator.label}
              ref={creatorRefs[i]}
              label={creator.label}
              className="rounded-full"
              lit={active === 1 || (active === 2 && i === 2)}
            >
              <span className="font-heading text-sm font-bold text-[#012AA6]" aria-hidden>
                {creator.initials}
              </span>
              <TierBadge
                tier={creator.tier}
                className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-1.5 py-0 text-[9px] leading-4"
              />
            </Node>
          ))}
        </div>

        {brandRefs.map((ref, i) => (
          <AnimatedBeam
            key={`b${i}`}
            containerRef={container}
            fromRef={ref}
            toRef={hub}
            curvature={(1 - i) * 40}
            duration={4.5}
            delay={i * 0.4}
          />
        ))}
        {creatorRefs.map((ref, i) => (
          <AnimatedBeam
            key={`c${i}`}
            containerRef={container}
            fromRef={hub}
            toRef={ref}
            curvature={(1 - i) * 40}
            duration={4.5}
            delay={1.2 + i * 0.4}
            gradientStartColor="#005BD6"
            gradientStopColor="#01CFF0"
          />
        ))}
        {/* The return path: dashed and slow — contact only travels back on a grant. */}
        <AnimatedBeam
          containerRef={container}
          fromRef={creatorRefs[2]}
          toRef={brandRefs[2]}
          curvature={-70}
          endYOffset={10}
          startYOffset={10}
          reverse
          dashed
          duration={7}
          delay={2.5}
          pathOpacity={active === 2 ? 0.7 : 0.25}
          gradientStartColor="#012AA6"
          gradientStopColor="#01CFF0"
        />
      </div>
    </div>
  );
}
