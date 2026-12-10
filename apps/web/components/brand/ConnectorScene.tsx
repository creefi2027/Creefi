"use client";

import { useReducedMotion } from "framer-motion";
import { CheckCircle2Icon, CoinsIcon, LockKeyholeIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Hero animation built from the mark's three motifs (brand guide §04):
 *   Node      — brand (left) and creator (right)
 *   Connector — the upper and lower channel of the "C", drawn in on load
 *   Direction — a request travels brand → creator along the top channel, and
 *               the mark's arrow returns creator → brand along the bottom one
 *               ("they said yes, chat is open").
 * Under prefers-reduced-motion everything renders in its final state.
 */

const TOP = "M176,212 C232,150 262,108 300,108 C338,108 368,150 424,212";
const BOTTOM_RTL = "M424,228 C368,290 338,332 300,332 C262,332 232,290 176,228";
const BOTTOM_LTR = "M176,228 C232,290 262,332 300,332 C338,332 368,290 424,228";
// The mark's centre arrow, pointing along +x so rotate="auto" can steer it.
const ARROW = "M15,0 C5,-4 -7,-10 -15,-18 C-11,-6 -11,6 -15,18 C-7,10 5,4 15,0 Z";

export function ConnectorScene({
  protectedCredits = false,
  className,
}: {
  protectedCredits?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <div className={cn("relative mx-auto aspect-[600/440] w-full max-w-[600px]", className)}>
      <svg viewBox="0 0 600 440" className="h-full w-full overflow-visible" role="img" aria-labelledby="scene-title">
        <title id="scene-title">
          A brand sends a request to a creator; the creator replies and the conversation opens.
        </title>
        <defs>
          <linearGradient id="cs-brand" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#012AA6" />
            <stop offset="100%" stopColor="#005BD6" />
          </linearGradient>
          <linearGradient id="cs-creator" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#005BD6" />
            <stop offset="100%" stopColor="#01CFF0" />
          </linearGradient>
          <linearGradient id="cs-channel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#5BA1FF" />
            <stop offset="100%" stopColor="#5BE8FF" />
          </linearGradient>
          <radialGradient id="cs-glow">
            <stop offset="0%" stopColor="#01CFF0" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#01CFF0" stopOpacity="0" />
          </radialGradient>
          <filter id="cs-soft" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
          <path id="cs-top" d={TOP} />
          <path id="cs-bottom-rtl" d={BOTTOM_RTL} />
        </defs>

        {/* ambient glow behind the channel */}
        <ellipse cx="300" cy="220" rx="230" ry="150" fill="url(#cs-glow)" opacity="0.45" />

        {/* glass track under each channel */}
        <path d={TOP} fill="none" stroke="rgba(0,91,214,0.07)" strokeWidth="22" strokeLinecap="round" />
        <path d={BOTTOM_LTR} fill="none" stroke="rgba(0,91,214,0.07)" strokeWidth="22" strokeLinecap="round" />

        {/* connector channels draw in */}
        {/* CSS draw-in (pathLength=1); visible in server HTML, animated where allowed */}
        <path d={TOP} pathLength={1} fill="none" stroke="url(#cs-channel)" strokeWidth="3" strokeLinecap="round" className="anim-draw" style={{ animationDelay: "0.2s" }} />
        <path d={BOTTOM_LTR} pathLength={1} fill="none" stroke="url(#cs-channel)" strokeWidth="3" strokeLinecap="round" className="anim-draw" style={{ animationDelay: "0.5s" }} />
        <path d={TOP} fill="none" stroke="#5BA1FF" strokeWidth="1.5" strokeOpacity="0.55" className="anim-dash" />
        <path d={BOTTOM_LTR} fill="none" stroke="#5BA1FF" strokeWidth="1.5" strokeOpacity="0.55" className="anim-dash" style={{ animationDirection: "reverse" }} />

        {/* brand node */}
        <g className="anim-pop" style={{ transformOrigin: "120px 220px" }}>
          <circle cx="120" cy="220" r="64" fill="#012AA6" opacity="0.18" filter="url(#cs-soft)" />
          <circle cx="120" cy="220" r="52" fill="none" stroke="#5BA1FF" strokeWidth="1.5" strokeOpacity="0.6" className="anim-pulse-ring" />
          <circle cx="120" cy="220" r="52" fill="url(#cs-brand)" />
          <circle cx="120" cy="220" r="52" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" />
          <ellipse cx="104" cy="196" rx="22" ry="10" fill="rgba(255,255,255,0.28)" />
          <text x="120" y="226" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="600" fontFamily="var(--font-heading)">
            Brand
          </text>
        </g>

        {/* creator node */}
        <g className="anim-pop" style={{ transformOrigin: "480px 220px", animationDelay: "0.15s" }}>
          <circle cx="480" cy="220" r="64" fill="#01CFF0" opacity="0.22" filter="url(#cs-soft)" />
          <circle cx="480" cy="220" r="52" fill="none" stroke="#5BE8FF" strokeWidth="1.5" className="anim-pulse-ring" style={{ animationDelay: "1.6s" }} />
          <circle cx="480" cy="220" r="52" fill="url(#cs-creator)" />
          <circle cx="480" cy="220" r="52" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" />
          <ellipse cx="464" cy="196" rx="22" ry="10" fill="rgba(255,255,255,0.3)" />
          <text x="480" y="226" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="600" fontFamily="var(--font-heading)">
            Creator
          </text>
        </g>

        {/* the mark's centre arrow, resting between the nodes */}
        <path d={ARROW} transform="translate(300 220) rotate(180)" fill="#01CFF0" className="anim-glow" />

        {!reduce && (
          <>
            {/* request: brand → creator along the top channel */}
            <g>
              <circle r="9" fill="#005BD6" opacity="0.18" />
              <circle r="5.5" fill="#005BD6" />
              <animateMotion dur="3.6s" begin="0s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0 0 1 1">
                <mpath href="#cs-top" />
              </animateMotion>
            </g>
            {/* reply: the arrow returns creator → brand along the bottom channel */}
            <g>
              <path d={ARROW} fill="#00A9CC" />
              <animateMotion dur="3.6s" begin="0s" repeatCount="indefinite" rotate="auto" keyPoints="0;0;1" keyTimes="0;0.5;1" calcMode="spline" keySplines="0 0 1 1;0.45 0 0.55 1">
                <mpath href="#cs-bottom-rtl" />
              </animateMotion>
            </g>
          </>
        )}
      </svg>

      {/* floating glass labels — describe the product rule, not invented metrics */}
      <div className="glass anim-float absolute left-[-2%] top-[4%] flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-[#0A1838] sm:left-[2%]">
        <span className="grid size-8 place-items-center rounded-xl bg-[#EAF3FF]">
          <CoinsIcon className="size-4 text-[#009EB7]" aria-hidden />
        </span>
        <span className="flex flex-col leading-tight">
          <span className="text-[11px] uppercase tracking-wide text-[#007B8E]">Request sent</span>
          <span className="text-sm font-semibold">
            {protectedCredits ? "1 credit reserved" : "1 credit per proposal"}
          </span>
        </span>
      </div>

      <div
        className="glass anim-float-slow absolute bottom-[6%] right-[-2%] flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-[#0A1838] sm:right-[2%]"
        style={{ animationDelay: "-3s" }}
      >
        <span className="grid size-8 place-items-center rounded-xl bg-[#EAF3FF]">
          <CheckCircle2Icon className="size-4 text-[#009EB7]" aria-hidden />
        </span>
        <span className="flex flex-col leading-tight">
          <span className="text-[11px] uppercase tracking-wide text-[#007B8E]">Creator said yes</span>
          <span className="text-sm font-semibold">Chat is open</span>
        </span>
      </div>

      <div
        className="glass anim-float absolute bottom-[2%] left-[6%] hidden items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-[#0A1838] sm:flex"
        style={{ animationDelay: "-1.5s" }}
      >
        <LockKeyholeIcon className="size-3.5 text-[#009EB7]" aria-hidden />
        Contact stays private until they share
      </div>
    </div>
  );
}
