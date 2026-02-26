import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface StatTileProps {
  label: string;
  value: string;
  subtext?: string;
  icon?: ReactNode;
  accent?: "orange" | "purple" | "cyan" | "green";
  className?: string;
}

const accentClasses = {
  orange: "text-[#F7931A]",
  purple: "text-[#8B5CF6]",
  cyan:   "text-[#22D3EE]",
  green:  "text-[#10B981]",
};

const accentBorder = {
  orange: "border-t-[#F7931A]",
  purple: "border-t-[#8B5CF6]",
  cyan:   "border-t-[#22D3EE]",
  green:  "border-t-[#10B981]",
};

export function StatTile({
  label,
  value,
  subtext,
  icon,
  accent = "orange",
  className,
}: StatTileProps) {
  return (
    <div
      className={cn(
        "glass rounded-xl p-5 md:p-6 border-t-2",
        accentBorder[accent],
        className
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <span className="text-xs font-medium text-[#64748B] uppercase tracking-widest">
          {label}
        </span>
        {icon && (
          <span className={cn("opacity-60", accentClasses[accent])}>{icon}</span>
        )}
      </div>
      <div
        className={cn(
          "mono text-2xl font-semibold leading-none mb-1",
          accentClasses[accent]
        )}
      >
        {value}
      </div>
      {subtext && (
        <div className="text-xs text-[#64748B] mt-1">{subtext}</div>
      )}
    </div>
  );
}
