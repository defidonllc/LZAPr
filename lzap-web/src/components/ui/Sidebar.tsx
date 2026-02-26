import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  CreditCard,
  Zap,
  ArrowLeftRight,
  Settings,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/",            label: "Dashboard",    icon: LayoutDashboard },
  { href: "/cards",       label: "Cards",        icon: CreditCard },
  { href: "/transactions",label: "Transactions", icon: ArrowLeftRight },
  { href: "/liquidity",   label: "Liquidity",    icon: Zap },
  { href: "/settings",    label: "Settings",     icon: Settings },
];

interface SidebarProps {
  onLogout: () => void;
}

export function Sidebar({ onLogout }: SidebarProps) {
  const [location] = useLocation();

  return (
    <aside className="flex flex-col w-60 min-h-screen bg-[#0F1117] border-r border-[#1E2535]">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-6 border-b border-[#1E2535]">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: "rgba(247,147,26,0.15)", border: "1px solid rgba(247,147,26,0.3)" }}
        >
          <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
            <path d="M13 3L5 14h7l-1 7 8-11h-7l1-7z" fill="#F7931A" />
          </svg>
        </div>
        <div>
          <div
            className="text-white font-bold text-base leading-none"
            style={{ fontFamily: "Plus Jakarta Sans", fontWeight: 800 }}
          >
            LZAPr
          </div>
          <div className="text-[10px] text-[#64748B] mt-0.5 tracking-wide">
            LZAPr CARD
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-5 space-y-1">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? location === "/" : location.startsWith(href);
          return (
            <Link key={href} href={href}>
              <a
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 relative",
                  active
                    ? "text-[#F7931A] bg-[#F7931A]/8"
                    : "text-[#64748B] hover:text-[#F1F5F9] hover:bg-[#161B27]"
                )}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-[#F7931A] rounded-r" />
                )}
                <Icon
                  className={cn("w-4 h-4 shrink-0", active ? "text-[#F7931A]" : "")}
                />
                {label}
              </a>
            </Link>
          );
        })}
      </nav>

      {/* Network status */}
      <div className="px-4 py-3 mx-3 mb-3 rounded-lg border border-[#1E2535] bg-[#161B27]">
        <div className="flex items-center gap-2 mb-1">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#10B981]" />
          </span>
          <span className="text-[10px] text-[#10B981] font-medium tracking-wide uppercase">
            Lightning Network
          </span>
        </div>
        <div className="text-[10px] text-[#334155]">No fiat • No KYC • Pure BTC</div>
      </div>

      {/* Logout */}
      <button
        onClick={onLogout}
        className="flex items-center gap-3 px-6 py-4 text-sm text-[#64748B] hover:text-[#EF4444] transition-colors border-t border-[#1E2535] w-full"
      >
        <LogOut className="w-4 h-4" />
        Sign out
      </button>
    </aside>
  );
}
