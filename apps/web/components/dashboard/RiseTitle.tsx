"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Per-letter rise for page titles. Words are kept whole so a title never breaks
 * mid-word, and screen readers get the plain string from aria-label.
 */
export function RiseTitle({ text, className }: { text: string; className?: string }) {
  const reduce = useReducedMotion();
  let index = 0;
  return (
    <h1 aria-label={text} className={cn("flex flex-wrap gap-x-[0.28em]", className)}>
      {text.split(" ").map((word, w) => (
        <span key={w} aria-hidden className="inline-flex overflow-hidden pb-[0.08em]">
          {Array.from(word).map((char) => {
            const i = index++;
            return (
              <motion.span
                key={i}
                className="inline-block"
                initial={reduce ? false : { y: "105%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.02 * i, ease: [0.22, 1, 0.36, 1] }}
              >
                {char}
              </motion.span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}
