import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  lead,
  tone = "light",
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  tone?: "light" | "dark";
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex max-w-3xl flex-col gap-4",
        align === "center" ? "mx-auto items-center text-center" : "items-start text-left",
        className,
      )}
    >
      {eyebrow && <span className={cn("chip-glass", tone === "dark" && "")}>{eyebrow}</span>}
      <h2
        className={cn(
          "font-heading text-3xl font-semibold leading-[1.08] tracking-[-0.025em] sm:text-4xl lg:text-[2.6rem]",
          tone === "dark" ? "text-[#0A1838]" : "text-[#0A1838]",
        )}
      >
        {title}
      </h2>
      {lead && (
        <p className={cn("text-base leading-relaxed sm:text-lg", tone === "dark" ? "text-[#4A5B7D]" : "text-muted-foreground")}>
          {lead}
        </p>
      )}
    </div>
  );
}
