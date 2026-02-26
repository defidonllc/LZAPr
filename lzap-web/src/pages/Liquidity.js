import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Zap, RefreshCw, Send, AlertCircle } from "lucide-react";
import { RadialBarChart, RadialBar, ResponsiveContainer, Tooltip } from "recharts";
import { StatTile } from "@/components/ui/StatTile";
import { Badge } from "@/components/ui/Badge";
import { apiFetch, formatSats, formatDate } from "@/lib/utils";
const rewardsSchema = z.object({
    destinationNodePubkey: z.string().length(66, "Must be a 66-char hex public key"),
    amountSats: z.coerce.number().int().positive().max(10_000_000),
    memo: z.string().max(128).optional(),
});
const eventTypeVariant = {
    rewardsly: "orange",
    manual: "cyan",
    rebalance: "purple",
};
export function Liquidity() {
    const [node, setNode] = useState(null);
    const [events, setEvents] = useState([]);
    const [rewardsResult, setRewardsResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
        resolver: zodResolver(rewardsSchema),
        defaultValues: { amountSats: 100_000, memo: "LZAPr Rewardsly payout" },
    });
    useEffect(() => {
        Promise.all([
            apiFetch("/liquidity/node").catch(() => null),
            apiFetch("/liquidity/events").catch(() => []),
        ]).then(([n, e]) => {
            setNode(n);
            setEvents(e);
            setLoading(false);
        });
    }, []);
    const onRewardsPayout = async (data) => {
        setRewardsResult(null);
        try {
            const res = await apiFetch("/liquidity/rewards-payout", { method: "POST", body: JSON.stringify(data) });
            setRewardsResult(res.success
                ? `✓ Sent ${res.amountSats.toLocaleString()} sats via Rewardsly ⚡`
                : res.message);
            if (res.success) {
                reset();
                const e = await apiFetch("/liquidity/events");
                setEvents(e);
            }
        }
        catch (err) {
            setRewardsResult(err instanceof Error ? err.message : "Failed");
        }
    };
    const localPct = node && node.totalBalanceSats > 0
        ? Math.round((node.localBalanceSats / node.totalBalanceSats) * 100)
        : 0;
    const gaugeData = [
        { name: "Local", value: localPct, fill: "#F7931A" },
        { name: "Remote", value: 100 - localPct, fill: "#8B5CF6" },
    ];
    return (_jsxs("div", { className: "p-8 md:p-10 space-y-8 max-w-7xl mx-auto", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl md:text-3xl font-bold text-white", style: { fontFamily: "Plus Jakarta Sans" }, children: "Liquidity" }), _jsx("p", { className: "text-sm text-[#64748B] mt-0.5", children: "Channel health \u00B7 Rewardsly funding \u00B7 Grid Switch rebalancing" })] }), _jsx(Badge, { variant: "purple", pulse: true, children: "Lightning Grid" })] }), _jsxs("div", { className: "grid grid-cols-2 xl:grid-cols-4 gap-5 md:gap-6", children: [_jsx(StatTile, { label: "Local Balance", value: node ? formatSats(node.localBalanceSats) : "—", accent: "orange", icon: _jsx(Zap, { className: "w-4 h-4" }) }), _jsx(StatTile, { label: "Remote Balance", value: node ? formatSats(node.remoteBalanceSats) : "—", accent: "purple", icon: _jsx(RefreshCw, { className: "w-4 h-4" }) }), _jsx(StatTile, { label: "Channels", value: node ? String(node.channelCount) : "—", accent: "cyan" }), _jsx(StatTile, { label: "Total Capacity", value: node ? formatSats(node.totalBalanceSats) : "—", accent: "green" })] }), _jsxs("div", { className: "grid grid-cols-1 xl:grid-cols-2 gap-6 md:gap-8", children: [_jsxs("div", { className: "glass rounded-xl p-6", children: [_jsx("h2", { className: "text-sm font-semibold text-[#F1F5F9] mb-5", style: { fontFamily: "Plus Jakarta Sans" }, children: "Channel Balance Distribution" }), _jsxs("div", { className: "flex items-center gap-6", children: [_jsx("div", { className: "w-40 h-40", children: _jsx(ResponsiveContainer, { width: "100%", height: "100%", children: _jsxs(RadialBarChart, { innerRadius: "60%", outerRadius: "100%", data: gaugeData, startAngle: 90, endAngle: -270, children: [_jsx(RadialBar, { dataKey: "value", cornerRadius: 4 }), _jsx(Tooltip, { contentStyle: { background: "#161B27", border: "1px solid #1E2535", borderRadius: 8 }, labelStyle: { color: "#64748B", fontSize: 11 }, itemStyle: { color: "#F1F5F9", fontSize: 12 }, formatter: (v) => [`${v}%`] })] }) }) }), _jsxs("div", { className: "space-y-3", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "w-3 h-3 rounded-full bg-[#F7931A]" }), _jsx("span", { className: "text-sm text-[#64748B]", children: "Local (outbound)" }), _jsxs("span", { className: "mono text-sm text-[#F7931A] font-semibold ml-auto", children: [localPct, "%"] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "w-3 h-3 rounded-full bg-[#8B5CF6]" }), _jsx("span", { className: "text-sm text-[#64748B]", children: "Remote (inbound)" }), _jsxs("span", { className: "mono text-sm text-[#8B5CF6] font-semibold ml-auto", children: [100 - localPct, "%"] })] }), _jsxs("div", { className: "pt-2 border-t border-[#1E2535] text-xs text-[#334155]", children: ["Lightning Network only", _jsx("br", {}), "No fiat rails"] })] })] })] }), _jsxs("div", { className: "glass rounded-xl p-6", children: [_jsxs("div", { className: "flex items-center gap-2 mb-5", children: [_jsx("div", { className: "w-6 h-6 rounded-md flex items-center justify-center", style: { background: "rgba(247,147,26,0.12)" }, children: _jsx(Send, { className: "w-3.5 h-3.5 text-[#F7931A]" }) }), _jsx("h2", { className: "text-sm font-semibold text-[#F1F5F9]", style: { fontFamily: "Plus Jakarta Sans" }, children: "Rewardsly Bitcoin Cashback" })] }), _jsx("p", { className: "text-xs text-[#64748B] mb-5", children: "Phase 3: Retail & Funding \u2014 Fund cards anonymously via Lightspark Rewardsly. Platform KYC only. No cardholder identity required. Pure Lightning Network." }), _jsxs("form", { onSubmit: handleSubmit(onRewardsPayout), className: "space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-xs text-[#64748B] mb-1.5 uppercase tracking-wide font-medium", children: "Destination Node Pubkey" }), _jsx("input", { ...register("destinationNodePubkey"), className: "w-full bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 mono text-xs text-[#F1F5F9] focus:outline-none focus:border-[#F7931A] transition-colors", placeholder: "02abc...66chars" }), errors.destinationNodePubkey && (_jsx("p", { className: "text-[#EF4444] text-xs mt-1", children: errors.destinationNodePubkey.message }))] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs text-[#64748B] mb-1.5 uppercase tracking-wide font-medium", children: "Amount (sats)" }), _jsx("input", { ...register("amountSats"), type: "number", className: "w-full bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 mono text-sm text-[#F7931A] focus:outline-none focus:border-[#F7931A] transition-colors" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs text-[#64748B] mb-1.5 uppercase tracking-wide font-medium", children: "Memo (optional)" }), _jsx("input", { ...register("memo"), className: "w-full bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#F7931A] transition-colors" })] }), rewardsResult && (_jsxs("div", { className: `flex items-start gap-2 p-3 rounded-lg text-xs ${rewardsResult.startsWith("✓")
                                            ? "bg-[#10B981]/8 border border-[#10B981]/15 text-[#10B981]"
                                            : "bg-[#EF4444]/8 border border-[#EF4444]/15 text-[#EF4444]"}`, children: [_jsx(AlertCircle, { className: "w-3.5 h-3.5 mt-0.5 shrink-0" }), rewardsResult] })), _jsx("button", { type: "submit", disabled: isSubmitting, className: "w-full py-2.5 rounded-lg text-sm font-semibold transition-all disabled:opacity-50", style: { background: "linear-gradient(135deg, #F7931A, #e8820f)", color: "#080A0F" }, children: isSubmitting ? "Sending via Rewardsly..." : "Send Rewardsly Payout ⚡" })] })] })] }), _jsxs("div", { className: "glass rounded-xl overflow-hidden", children: [_jsx("div", { className: "px-6 py-5 border-b border-[#1E2535]", children: _jsx("h2", { className: "text-sm font-semibold text-[#F1F5F9]", style: { fontFamily: "Plus Jakarta Sans" }, children: "Funding & Rebalance History" }) }), _jsxs("div", { className: "divide-y divide-[#1E2535]", children: [events.length === 0 && !loading && (_jsx("div", { className: "py-12 text-center text-[#334155] text-sm", children: "No events yet." })), events.map((ev) => (_jsxs(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, className: "flex items-center justify-between px-6 py-4", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx(Badge, { variant: eventTypeVariant[ev.type] ?? "muted", children: ev.type }), _jsx("span", { className: "text-sm text-[#64748B]", children: ev.notes ?? "—" })] }), _jsxs("div", { className: "text-right", children: [_jsxs("div", { className: "mono text-sm font-semibold text-[#F7931A]", children: ["+", ev.amountSats.toLocaleString(), " sats"] }), _jsx("div", { className: "text-xs text-[#334155]", children: formatDate(ev.timestamp) })] })] }, ev.id)))] })] })] }));
}
