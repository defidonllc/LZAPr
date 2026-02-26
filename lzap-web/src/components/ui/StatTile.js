import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from "@/lib/utils";
const accentClasses = {
    orange: "text-[#F7931A]",
    purple: "text-[#8B5CF6]",
    cyan: "text-[#22D3EE]",
    green: "text-[#10B981]",
};
const accentBorder = {
    orange: "border-t-[#F7931A]",
    purple: "border-t-[#8B5CF6]",
    cyan: "border-t-[#22D3EE]",
    green: "border-t-[#10B981]",
};
export function StatTile({ label, value, subtext, icon, accent = "orange", className, }) {
    return (_jsxs("div", { className: cn("glass rounded-xl p-5 md:p-6 border-t-2", accentBorder[accent], className), children: [_jsxs("div", { className: "flex items-start justify-between mb-3", children: [_jsx("span", { className: "text-xs font-medium text-[#64748B] uppercase tracking-widest", children: label }), icon && (_jsx("span", { className: cn("opacity-60", accentClasses[accent]), children: icon }))] }), _jsx("div", { className: cn("mono text-2xl font-semibold leading-none mb-1", accentClasses[accent]), children: value }), subtext && (_jsx("div", { className: "text-xs text-[#64748B] mt-1", children: subtext }))] }));
}
