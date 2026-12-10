import type { CSSProperties, ReactNode } from "react";
import {
  AtSignIcon,
  BadgeCheckIcon,
  CheckIcon,
  EyeOffIcon,
  FileCheck2Icon,
  LockKeyholeIcon,
  MailIcon,
  PhoneIcon,
  ShieldCheckIcon,
  StoreIcon,
  UserRoundIcon,
  UsersRoundIcon,
} from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { GlassChannel } from "@/components/brand/GlassChannel";
import { cn } from "@/lib/utils";

/**
 * Per-page hero art for PageHero. Each inner page gets a glass vector scene
 * about what that page explains. All decorative (aria-hidden): the headline and
 * copy beside each scene carry the meaning. Motion lives in globals.css (v8)
 * behind prefers-reduced-motion: no-preference; SMIL motion sits in .ha-smil
 * with a .ha-still twin, so every scene has a complete still frame.
 */
export type HeroArtKind =
  | "channel"
  | "directory"
  | "how-it-works"
  | "pricing"
  | "trust"
  | "verification"
  | "about"
  | "contact";

const v = (vars: Record<string, string>) => vars as CSSProperties;

/** ha-show3 phase for item k of 3 over `dur` seconds: k is visible during the k-th third. */
const third = (k: number, dur = 9) => v({ "--dur": `${dur}s`, "--delay": `${-(((3 - k) % 3) * dur) / 3}s` });

function Stage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div aria-hidden className={cn("gch", className)}>
      <span className="gch-blob left-[14%] top-[12%] size-[48%] bg-[#5BA1FF]/40" style={v({ "--dur": "16s" })} />
      <span className="gch-blob bottom-[10%] right-[8%] size-[42%] bg-[#01CFF0]/35" style={v({ "--dur": "19s" })} />
      {children}
    </div>
  );
}

function Chip({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <span
      style={style}
      className={cn(
        "glass-soft inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold text-[var(--ink-navy)]",
        className,
      )}
    >
      {children}
    </span>
  );
}

const Bar = ({ className }: { className?: string }) => <span className={cn("block h-2 rounded-full", className)} />;

/* ---------------------------------------------- directory: masked deck */

const FILTERS = ["Nano", "Micro", "Mid"];

function DirectoryArt({ className }: { className?: string }) {
  return (
    <Stage className={className}>
      {/* Filters cycle; the front card's tier follows. */}
      <div className="absolute left-1/2 top-[5%] flex -translate-x-1/2 gap-2">
        {FILTERS.map((t, k) => (
          <span key={t} className="glass-soft relative overflow-hidden rounded-full px-3.5 py-1 text-xs font-semibold text-[var(--ink-navy)]">
            {t}
            <span data-k={k} style={third(k)} className="ha-show3 absolute inset-0 grid place-items-center rounded-full bg-[var(--ink-navy)] text-white">
              {t}
            </span>
          </span>
        ))}
      </div>

      <div className="ha-bob glass-soft absolute left-[6%] top-[25%] h-[50%] w-[60%] rounded-3xl" style={v({ "--rot": "-9deg", "--delay": "-2s" })} />
      <div className="ha-bob glass-soft absolute right-[5%] top-[23%] h-[50%] w-[60%] rounded-3xl" style={v({ "--rot": "8deg", "--dur": "7s" })} />

      <div className="glass-soft absolute left-1/2 top-[27%] flex w-[68%] -translate-x-1/2 flex-col gap-3 rounded-3xl p-[5%]">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#005BD6] to-[#01CFF0] text-sm font-bold tracking-widest text-white/90">
            ••
          </span>
          <div className="flex flex-1 flex-col gap-1.5">
            <Bar className="w-[70%] bg-[var(--ink-navy)]/80" />
            <Bar className="w-[45%] bg-[#9fb0cf]" />
          </div>
          <span className="grid">
            {FILTERS.map((t, k) => (
              <span
                key={t}
                data-k={k}
                style={third(k)}
                className="ha-show3 rounded-full bg-[#EAF3FF] px-2 py-0.5 text-[0.68rem] font-semibold text-[#003C8E] [grid-area:1/1]"
              >
                {t}
              </span>
            ))}
          </span>
        </div>
        <div className="flex gap-1.5">
          <Bar className="h-4 w-14 bg-[#EAF3FF]" />
          <Bar className="h-4 w-10 bg-[#EAF3FF]" />
        </div>
        <div className="h-px bg-[#dbe4f3]" />
        {[PhoneIcon, MailIcon, AtSignIcon].map((Icon, i) => (
          <div key={i} className="flex items-center gap-2.5">
            <Icon className="size-3.5 shrink-0 text-[#5b6b8c]" />
            <span className="ha-mask h-2.5 flex-1 rounded-full" style={v({ "--delay": `${i * 0.25}s` })} />
            <LockKeyholeIcon className="size-3.5 shrink-0 text-[#005BD6]" />
          </div>
        ))}
      </div>

      {/* The lens reads tier, niche and city, never a phone number. */}
      <div className="ha-lens absolute left-[8%] top-[22%] size-[24%]">
        <span className="absolute -bottom-[26%] -right-[26%] h-[12%] w-[46%] origin-left rotate-45 rounded-full bg-gradient-to-r from-white to-[#CCE1FE] shadow" />
      </div>

      <Chip className="absolute bottom-[6%] left-1/2 -translate-x-1/2">
        <EyeOffIcon className="size-3.5 text-[#005BD6]" />
        Contact stays masked
      </Chip>
    </Stage>
  );
}

/* --------------------------------------- how it works: the toll road */

const GateArm = () => (
  <>
    <rect x="174" y="190" width="56" height="8" rx="4" fill="#0B1F52" />
    <rect x="182" y="191.5" width="8" height="5" fill="#01CFF0" />
    <rect x="202" y="191.5" width="8" height="5" fill="#01CFF0" />
  </>
);

const ROAD = "M50 330 C 150 330, 130 205, 200 205 S 262 75, 350 75";

function HowItWorksArt({ className }: { className?: string }) {
  return (
    <Stage className={className}>
      <svg viewBox="0 0 400 400" className="gch-svg">
        <defs>
          <linearGradient id="ha-coin" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5BE8FF" />
            <stop offset="0.55" stopColor="#005BD6" />
            <stop offset="1" stopColor="#012AA6" />
          </linearGradient>
        </defs>
        {/* Glass road with a moving centre lane. */}
        <path d={ROAD} fill="none" stroke="#99C4FF" strokeOpacity="0.55" strokeWidth="34" strokeLinecap="round" />
        <path d={ROAD} fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="28" strokeLinecap="round" />
        <path d={ROAD} fill="none" stroke="#5BA1FF" strokeWidth="2" strokeDasharray="6 10" strokeLinecap="round" className="ha-lane" />

        {[
          [50, 330],
          [200, 205],
          [350, 75],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="9" fill="#ffffff" stroke="#005BD6" strokeWidth="3" />
        ))}

        {/* The gate: lifts only when the creator decides. */}
        <rect x="222" y="196" width="7" height="44" rx="3.5" fill="#0B1F52" />
        <g className="ha-smil">
          <g>
            <GateArm />
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 225 194; 0 225 194; 62 225 194; 62 225 194; 0 225 194"
              keyTimes="0; 0.36; 0.44; 0.66; 1"
              dur="6s"
              repeatCount="indefinite"
            />
          </g>
        </g>
        <g className="ha-still">
          <GateArm />
        </g>

        {/* The credit: travels to the gate, waits, then goes through. */}
        <g className="ha-smil">
          <circle r="14" fill="url(#ha-coin)" stroke="#ffffff" strokeWidth="3" />
          <text y="4.5" textAnchor="middle" fontSize="13" fontWeight="700" fill="#ffffff">1</text>
          <animateMotion dur="6s" repeatCount="indefinite" path={ROAD} keyPoints="0; 0.5; 0.5; 1; 1" keyTimes="0; 0.36; 0.6; 0.9; 1" calcMode="linear" />
        </g>
        <g className="ha-still" transform="translate(50 330)">
          <circle r="14" fill="url(#ha-coin)" stroke="#ffffff" strokeWidth="3" />
          <text y="4.5" textAnchor="middle" fontSize="13" fontWeight="700" fill="#ffffff">1</text>
        </g>
      </svg>

      <Chip className="absolute left-[2%] top-[87%]">
        <span className="font-number text-[#005BD6]">01</span> Brief sent
      </Chip>
      <Chip className="absolute left-[58%] top-[52%]">
        <span className="font-number text-[#005BD6]">02</span> Creator decides
      </Chip>
      <Chip className="absolute right-[2%] top-[24%]">
        <span className="font-number text-[#005BD6]">03</span> Chat opens
      </Chip>
      <div className="glass-soft absolute left-[4%] top-[6%] flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
        <span className="ha-coin grid size-8 place-items-center text-xs font-bold">1</span>
        <span className="text-xs leading-tight text-[#46587d]">
          <span className="block font-semibold text-[var(--ink-navy)]">One credit</span>
          the only toll
        </span>
      </div>
    </Stage>
  );
}

/* ----------------------------------------------- pricing: credit slot */

const PRICING_LINES = ["Pay to ask", "Never to close", "No cut of the deal"];

function PricingArt({ className }: { className?: string }) {
  return (
    <Stage className={className}>
      {/* Coin stack. */}
      <svg viewBox="0 0 120 150" className="ha-bob absolute bottom-[12%] left-0 w-[25%]" style={v({ "--dur": "7s" })}>
        <defs>
          <linearGradient id="ha-top" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#99F0FF" />
            <stop offset="0.5" stopColor="#1E7EFF" />
            <stop offset="1" stopColor="#012AA6" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map((i) => {
          const y = 120 - i * 22;
          return (
            <g key={i}>
              <path d={`M10 ${y} v14 a50 16 0 0 0 100 0 v-14`} fill="#003C8E" />
              <ellipse cx="60" cy={y} rx="50" ry="16" fill="url(#ha-top)" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="2" />
            </g>
          );
        })}
      </svg>

      {/* Zero-commission gauge with a travelling rim light. */}
      <div className="glass-soft absolute right-[4%] top-[6%] grid size-[36%] place-items-center rounded-full">
        <span className="gch-rim" />
        <div className="text-center">
          <p className="font-number text-3xl font-bold tracking-tight text-[var(--ink-navy)]">0%</p>
          <p className="text-[0.68rem] font-semibold text-[#46587d]">on the deal</p>
        </div>
      </div>

      {/* The slot a credit drops into. */}
      <div className="glass-soft absolute left-1/2 top-[46%] w-[56%] -translate-x-1/2 rounded-3xl px-5 pb-5 pt-4 text-center">
        <span className="mx-auto block h-2.5 w-[46%] rounded-full bg-[var(--ink-navy)] shadow-[inset_0_2px_3px_rgba(0,0,0,0.5)]" />
        <p className="font-number mt-4 text-3xl font-bold tracking-tight text-[var(--ink-navy)]">1 credit</p>
        <p className="text-xs font-medium text-[#46587d]">sends 1 proposal</p>
      </div>
      <span className="ha-drop ha-coin absolute left-1/2 top-[22%] grid size-[13%] place-items-center text-base font-bold">1</span>

      <div className="absolute bottom-[7%] left-1/2 grid -translate-x-1/2">
        {PRICING_LINES.map((t, k) => (
          <Chip key={t} className="ha-show3 justify-center [grid-area:1/1]" style={third(k)}>
            {t}
          </Chip>
        ))}
      </div>
    </Stage>
  );
}

/* ---------------------------------------------- trust: the glass vault */

const SHIELD = "M200 36 L304 76 V160 C304 232 258 282 200 306 C142 282 96 232 96 160 V76 Z";
const KNOCKS = [
  { d: "M18 52 L 112 104", begin: "0s" },
  { d: "M384 62 L 290 104", begin: "0.8s" },
  { d: "M14 300 L 122 246", begin: "1.6s" },
  { d: "M388 290 L 278 246", begin: "2.4s" },
];

function TrustArt({ className }: { className?: string }) {
  return (
    <Stage className={className}>
      <svg viewBox="0 0 400 400" className="gch-svg">
        <defs>
          <linearGradient id="ha-shield" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="1" stopColor="#CCE1FE" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="ha-scan" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#01CFF0" stopOpacity="0" />
            <stop offset="0.5" stopColor="#01CFF0" stopOpacity="0.9" />
            <stop offset="1" stopColor="#01CFF0" stopOpacity="0" />
          </linearGradient>
          <clipPath id="ha-shield-clip">
            <path d={SHIELD} />
          </clipPath>
        </defs>

        {/* Requests knock and bounce: nothing reaches through on its own. */}
        {KNOCKS.map((k, i) => (
          <g key={i}>
            <path d={k.d} stroke="#5BA1FF" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="3 7" fill="none" />
            <g className="ha-smil">
              <circle r="5" fill="#0B1F52">
                <animateMotion dur="3.2s" begin={k.begin} repeatCount="indefinite" path={k.d} keyPoints="0;1;1" keyTimes="0;0.7;1" calcMode="linear" />
                <animate attributeName="opacity" dur="3.2s" begin={k.begin} repeatCount="indefinite" values="0;1;1;0" keyTimes="0;0.1;0.7;0.8" />
              </circle>
              <circle cx={k.d.split(" ").slice(-2)[0]} cy={k.d.split(" ").slice(-1)[0]} r="4" fill="none" stroke="#01CFF0" strokeWidth="2">
                <animate attributeName="r" dur="3.2s" begin={k.begin} repeatCount="indefinite" values="4;4;20" keyTimes="0;0.7;1" />
                <animate attributeName="opacity" dur="3.2s" begin={k.begin} repeatCount="indefinite" values="0;0;0.9;0" keyTimes="0;0.69;0.7;1" />
              </circle>
            </g>
          </g>
        ))}

        <path d={SHIELD} fill="url(#ha-shield)" stroke="#ffffff" strokeWidth="2.5" />
        <path d={SHIELD} fill="none" stroke="#5BA1FF" strokeOpacity="0.5" strokeWidth="1.5" transform="translate(200 171) scale(0.84) translate(-200 -171)" />
        <g clipPath="url(#ha-shield-clip)">
          <rect x="90" y="36" width="220" height="4" fill="url(#ha-scan)" className="ha-scan" />
        </g>
      </svg>

      <span className="illo-core absolute left-1/2 top-[42%] size-[18%] -translate-x-1/2 -translate-y-1/2">
        <LockKeyholeIcon className="size-[42%]" />
      </span>

      <div className="glass-soft absolute bottom-[3%] left-1/2 flex w-[72%] -translate-x-1/2 flex-col gap-2 rounded-2xl p-3.5">
        <div className="mb-0.5 flex items-center justify-between">
          <span className="text-[0.7rem] font-semibold uppercase tracking-wider text-[#46587d]">Contact</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ink-navy)] px-2 py-0.5 text-[0.65rem] font-semibold text-white">
            <ShieldCheckIcon className="size-3" /> Creator only
          </span>
        </div>
        {[PhoneIcon, MailIcon, AtSignIcon].map((Icon, i) => (
          <div key={i} className="flex items-center gap-2.5">
            <Icon className="size-3.5 shrink-0 text-[#5b6b8c]" />
            <span className="ha-mask h-2.5 flex-1 rounded-full" style={v({ "--delay": `${i * 0.3}s` })} />
          </div>
        ))}
      </div>
    </Stage>
  );
}

/* --------------------------------------- verification: the Pro badge */

const SEAL = (() => {
  const pts: string[] = [];
  const n = 36;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 112 : 102;
    pts.push(`${(200 + r * Math.cos(a)).toFixed(1)} ${(165 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join(" L")} Z`;
})();

const CHECKS = [
  { icon: FileCheck2Icon, label: "Documents submitted" },
  { icon: UsersRoundIcon, label: "Engagement audited" },
  { icon: BadgeCheckIcon, label: "Badge on your profile" },
];

function VerificationArt({ className }: { className?: string }) {
  return (
    <Stage className={className}>
      <svg viewBox="0 0 400 400" className="gch-svg">
        <defs>
          <linearGradient id="ha-seal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="1" stopColor="#99C4FF" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="ha-core" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1E7EFF" />
            <stop offset="1" stopColor="#012AA6" />
          </linearGradient>
        </defs>
        {/* Audit scan ring. */}
        <g className="gch-ring" style={{ transformOrigin: "200px 165px", "--dur": "14s" } as CSSProperties}>
          <circle cx="200" cy="165" r="140" fill="none" stroke="#5BA1FF" strokeOpacity="0.55" strokeWidth="2" strokeDasharray="4 10" strokeLinecap="round" />
          <circle cx="200" cy="25" r="6" fill="#01CFF0" stroke="#ffffff" strokeWidth="2" />
        </g>
        <g className="gch-ring" data-rev="" style={{ transformOrigin: "200px 165px", "--dur": "30s" } as CSSProperties}>
          <path d={SEAL} fill="url(#ha-seal)" stroke="#ffffff" strokeWidth="2.5" strokeLinejoin="round" />
        </g>
        <circle cx="200" cy="165" r="76" fill="url(#ha-core)" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="4" />
        <circle cx="200" cy="165" r="76" fill="none" stroke="#5BE8FF" strokeOpacity="0.4" strokeWidth="1" transform="translate(200 165) scale(0.86) translate(-200 -165)" />
        <circle cx="128" cy="70" r="4" fill="#01CFF0" className="sky-glint" />
        <circle cx="292" cy="246" r="3" fill="#5BA1FF" className="sky-glint" />
      </svg>

      <span className="absolute left-1/2 top-[41.25%] -translate-x-1/2 -translate-y-1/2 text-white">
        <BadgeCheckIcon className="size-16" strokeWidth={1.75} />
      </span>
      <Chip className="absolute left-1/2 top-[3%] -translate-x-1/2">Pro Creator</Chip>

      <div className="glass-soft absolute bottom-[3%] left-1/2 flex w-[70%] -translate-x-1/2 flex-col gap-2 rounded-2xl p-3.5">
        {CHECKS.map((c, i) => (
          <div key={c.label} className="flex items-center gap-2.5 text-xs font-medium text-[var(--ink-navy)]">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#EAF3FF] text-[#005BD6]">
              <c.icon className="size-3.5" />
            </span>
            <span className="flex-1">{c.label}</span>
            <span className="ha-tick grid size-5 place-items-center rounded-full bg-[#12B76A] text-white" style={v({ "--delay": `${0.4 + i * 0.9}s` })}>
              <CheckIcon className="size-3" strokeWidth={3} />
            </span>
          </div>
        ))}
      </div>
    </Stage>
  );
}

/* --------------------------------------------- about: rooted network */

const ORIGIN = [262, 186] as const;
const OUTPOSTS: [number, number][] = [
  [92, 92],
  [70, 214],
  [134, 318],
  [242, 336],
  [352, 304],
  [356, 92],
  [196, 66],
];

function AboutArt({ className }: { className?: string }) {
  const [ox, oy] = ORIGIN;
  return (
    <Stage className={className}>
      <svg viewBox="0 0 400 400" className="gch-svg">
        <defs>
          <linearGradient id="ha-link" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#005BD6" />
            <stop offset="1" stopColor="#01CFF0" />
          </linearGradient>
        </defs>
        {/* Faint mesh between outposts. */}
        {OUTPOSTS.map(([x, y], i) => {
          const [nx, ny] = OUTPOSTS[(i + 1) % OUTPOSTS.length];
          return <line key={`m${i}`} x1={x} y1={y} x2={nx} y2={ny} stroke="#99C4FF" strokeOpacity="0.45" strokeDasharray="2 8" strokeLinecap="round" />;
        })}
        {/* Links grow out from the origin, one after another. */}
        {OUTPOSTS.map(([x, y], i) => {
          const mx = (x + ox) / 2 + (y - oy) * 0.18;
          const my = (y + oy) / 2 - (x - ox) * 0.18;
          return (
            <path
              key={`l${i}`}
              d={`M${ox} ${oy} Q ${mx} ${my} ${x} ${y}`}
              pathLength={1}
              fill="none"
              stroke="url(#ha-link)"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="ha-draw"
              style={v({ "--delay": `${i * 0.45}s` })}
            />
          );
        })}
        {OUTPOSTS.map(([x, y], i) => (
          <g key={`n${i}`}>
            <circle cx={x} cy={y} r="13" fill="#ffffff" fillOpacity="0.75" stroke="#ffffff" strokeWidth="2" />
            <circle cx={x} cy={y} r="5" fill={["#99C4FF", "#5BA1FF", "#1E7EFF", "#004EB7"][i % 4]} />
          </g>
        ))}
      </svg>

      <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${(ox / 400) * 100}%`, top: `${(oy / 400) * 100}%` }}>
        <span className="relative grid size-20 place-items-center rounded-[1.6rem]">
          <span className="gch-ping rounded-[1.6rem]" />
          <span className="gch-tile !w-full">
            <BrandMark size={48} decorative className="size-[60%]" />
          </span>
        </span>
        <Chip className="absolute left-1/2 top-full mt-2 -translate-x-1/2">West Bengal</Chip>
      </div>

      <div className="ha-bob glass-soft absolute left-[3%] top-[34%] grid size-12 place-items-center rounded-2xl text-[var(--ink-navy)]" style={v({ "--delay": "-1s" })}>
        <StoreIcon className="size-5" />
      </div>
      <div className="ha-bob absolute right-[3%] top-[12%] grid size-12 place-items-center rounded-full bg-gradient-to-br from-[#005BD6] to-[#01CFF0] text-white ring-4 ring-white/70" style={v({ "--dur": "7s" })}>
        <UserRoundIcon className="size-5" />
      </div>
      <Chip className="absolute bottom-[3%] left-[4%]">Tier-2 &amp; Tier-3 India</Chip>
    </Stage>
  );
}

/* ---------------------------------------------- contact: a real reply */

const PLANE = "M60 330 C 120 250, 40 170, 140 140 S 300 160, 340 60";

function ContactArt({ className }: { className?: string }) {
  return (
    <Stage className={className}>
      <svg viewBox="0 0 400 400" className="gch-svg">
        <path d={PLANE} fill="none" stroke="#5BA1FF" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="3 9" strokeLinecap="round" />
        <g className="ha-smil">
          <path d="M-14 -9 L16 0 L-14 9 L-8 0 Z" fill="#005BD6" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
          <animateMotion dur="7s" repeatCount="indefinite" path={PLANE} rotate="auto" />
        </g>
        <g className="ha-still" transform="translate(340 60) rotate(-60)">
          <path d="M-14 -9 L16 0 L-14 9 L-8 0 Z" fill="#005BD6" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
        </g>
      </svg>

      {/* Your message. */}
      <div className="ha-msg glass-soft absolute right-[5%] top-[14%] flex w-[60%] flex-col gap-2 rounded-3xl rounded-br-md p-4" style={v({ "--delay": "0s" })}>
        <Bar className="w-[85%] bg-[var(--ink-navy)]/75" />
        <Bar className="w-[60%] bg-[#9fb0cf]" />
        <Bar className="w-[72%] bg-[#9fb0cf]" />
      </div>
      {/* A person picks it up. */}
      <div className="ha-msg absolute left-[5%] top-[44%] flex w-[64%] items-start gap-3" style={v({ "--delay": "1.4s" })}>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#005BD6] to-[#01CFF0] text-white ring-4 ring-white/70">
          <UserRoundIcon className="size-5" />
        </span>
        <div className="flex flex-1 flex-col gap-2 rounded-3xl rounded-tl-md bg-[var(--ink-navy)] p-4 shadow-[0_20px_40px_-22px_rgba(11,31,82,0.9)]">
          <Bar className="w-[80%] bg-white/85" />
          <Bar className="w-[55%] bg-white/45" />
        </div>
      </div>
      {/* …and is typing. */}
      <div className="ha-msg glass-soft absolute left-[22%] top-[68%] flex items-center gap-1.5 rounded-full px-4 py-3" style={v({ "--delay": "2.8s" })}>
        {[0, 1, 2].map((i) => (
          <span key={i} className="ha-dot size-2 rounded-full bg-[var(--ink-navy)]" style={v({ "--delay": `${i * 0.15}s` })} />
        ))}
      </div>

      <div className="ha-bob glass-soft absolute bottom-[6%] right-[6%] flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5" style={v({ "--dur": "7s" })}>
        <span className="grid size-8 place-items-center rounded-xl bg-[#EAF3FF] text-[#005BD6]">
          <MailIcon className="size-4" />
        </span>
        <span className="text-xs font-semibold text-[var(--ink-navy)]">A person replies</span>
      </div>
    </Stage>
  );
}

/* ------------------------------------------------------------------ */

export function HeroArt({ kind = "channel", className }: { kind?: HeroArtKind; className?: string }) {
  switch (kind) {
    case "directory":
      return <DirectoryArt className={className} />;
    case "how-it-works":
      return <HowItWorksArt className={className} />;
    case "pricing":
      return <PricingArt className={className} />;
    case "trust":
      return <TrustArt className={className} />;
    case "verification":
      return <VerificationArt className={className} />;
    case "about":
      return <AboutArt className={className} />;
    case "contact":
      return <ContactArt className={className} />;
    default:
      return <GlassChannel variant="compact" className={className} />;
  }
}
