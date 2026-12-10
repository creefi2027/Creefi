import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { RouteProgress } from "@/components/loading/RouteProgress";

/*
 * Brand typefaces only — CLAUDE.md Section 7. shadcn's preset ships Geist; it is
 * deliberately not used here. Space Grotesk carries display, Inter carries UI,
 * and IBM Plex Mono is reserved for numbers.
 */
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Creefi — find nano and micro creators, keep contact private",
    template: "%s · Creefi",
  },
  description:
    "A creator-brand marketplace for Tier-2 and Tier-3 brands. Search creators by tier and category, send proposals with credits, and let creators decide when contact details are shared.",
  keywords: [
    "creator marketplace",
    "nano influencers",
    "micro influencers",
    "brand collaborations India",
    "barter collaborations",
    "Creefi",
  ],
};

export const viewport: Viewport = {
  themeColor: "#012AA6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={cn(spaceGrotesk.variable, inter.variable, ibmPlexMono.variable, "font-sans")}
    >
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-[#CCE1FE] selection:text-[#012AA6]">
        <RouteProgress />
        {children}
      </body>
    </html>
  );
}
