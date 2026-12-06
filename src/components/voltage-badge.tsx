import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export interface VoltageBadgeProps {
  voltage?: "high" | "low" | null;
  className?: string;
}

/**
 * Admin-chosen highlight tag. Text is always present, so the meaning never
 * depends on colour alone; both variants read well in light and dark themes.
 */
export function VoltageBadge({ voltage, className }: VoltageBadgeProps) {
  if (!voltage) return null;

  const isHigh = voltage === "high";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[10px] font-bold leading-none",
        isHigh
          ? "border-voltage-high/50 bg-voltage-high/20 text-voltage-high"
          : "border-voltage-low/40 bg-voltage-low/10 text-voltage-low",
        className
      )}
    >
      {isHigh && (
        <Zap className="size-3 shrink-0" fill="currentColor" aria-hidden="true" />
      )}
      {isHigh ? "High Voltage" : "Low Voltage"}
    </span>
  );
}
