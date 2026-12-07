import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";

export interface VoltageBadgeProps {
  voltage?: "high" | "low" | null;
  className?: string;
}

/**
 * Admin-chosen highlight tag.
 * - High: solid circular Flame badge with an accessible label and tooltip.
 * - Low: small, neutral blue-slate outlined chip so it stays secondary to high.
 */
export function VoltageBadge({ voltage, className }: VoltageBadgeProps) {
  if (!voltage) return null;

  if (voltage === "high") {
    return (
      <span
        role="img"
        aria-label="High Voltage match"
        title="High Voltage match"
        className={cn(
          "inline-flex size-7 shrink-0 items-center justify-center rounded-full",
          "bg-gradient-to-br from-orange-500 to-red-600 text-white",
          "shadow-sm shadow-red-500/30 ring-2 ring-background",
          "motion-safe:animate-pulse",
          className
        )}
      >
        <Flame
          className="size-4 shrink-0"
          fill="currentColor"
          aria-hidden="true"
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-none",
        "border-voltage-low/40 bg-voltage-low/5 text-voltage-low",
        className
      )}
    >
      Low Voltage
    </span>
  );
}
