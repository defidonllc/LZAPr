import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { CreditCard, Zap, Activity, TrendingUp, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { StatTile } from "@/components/ui/StatTile";
import { Badge } from "@/components/ui/Badge";
import { formatSats, formatDate, apiFetch } from "@/lib/utils";
export function Dashboard() {
    const [stats, setStats] = useState(null);
    const [cards, setCards] = useState([]);
    const [recentTxs, setRecentTxs] = useState([]);
    const [newTxIds, setNewTxIds] = useState(new Set());
    const eventSourceRef = useRef(null);
    useEffect(() => {
        void apiFetch("/transactions/stats").then(setStats).catch(() => null);
        void apiFetch("/cards").then(setCards).catch(() => null);
        void apiFetch("/transactions?limit=20").then(setRecentTxs).catch(() => null);
    }, []);
    // Live transaction SSE feed (no auth — stream is public)
    useEffect(() => {
        const es = new EventSource(`/api/v1/transactions/stream`);
        eventSourceRef.current = es;
        es.onmessage = (e) => {
            const data = JSON.parse(e.data);
            if (data.type === "transaction" && data.data) {
                const tx = data.data;
                setRecentTxs((prev) => [tx, ...prev.slice(0, 19)]);
                setNewTxIds((prev) => new Set([...prev, tx.id]));
                setTimeout(() => {
                    setNewTxIds((prev) => {
                        const next = new Set(prev);
                        next.delete(tx.id);
                        return next;
                    });
                }, 1500);
            }
        };
        return () => es.close();
    }, []);
    const activeCards = cards.filter((c) => c.active).length;
    const totalBalance = cards.reduce((s, c) => s + c.balanceSats, 0);
    return (_jsxs("div", { className: "p-8 md:p-10 space-y-8 max-w-7xl mx-auto", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl md:text-3xl font-bold text-white", style: { fontFamily: "Plus Jakarta Sans" }, children: "Dashboard" }), _jsx("p", { className: "text-sm text-[#64748B] mt-1.5", children: "Lightning Network \u00B7 Satoshis only \u00B7 No fiat" })] }), _jsx(Badge, { variant: "success", pulse: true, children: "Live" })] }), _jsxs("div", { className: "grid grid-cols-2 xl:grid-cols-4 gap-5", children: [_jsx(motion.div, { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0 }, children: _jsx(StatTile, { label: "Active Cards", value: String(activeCards), subtext: `${cards.length} total issued`, icon: _jsx(CreditCard, { className: "w-4 h-4" }), accent: "orange" }) }), _jsx(motion.div, { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.05 }, children: _jsx(StatTile, { label: "Total Balance", value: formatSats(totalBalance), subtext: "across all card wallets", icon: _jsx(Zap, { className: "w-4 h-4" }), accent: "purple" }) }), _jsx(motion.div, { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.1 }, children: _jsx(StatTile, { label: "24h Tap Volume", value: stats ? formatSats(stats.last24hSats) : "—", subtext: stats ? `${stats.last24hTaps} taps` : "Loading...", icon: _jsx(TrendingUp, { className: "w-4 h-4" }), accent: "cyan" }) }), _jsx(motion.div, { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.15 }, children: _jsx(StatTile, { label: "Network", value: "Lightning", subtext: "Bitcoin \u00B7 P2P \u00B7 No KYC", icon: _jsx(Activity, { className: "w-4 h-4" }), accent: "green" }) })] }), _jsxs("div", { className: "grid grid-cols-1 xl:grid-cols-5 gap-8", children: [_jsxs("div", { className: "xl:col-span-3 glass rounded-xl overflow-hidden", children: [_jsxs("div", { className: "flex items-center justify-between px-6 py-5 border-b border-[#1E2535]", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Activity, { className: "w-4 h-4 text-[#22D3EE]" }), _jsx("span", { className: "text-sm font-semibold text-[#F1F5F9]", style: { fontFamily: "Plus Jakarta Sans" }, children: "Live Tap Feed" })] }), _jsx(Badge, { variant: "cyan", pulse: true, children: "streaming" })] }), _jsxs("div", { className: "divide-y divide-[#1E2535]", children: [recentTxs.length === 0 && (_jsx("div", { className: "px-6 py-14 text-center text-[#334155] text-sm", children: "No transactions yet. Card taps will appear here instantly." })), recentTxs.map((tx) => (_jsxs("div", { className: `flex items-center justify-between px-6 py-4 border-l-2 transition-all duration-300 ${newTxIds.has(tx.id)
                                            ? "border-l-[#22D3EE] bg-[#22D3EE]/5"
                                            : "border-l-transparent"}`, children: [_jsxs("div", { children: [_jsxs("div", { className: "text-xs text-[#64748B] mono truncate max-w-[160px]", children: [tx.cardId.slice(0, 12), "..."] }), _jsx("div", { className: "text-xs text-[#334155] mt-0.5", children: tx.merchantHint ?? "P2P Lightning tap" })] }), _jsxs("div", { className: "text-right", children: [_jsxs("div", { className: "mono text-sm font-semibold text-[#F7931A]", children: ["-", tx.amountSats.toLocaleString(), " sats"] }), _jsx("div", { className: "text-xs text-[#334155]", children: formatDate(tx.timestamp) })] })] }, tx.id)))] }), _jsx("div", { className: "px-6 py-4 border-t border-[#1E2535]", children: _jsx(Link, { href: "/transactions", children: _jsxs("a", { className: "flex items-center gap-1 text-xs text-[#64748B] hover:text-[#F7931A] transition-colors", children: ["View all transactions ", _jsx(ArrowRight, { className: "w-3 h-3" })] }) }) })] }), _jsxs("div", { className: "xl:col-span-2 glass rounded-xl overflow-hidden", children: [_jsx("div", { className: "flex items-center justify-between px-6 py-5 border-b border-[#1E2535]", children: _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(CreditCard, { className: "w-4 h-4 text-[#F7931A]" }), _jsx("span", { className: "text-sm font-semibold text-[#F1F5F9]", style: { fontFamily: "Plus Jakarta Sans" }, children: "Cards" })] }) }), _jsxs("div", { className: "divide-y divide-[#1E2535]", children: [cards.slice(0, 6).map((card) => (_jsxs("div", { className: "flex items-center justify-between px-6 py-4", children: [_jsxs("div", { children: [_jsx("div", { className: "text-sm text-[#F1F5F9] font-medium truncate max-w-[120px]", children: card.label }), _jsxs("div", { className: "mono text-xs text-[#64748B] mt-0.5", children: [card.balanceSats.toLocaleString(), " sats"] })] }), _jsx(Badge, { variant: !card.active ? "danger" : !card.programmed ? "warning" : "success", children: !card.active ? "Revoked" : !card.programmed ? "Setup" : "Active" })] }, card.id))), cards.length === 0 && (_jsx("div", { className: "px-6 py-14 text-center text-[#334155] text-sm", children: "No cards issued yet." }))] }), _jsx("div", { className: "px-6 py-4 border-t border-[#1E2535]", children: _jsx(Link, { href: "/cards", children: _jsxs("a", { className: "flex items-center gap-1 text-xs text-[#64748B] hover:text-[#F7931A] transition-colors", children: ["Manage cards ", _jsx(ArrowRight, { className: "w-3 h-3" })] }) }) })] })] })] }));
}
