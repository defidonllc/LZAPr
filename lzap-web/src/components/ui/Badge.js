import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from "@/lib/utils";
const variants = {
    success: "bg-[#10B981]/10 text-[#10B981] border-[#10B981]/20",
    warning: "bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/20",
    danger: "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/20",
    muted: "bg-[#334155]/30 text-[#64748B] border-[#334155]/50",
    orange: "bg-[#F7931A]/10 text-[#F7931A] border-[#F7931A]/20",
    purple: "bg-[#8B5CF6]/10 text-[#8B5CF6] border-[#8B5CF6]/20",
    cyan: "bg-[#22D3EE]/10 text-[#22D3EE] border-[#22D3EE]/20",
};
export function Badge({ children, variant = "muted", pulse = false, className }) {
    return (_jsxs("span", { className: cn("inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border", variants[variant], className), children: [pulse && (_jsxs("span", { className: "relative flex h-1.5 w-1.5", children: [_jsx("span", { className: cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", variant === "success" && "bg-[#10B981]", variant === "warning" && "bg-[#F59E0B]", variant === "danger" && "bg-[#EF4444]", variant === "cyan" && "bg-[#22D3EE]") }), _jsx("span", { className: cn("relative inline-flex rounded-full h-1.5 w-1.5", variant === "success" && "bg-[#10B981]", variant === "warning" && "bg-[#F59E0B]", variant === "danger" && "bg-[#EF4444]", variant === "cyan" && "bg-[#22D3EE]") })] })), children] }));
}
