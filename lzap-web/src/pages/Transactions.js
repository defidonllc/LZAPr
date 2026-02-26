import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState, useCallback } from "react";
import { Activity, Filter, RefreshCw, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { apiFetch, formatDate, truncateId } from "@/lib/utils";
import { useWallet } from "@/context/WalletContext";
import { isNwcWallet, fetchWalletTransactions, } from "@/lib/nwc";
const statusVariant = {
    confirmed: "success",
    pending: "warning",
    failed: "danger",
};
function toUnified(cardTx) {
    return {
        ...cardTx,
        source: "card",
    };
}
export function Transactions() {
    const { wallet } = useWallet();
    const [cardTxs, setCardTxs] = useState([]);
    const [walletTxs, setWalletTxs] = useState([]);
    const [walletLoading, setWalletLoading] = useState(false);
    const [walletError, setWalletError] = useState(null);
    const [filter, setFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [newIds, setNewIds] = useState(new Set());
    const loadCardTxs = useCallback(async () => {
        setLoading(true);
        try {
            const data = await apiFetch(`/transactions?limit=100${filter !== "all" ? `&status=${filter}` : ""}`);
            setCardTxs(data);
        }
        finally {
            setLoading(false);
        }
    }, [filter]);
    const loadWalletTxs = useCallback(async () => {
        if (!wallet || !isNwcWallet(wallet))
            return;
        setWalletLoading(true);
        setWalletError(null);
        try {
            const data = await fetchWalletTransactions(wallet, 100);
            setWalletTxs(data);
        }
        catch (err) {
            setWalletError(err instanceof Error ? err.message : "Failed to load wallet history");
            setWalletTxs([]);
        }
        finally {
            setWalletLoading(false);
        }
    }, [wallet]);
    useEffect(() => {
        void loadCardTxs();
    }, [loadCardTxs]);
    useEffect(() => {
        if (wallet && isNwcWallet(wallet)) {
            void loadWalletTxs();
        }
        else {
            setWalletTxs([]);
            setWalletError(null);
        }
    }, [wallet, loadWalletTxs]);
    // SSE for live card tap updates
    useEffect(() => {
        const es = new EventSource("/api/v1/transactions/stream");
        es.onmessage = (e) => {
            const data = JSON.parse(e.data);
            if (data.type === "transaction" && data.data) {
                const tx = data.data;
                if (filter === "all" || filter === tx.status) {
                    setCardTxs((prev) => [tx, ...prev.slice(0, 99)]);
                    setNewIds((prev) => new Set([...prev, tx.id]));
                    setTimeout(() => setNewIds((prev) => {
                        const n = new Set(prev);
                        n.delete(tx.id);
                        return n;
                    }), 1500);
                }
            }
        };
        return () => es.close();
    }, [filter]);
    const merged = [
        ...cardTxs.map(toUnified),
        ...walletTxs,
    ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    const filtered = filter === "all"
        ? merged
        : merged.filter((tx) => tx.status === filter);
    const hasWallet = !!wallet && isNwcWallet(wallet);
    return (_jsxs("div", { className: "p-8 md:p-10 space-y-8 max-w-7xl mx-auto", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl md:text-3xl font-bold text-white", style: { fontFamily: "Plus Jakarta Sans" }, children: "Transactions" }), _jsx("p", { className: "text-sm text-[#64748B] mt-1.5", children: hasWallet
                                    ? "Card taps + wallet history"
                                    : "Card tap history — connect NWC for full wallet history" })] }), _jsxs("div", { className: "flex items-center gap-2", children: [hasWallet && (_jsxs("button", { onClick: () => void loadWalletTxs(), disabled: walletLoading, className: "flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border border-[#1E2535] text-[#64748B] hover:text-[#F1F5F9] hover:bg-[#1E2535] transition-colors disabled:opacity-50", children: [_jsx(RefreshCw, { className: `w-3.5 h-3.5 ${walletLoading ? "animate-spin" : ""}` }), " ", "Refresh wallet"] })), _jsx(Badge, { variant: "cyan", pulse: true, children: "Live" })] })] }), walletError && (_jsxs("div", { className: "p-4 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/20 text-sm text-[#EF4444]", children: ["Wallet history: ", walletError] })), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx(Filter, { className: "w-4 h-4 text-[#334155]" }), ["all", "confirmed", "failed"].map((f) => (_jsx("button", { onClick: () => setFilter(f), className: `px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${filter === f
                            ? "bg-[#F7931A]/10 text-[#F7931A] border border-[#F7931A]/20"
                            : "text-[#64748B] hover:text-[#F1F5F9] border border-transparent"}`, children: f }, f)))] }), _jsxs("div", { className: "glass rounded-xl overflow-hidden", children: [_jsxs("div", { className: "grid grid-cols-12 gap-4 px-6 py-4 border-b border-[#1E2535] text-xs text-[#334155] uppercase tracking-widest font-medium", children: [_jsx("div", { className: "col-span-2", children: "Source" }), _jsx("div", { className: "col-span-2", children: "Amount" }), _jsx("div", { className: "col-span-4", children: "Description" }), _jsx("div", { className: "col-span-2", children: "Status" }), _jsx("div", { className: "col-span-2 text-right", children: "Time" })] }), (loading && !hasWallet) || (hasWallet && walletLoading && walletTxs.length === 0) ? (_jsx("div", { className: "py-16 text-center text-[#334155] text-sm", children: "Loading..." })) : (_jsxs("div", { className: "divide-y divide-[#1E2535]", children: [filtered.map((tx) => (_jsxs("div", { className: `grid grid-cols-12 gap-4 px-6 py-4 items-center border-l-2 transition-all duration-300 ${newIds.has(tx.id)
                                    ? "border-l-[#22D3EE] bg-[#22D3EE]/4 tx-new"
                                    : "border-l-transparent hover:bg-[#161B27]"}`, children: [_jsx("div", { className: "col-span-2 flex items-center gap-1.5", children: tx.source === "card" ? (_jsxs(_Fragment, { children: [_jsx(Activity, { className: "w-3.5 h-3.5 text-[#22D3EE]" }), _jsxs("span", { className: "text-xs text-[#64748B]", children: ["Card ", truncateId(tx.cardId, 6)] })] })) : (_jsxs(_Fragment, { children: [_jsx(Wallet, { className: "w-3.5 h-3.5 text-[#8B5CF6]" }), _jsx("span", { className: "text-xs text-[#8B5CF6]", children: "Wallet" })] })) }), _jsx("div", { className: `col-span-2 mono text-sm font-semibold ${tx.source === "card" || (tx.source === "wallet" && tx.amountSats < 0)
                                            ? "text-[#F7931A]"
                                            : "text-[#10B981]"}`, children: tx.source === "card"
                                            ? `-${Math.abs(tx.amountSats).toLocaleString()} sats`
                                            : tx.amountSats >= 0
                                                ? `+${tx.amountSats.toLocaleString()} sats`
                                                : `-${Math.abs(tx.amountSats).toLocaleString()} sats` }), _jsx("div", { className: "col-span-4 text-sm text-[#F1F5F9] truncate", children: tx.source === "card"
                                            ? tx.merchantHint ?? (_jsx("span", { className: "text-[#334155]", children: "P2P Lightning tap" }))
                                            : tx.description ?? (_jsx("span", { className: "text-[#334155]", children: tx.type === "incoming" ? "Incoming payment" : "Outgoing payment" })) }), _jsx("div", { className: "col-span-2", children: _jsx(Badge, { variant: statusVariant[tx.status] ?? "muted", children: tx.status }) }), _jsx("div", { className: "col-span-2 text-right text-xs text-[#334155]", children: formatDate(tx.timestamp) })] }, `${tx.source}-${tx.id}`))), filtered.length === 0 && (_jsxs("div", { className: "py-16 text-center text-[#334155] text-sm", children: ["No transactions yet.", hasWallet
                                        ? " Your wallet history loads when you connect via NWC."
                                        : " Connect your NWC wallet to see full history."] }))] }))] })] }));
}
