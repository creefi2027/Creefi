import { BrandLoader } from "@/components/loading/BrandLoader";

/** Root route loader on the light sky surface, so it hands over cleanly to the page heroes. */
export default function Loading() {
  return (
    <div className="bg-sky grid min-h-dvh place-items-center overflow-hidden">
      <BrandLoader label="Loading Creefi" tone="light" />
    </div>
  );
}
