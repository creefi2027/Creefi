"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import {
  BabyIcon,
  BriefcaseIcon,
  DumbbellIcon,
  Gamepad2Icon,
  GraduationCapIcon,
  LanguagesIcon,
  LaughIcon,
  LockKeyholeIcon,
  LockKeyholeOpenIcon,
  MailIcon,
  PhoneIcon,
  PlaneIcon,
  ShirtIcon,
  SmartphoneIcon,
  UsersRoundIcon,
  UtensilsIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";
import { CATEGORY_LABELS, MAX_CATEGORIES, TIER_LABELS, TIER_RANGES, type Tier } from "@/lib/creatorsData";
import { cn } from "@/lib/utils";

/**
 * The three animated illustrations in "Hire on your terms".
 * Decorative (aria-hidden): the card copy under each one carries the meaning.
 * They tick only while on screen, and hold a still frame under reduced motion.
 */
function useCycle(length: number, ms: number) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { margin: "-15% 0px" });
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce || !inView) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % length), ms);
    return () => window.clearInterval(id);
  }, [reduce, inView, length, ms]);
  return { i, ref, still: Boolean(reduce) };
}

const spring = { type: "spring", stiffness: 380, damping: 32 } as const;

/* ------------------------------------------------------------ tiers */

const TIER_ROW: { tier: Tier; short: string }[] = [
  { tier: "nano", short: "N" },
  { tier: "micro", short: "Mi" },
  { tier: "mid", short: "Md" },
  { tier: "macro", short: "Ma" },
  { tier: "mega", short: "Me" },
];

export function TierIllo() {
  const { i, ref, still } = useCycle(TIER_ROW.length, 1900);
  const active = TIER_ROW[i];
  return (
    <div ref={ref} className="illo-stage" aria-hidden>
      <span className="illo-dots" />

      <div className="absolute inset-x-0 top-[44%] flex -translate-y-1/2 items-center justify-center gap-2 md:gap-1.5 lg:gap-2.5">
        {TIER_ROW.map((t, idx) => {
          const on = idx === i;
          return (
            <span key={t.tier} className="relative grid size-11 place-items-center md:size-9 lg:size-12">
              {on && (
                <motion.span layoutId="tier-sel" transition={spring} className="illo-core absolute -inset-1.5">
                  {/* The OAuth sync dropping into whichever tier the count lands in. */}
                  <span className="absolute bottom-full left-1/2 mb-1.5 h-14 w-px -translate-x-1/2 bg-gradient-to-b from-transparent to-[#9fb0cf]" />
                  {!still && (
                    <motion.span
                      key={i}
                      className="absolute bottom-full left-1/2 mb-1.5 size-1.5 -translate-x-1/2 rounded-full bg-[#01CFF0] shadow-[0_0_10px_#01CFF0]"
                      initial={{ y: -52, opacity: 0 }}
                      animate={{ y: 0, opacity: [0, 1, 1, 0] }}
                      transition={{ duration: 0.9, ease: "easeIn" }}
                    />
                  )}
                </motion.span>
              )}
              <span
                className={cn(
                  "illo-tile absolute inset-0 text-xs font-bold transition-opacity duration-300",
                  on ? "opacity-0" : "opacity-100",
                )}
              >
                {t.short}
              </span>
              {on && <UsersRoundIcon className="relative size-5 text-white lg:size-6" />}
            </span>
          );
        })}
      </div>

      {/* Follower meter: fills by tier, light → dark like the tier ramp. */}
      <div className="absolute inset-x-[16%] bottom-[4.25rem] h-1.5 overflow-hidden rounded-full bg-[#e3e9f4]">
        <motion.span
          className="block h-full rounded-full bg-gradient-to-r from-[#99C4FF] via-[#1E7EFF] to-[#012AA6]"
          initial={false}
          animate={{ width: `${((i + 1) / TIER_ROW.length) * 100}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={active.tier}
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="font-number block whitespace-nowrap rounded-full border border-[#d5dcea] bg-white px-4 py-1 text-xs font-semibold text-[var(--ink-navy)]"
          >
            {TIER_LABELS[active.tier]} · {TIER_RANGES[active.tier]}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- niches */

const NICHE_ICONS: Record<string, LucideIcon> = {
  "food-restaurants": UtensilsIcon,
  "fashion-beauty": ShirtIcon,
  "tech-gadgets": SmartphoneIcon,
  travel: PlaneIcon,
  "fitness-health": DumbbellIcon,
  finance: WalletIcon,
  "comedy-entertainment": LaughIcon,
  gaming: Gamepad2Icon,
  "parenting-family": BabyIcon,
  education: GraduationCapIcon,
  "regional-vernacular": LanguagesIcon,
  "b2b-professional": BriefcaseIcon,
};
const NICHES = Object.keys(NICHE_ICONS).filter((slug) => slug in CATEGORY_LABELS);
const CITIES = ["Kolkata", "Siliguri", "Pune", "Howrah", "Guwahati", "Indore"];

export function NicheIllo() {
  const steps = NICHES.length - (NICHES.length % MAX_CATEGORIES) || MAX_CATEGORIES;
  const { i, ref } = useCycle(steps, 1500);
  // Slot s has been swapped floor((i + 2 - s) / 3) times; each swap moves it three niches on.
  const slots = Array.from({ length: MAX_CATEGORIES }, (_, s) => {
    const swaps = Math.floor((i + MAX_CATEGORIES - 1 - s) / MAX_CATEGORIES);
    return NICHES[(s + MAX_CATEGORIES * swaps) % NICHES.length];
  });
  const activeSlot = i === 0 ? 0 : (i - 1) % MAX_CATEGORIES;
  const activeSlug = slots[activeSlot];
  const lit = (i * 7 + 3) % 24;

  return (
    <div ref={ref} className="illo-stage" aria-hidden>
      <div className="absolute inset-3 grid grid-cols-6 grid-rows-4 gap-2">
        {Array.from({ length: 24 }, (_, k) => (
          <span
            key={k}
            className={cn(
              "rounded-lg transition-colors duration-700",
              k === lit ? "bg-[#CCF7FE]" : "bg-white/70",
            )}
          />
        ))}
      </div>

      <div className="absolute inset-0 grid place-items-center pb-8">
        <div className="flex gap-2">
          {slots.map((slug, s) => {
            const Icon = NICHE_ICONS[slug];
            const on = s === activeSlot;
            return (
              <span
                key={s}
                className={cn(
                  "illo-tile relative size-14 overflow-hidden text-[var(--ink-navy)] transition-shadow duration-300",
                  on && "shadow-[0_0_0_2px_var(--ink-navy),0_16px_28px_-14px_rgba(11,31,82,0.7)]",
                )}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={slug}
                    initial={{ y: 22, opacity: 0, scale: 0.7 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    exit={{ y: -22, opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="grid place-items-center"
                  >
                    <Icon className="size-6" />
                  </motion.span>
                </AnimatePresence>
              </span>
            );
          })}
        </div>
      </div>

      <span className="absolute right-3 top-3 rounded-full bg-[var(--ink-navy)] px-2.5 py-0.5 text-[0.65rem] font-semibold text-white">
        Max {MAX_CATEGORIES}
      </span>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={`${activeSlug}-${i}`}
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="block whitespace-nowrap rounded-full border border-[#d5dcea] bg-white px-4 py-1 text-xs font-semibold text-[var(--ink-navy)]"
          >
            {CATEGORY_LABELS[activeSlug]} · {CITIES[i % CITIES.length]}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- contact */

const CONTACT_STATES: { open: boolean; phone: boolean; email: boolean; label: string }[] = [
  { open: false, phone: false, email: false, label: "Gated until the creator decides" },
  { open: true, phone: true, email: false, label: "Creator shares phone only" },
  { open: true, phone: true, email: true, label: "…then email, for this brand" },
  { open: false, phone: false, email: false, label: "Revoked, any time" },
];

export function ContactIllo() {
  const { i, ref, still } = useCycle(CONTACT_STATES.length, 2200);
  const st = CONTACT_STATES[i];
  const branch = (on: boolean) =>
    cn("absolute top-[42%] bottom-[38%] border-t-2 transition-colors duration-500", on ? "border-[#01CFF0]" : "border-[#d0d8e7]");

  return (
    <div ref={ref} className="illo-stage" aria-hidden>
      <span className="illo-dots" />

      {/* The brand's request comes down the wire. */}
      <span className="absolute left-1/2 top-0 h-[28%] w-px -translate-x-1/2 bg-[#c9d3e6]" />
      {!still && (
        <motion.span
          key={i}
          className="absolute left-1/2 top-0 size-1.5 -translate-x-1/2 rounded-full bg-[var(--ink-navy)]"
          initial={{ y: 0, opacity: 0 }}
          animate={{ y: 58, opacity: [0, 1, 1, 0] }}
          transition={{ duration: 0.9, ease: "easeIn" }}
        />
      )}

      {/* Branches out to each field; they light only when that field is shared. */}
      <span className={cn(branch(st.phone), "left-[22%] right-1/2 rounded-tl-2xl border-l-2")} />
      <span className={cn(branch(st.email), "left-1/2 right-[22%] rounded-tr-2xl border-r-2")} />

      <motion.span
        className="illo-core absolute left-1/2 top-[42%] size-16 -translate-x-1/2 -translate-y-1/2"
        animate={{
          boxShadow: st.open
            ? "0 0 0 8px rgba(1,207,240,0.16), 0 0 34px 4px rgba(1,207,240,0.45)"
            : "0 0 0 8px rgba(11,31,82,0.06), 0 24px 40px -18px rgba(11,31,82,0.8)",
        }}
        transition={{ duration: 0.45 }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={st.open ? "open" : "shut"}
            initial={{ rotate: -25, scale: 0.6, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 25, scale: 0.6, opacity: 0 }}
            transition={spring}
          >
            {st.open ? <LockKeyholeOpenIcon className="size-6" /> : <LockKeyholeIcon className="size-6" />}
          </motion.span>
        </AnimatePresence>
      </motion.span>

      {[
        { on: st.phone, icon: PhoneIcon, label: "Phone", pos: "left-[22%]" },
        { on: st.email, icon: MailIcon, label: "Email", pos: "left-[78%]" },
      ].map((f) => (
        <span
          key={f.label}
          className={cn(
            "absolute bottom-[30%] inline-flex -translate-x-1/2 translate-y-1/2 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-500",
            f.pos,
            f.on
              ? "border-[var(--ink-navy)] bg-[var(--ink-navy)] text-white shadow-[0_10px_20px_-10px_rgba(11,31,82,0.8)]"
              : "border-[#e3e8f2] bg-white text-[#a3afc6]",
          )}
        >
          <f.icon className="size-3.5" />
          {f.label}
        </span>
      ))}

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={st.label}
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="block whitespace-nowrap rounded-full border border-[var(--ink-navy)] bg-white px-4 py-1 text-xs font-semibold text-[var(--ink-navy)]"
          >
            {st.label}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
