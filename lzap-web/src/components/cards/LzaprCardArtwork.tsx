/**
 * Physical LZAPr card artwork component.
 * Renders a dark metallic card with Bitcoin Orange gradient,
 * Lightning bolt logo, and card details — like Visa/MC card previews.
 */

import { cn } from "@/lib/utils";

interface LzaprCardArtworkProps {
  label?: string;
  balanceSats?: number;
  active?: boolean;
  programmed?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const sizes = {
  sm: "w-48 h-[7.5rem]",
  md: "w-64 h-40",
  lg: "w-80 h-[12.5rem]",
};

const textSizes = {
  sm: { label: "text-xs", balance: "text-sm", id: "text-[10px]" },
  md: { label: "text-sm", balance: "text-base", id: "text-xs" },
  lg: { label: "text-base", balance: "text-xl", id: "text-sm" },
};

export function LzaprCardArtwork({
  label = "LZAPr Card",
  balanceSats,
  active = true,
  programmed = false,
  className,
  size = "md",
}: LzaprCardArtworkProps) {
  return (
    <div
      className={cn(
        sizes[size],
        "relative rounded-2xl overflow-hidden select-none",
        active ? "opacity-100" : "opacity-40 grayscale",
        className
      )}
      style={{
        background:
          "linear-gradient(135deg, #13151A 0%, #1a1f2e 40%, #0f1117 60%, #1a1020 100%)",
        boxShadow: active
          ? "0 8px 32px rgba(247,147,26,0.2), 0 2px 8px rgba(0,0,0,0.5)"
          : "0 4px 16px rgba(0,0,0,0.4)",
      }}
    >
      {/* Metallic shimmer overlay */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          background:
            "linear-gradient(135deg, transparent 0%, rgba(255,255,255,0.15) 50%, transparent 100%)",
        }}
      />

      {/* Circuit pattern */}
      <div
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage:
            "linear-gradient(rgba(247,147,26,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(247,147,26,0.3) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      />

      {/* Orange accent line top */}
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#F7931A] to-transparent opacity-60" />

      {/* Content */}
      <div className="relative h-full flex flex-col justify-between p-4">
        {/* Top row */}
        <div className="flex items-start justify-between">
          {/* Lightning bolt logo */}
          <div className="flex items-center gap-1.5">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className={cn(
                size === "sm" ? "w-5 h-5" : size === "md" ? "w-6 h-6" : "w-8 h-8"
              )}
            >
              <path
                d="M13 3L5 14h7l-1 7 8-11h-7l1-7z"
                fill="#F7931A"
                stroke="#F7931A"
                strokeWidth="0.5"
              />
            </svg>
            <span
              className="font-display font-800 tracking-tight text-white"
              style={{
                fontSize: size === "sm" ? "14px" : size === "md" ? "16px" : "20px",
                fontFamily: "Plus Jakarta Sans",
                fontWeight: 800,
              }}
            >
              LZAPr
            </span>
          </div>

          {/* NFC chip */}
          <div className="opacity-40">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className={cn(size === "sm" ? "w-5 h-5" : "w-6 h-6")}
            >
              <rect x="5" y="7" width="14" height="10" rx="2" stroke="#F7931A" strokeWidth="1.5" />
              <path d="M9 12h6M9 9.5v5M15 9.5v5" stroke="#F7931A" strokeWidth="1" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Bottom row */}
        <div>
          {balanceSats !== undefined && (
            <div
              className={cn("mono font-semibold text-[#F7931A] mb-1", textSizes[size].balance)}
            >
              {balanceSats.toLocaleString()} sats
            </div>
          )}
          <div className="flex items-end justify-between">
            <span
              className={cn("text-[#64748B] font-medium truncate max-w-[70%]", textSizes[size].label)}
              style={{ fontFamily: "Inter" }}
            >
              {label}
            </span>
            <span className={cn("text-[#334155] mono", textSizes[size].id)}>
              {!programmed && (
                <span className="text-[#F59E0B] opacity-80">UNPROGRAMMED</span>
              )}
              {programmed && active && (
                <span className="text-[#10B981] opacity-80">ACTIVE</span>
              )}
              {!active && (
                <span className="text-[#EF4444] opacity-80">REVOKED</span>
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
