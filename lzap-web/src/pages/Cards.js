import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { Html5Qrcode } from "html5-qrcode";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Download, Trash2, Smartphone, Scan, Camera, Type, Wallet, RefreshCw } from "lucide-react";
import { LzaprCardArtwork } from "@/components/cards/LzaprCardArtwork";
import { Badge } from "@/components/ui/Badge";
import { apiFetch, formatSats, formatDate } from "@/lib/utils";
const newCardSchema = z.object({
    label: z.string().min(1).max(64),
    dailyLimitSats: z.coerce.number().int().positive().max(10_000_000),
    txLimitSats: z.coerce.number().int().positive().max(1_000_000),
});
export function Cards() {
    const [cards, setCards] = useState([]);
    const [showIssueModal, setShowIssueModal] = useState(false);
    const [programmingCard, setProgrammingCard] = useState(null);
    const [selectedCard, setSelectedCard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [lzaprExport, setLzaprExport] = useState(null);
    const [scanToPayCard, setScanToPayCard] = useState(null);
    const [scanMode, setScanMode] = useState("camera");
    const [scanBolt11, setScanBolt11] = useState("");
    const [scanPaying, setScanPaying] = useState(false);
    const [scanError, setScanError] = useState(null);
    const [fundCardModal, setFundCardModal] = useState(null);
    const qrScannerRef = useRef(null);
    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
        resolver: zodResolver(newCardSchema),
        defaultValues: { dailyLimitSats: 100_000, txLimitSats: 50_000 },
    });
    const loadCards = async (showLoading = true) => {
        if (showLoading)
            setLoading(true);
        try {
            const data = await apiFetch("/cards");
            setCards(data);
        }
        finally {
            if (showLoading)
                setLoading(false);
        }
    };
    const [refreshing, setRefreshing] = useState(false);
    const onRefresh = async () => {
        setRefreshing(true);
        await loadCards(false);
        setRefreshing(false);
    };
    useEffect(() => { void loadCards(); }, []);
    // Camera scanner for Scan to Pay
    useEffect(() => {
        if (!scanToPayCard || scanMode !== "camera")
            return;
        const el = document.getElementById("scan-to-pay-qr-reader");
        if (!el)
            return;
        const scanner = new Html5Qrcode("scan-to-pay-qr-reader");
        qrScannerRef.current = scanner;
        scanner
            .start({ facingMode: "environment" }, { fps: 5, qrbox: { width: 250, height: 250 } }, (decodedText) => {
            if (decodedText && (decodedText.startsWith("lnbc") || decodedText.startsWith("LNURL") || decodedText.startsWith("lnurl") || decodedText.startsWith("https://") || decodedText.startsWith("http://"))) {
                setScanBolt11(decodedText);
                setScanError(null);
                setScanMode("paste");
                void scanner.stop().catch(() => { });
                qrScannerRef.current = null;
            }
        }, () => { })
            .catch((err) => {
            setScanError(err?.message ?? "Camera access denied");
        });
        return () => {
            scanner
                .stop()
                .then(() => scanner.clear())
                .catch(() => { });
            qrScannerRef.current = null;
        };
    }, [scanToPayCard, scanMode]);
    const onIssueCard = async (data) => {
        const res = await apiFetch("/cards", {
            method: "POST",
            body: JSON.stringify(data),
        });
        setShowIssueModal(false);
        reset();
        setProgrammingCard(res);
        void loadCards();
    };
    const onRevokeCard = async (card) => {
        if (!confirm(`Revoke card "${card.label}"? This cannot be undone.`))
            return;
        await apiFetch(`/cards/${card.id}`, { method: "DELETE" });
        void loadCards();
        if (selectedCard?.id === card.id)
            setSelectedCard(null);
    };
    return (_jsxs("div", { className: "p-8 md:p-10 space-y-8 max-w-7xl mx-auto", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl md:text-3xl font-bold text-white", style: { fontFamily: "Plus Jakarta Sans" }, children: "Cards" }), _jsxs("p", { className: "text-sm text-[#64748B] mt-1.5", children: [cards.length, " cards \u00B7 Lightning Network"] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsxs("button", { onClick: onRefresh, disabled: refreshing, className: "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-[#1E2535] text-[#64748B] hover:text-[#F1F5F9] hover:bg-[#1E2535] transition-colors disabled:opacity-50", children: [_jsx(RefreshCw, { className: `w-4 h-4 ${refreshing ? "animate-spin" : ""}` }), " Refresh"] }), _jsxs("button", { onClick: () => setShowIssueModal(true), className: "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all", style: { background: "linear-gradient(135deg, #F7931A 0%, #e8820f 100%)", color: "#080A0F" }, children: [_jsx(Plus, { className: "w-4 h-4" }), " Issue Card"] })] })] }), loading && (_jsx("div", { className: "text-center py-24 text-[#334155]", children: "Loading cards..." })), _jsx("div", { className: "grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 md:gap-6", children: cards.map((card) => (_jsxs(motion.div, { initial: { opacity: 0, scale: 0.95 }, animate: { opacity: 1, scale: 1 }, className: "glass rounded-xl p-5 md:p-6 cursor-pointer hover:border-[#2A3650] transition-all", onClick: () => setSelectedCard(card), children: [_jsx(LzaprCardArtwork, { label: card.label, balanceSats: card.balanceSats, active: card.active, programmed: card.programmed, size: "sm", className: "mb-3 w-full" }), _jsxs("div", { className: "space-y-1", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-xs text-[#F1F5F9] font-medium truncate", children: card.label }), _jsx(Badge, { variant: !card.active ? "danger" : !card.programmed ? "warning" : "success", children: !card.active ? "Revoked" : !card.programmed ? "Setup" : "Active" })] }), _jsx("div", { className: "mono text-xs text-[#F7931A]", children: formatSats(card.balanceSats) }), _jsxs("div", { className: "text-xs text-[#334155]", children: ["Limit: ", formatSats(card.dailyLimitSats), "/day"] })] })] }, card.id))) }), _jsx(AnimatePresence, { children: showIssueModal && (_jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/70 backdrop-blur-sm", children: _jsxs(motion.div, { initial: { opacity: 0, scale: 0.95 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.95 }, className: "glass rounded-2xl p-6 md:p-8 w-full max-w-md glow-orange", children: [_jsxs("div", { className: "flex items-center justify-between mb-6", children: [_jsx("h2", { className: "text-lg font-bold text-white", style: { fontFamily: "Plus Jakarta Sans" }, children: "Issue New LZAPr Card" }), _jsx("button", { onClick: () => setShowIssueModal(false), className: "text-[#64748B] hover:text-[#F1F5F9]", children: _jsx(X, { className: "w-5 h-5" }) })] }), _jsxs("form", { onSubmit: handleSubmit(onIssueCard), className: "space-y-5", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-xs text-[#64748B] font-medium mb-1.5 uppercase tracking-wide", children: "Card Label" }), _jsx("input", { ...register("label"), className: "w-full bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 text-[#F1F5F9] text-sm focus:outline-none focus:border-[#F7931A] transition-colors", placeholder: "e.g. Card 001, Alice, Wallet A" }), errors.label && _jsx("p", { className: "text-[#EF4444] text-xs mt-1", children: errors.label.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs text-[#64748B] font-medium mb-1.5 uppercase tracking-wide", children: "Daily Limit (sats)" }), _jsx("input", { ...register("dailyLimitSats"), type: "number", className: "w-full bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 text-[#F7931A] mono text-sm focus:outline-none focus:border-[#F7931A] transition-colors" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs text-[#64748B] font-medium mb-1.5 uppercase tracking-wide", children: "Per-Tap Limit (sats)" }), _jsx("input", { ...register("txLimitSats"), type: "number", className: "w-full bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 text-[#F7931A] mono text-sm focus:outline-none focus:border-[#F7931A] transition-colors" })] }), _jsx("div", { className: "p-4 rounded-lg bg-[#F7931A]/5 border border-[#F7931A]/10 text-xs text-[#64748B]", children: "A QR code will be generated. Scan it with the Bolt Card NFC Programmer app, then tap a blank NTAG 424 DNA card to activate." }), _jsx("button", { type: "submit", disabled: isSubmitting, className: "w-full py-3 rounded-lg font-semibold text-sm transition-all disabled:opacity-50", style: { background: "linear-gradient(135deg, #F7931A, #e8820f)", color: "#080A0F" }, children: isSubmitting ? "Generating keys..." : "Issue Card" })] })] }) })) }), _jsx(AnimatePresence, { children: programmingCard && (_jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/80 backdrop-blur-sm", children: _jsxs(motion.div, { initial: { opacity: 0, scale: 0.95 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.95 }, className: "glass rounded-2xl p-6 md:p-8 w-full max-w-md", children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsx("h2", { className: "text-lg font-bold text-white", style: { fontFamily: "Plus Jakarta Sans" }, children: "Program Your Card" }), _jsx("button", { onClick: () => setProgrammingCard(null), className: "text-[#64748B] hover:text-[#F1F5F9]", children: _jsx(X, { className: "w-5 h-5" }) })] }), _jsx("div", { className: "bg-white rounded-xl p-4 mb-5 flex items-center justify-center", children: _jsx("img", { src: programmingCard.qrDataUrl, alt: "Card programming QR", className: "w-64 h-64" }) }), _jsxs("div", { className: "space-y-3 mb-5", children: [_jsxs("div", { className: "p-3 rounded-lg bg-[#F59E0B]/8 border border-[#F59E0B]/15", children: [_jsx("p", { className: "text-xs text-[#F59E0B] font-medium mb-1", children: "\u26A0\uFE0F Security Notice" }), _jsx("p", { className: "text-xs text-[#64748B]", children: "This QR contains plaintext AES-128 keys. Scan only on a private, trusted network. Keys are shown once only." })] }), _jsxs("p", { className: "text-xs text-[#64748B]", children: ["1. Open the Bolt Card NFC Programmer app on Android", _jsx("br", {}), "2. Scan this QR code", _jsx("br", {}), "3. Tap a blank NTAG 424 DNA card to your phone"] })] }), _jsxs("div", { className: "flex gap-4", children: [_jsxs("a", { href: programmingCard.qrDataUrl, download: `lzapr-card-${programmingCard.cardId.slice(0, 8)}.png`, className: "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border border-[#1E2535] text-[#64748B] hover:text-[#F1F5F9] transition-colors", children: [_jsx(Download, { className: "w-3.5 h-3.5" }), " Save QR"] }), _jsx("button", { onClick: () => setProgrammingCard(null), className: "flex-1 py-2 rounded-lg text-sm font-semibold", style: { background: "linear-gradient(135deg, #F7931A, #e8820f)", color: "#080A0F" }, children: "Done \u2014 Card is Live \u26A1" })] })] }) })) }), _jsx(AnimatePresence, { children: selectedCard && (_jsx("div", { className: "fixed inset-0 z-40 flex justify-end", onClick: () => setSelectedCard(null), children: _jsxs(motion.div, { initial: { x: "100%" }, animate: { x: 0 }, exit: { x: "100%" }, transition: { type: "spring", damping: 30, stiffness: 300 }, className: "w-80 md:w-96 h-full bg-[#0F1117] border-l border-[#1E2535] p-6 md:p-8 overflow-y-auto", onClick: (e) => e.stopPropagation(), children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsx("h3", { className: "font-bold text-[#F1F5F9]", style: { fontFamily: "Plus Jakarta Sans" }, children: selectedCard.label }), _jsx("button", { onClick: () => setSelectedCard(null), className: "text-[#64748B] hover:text-[#F1F5F9]", children: _jsx(X, { className: "w-4 h-4" }) })] }), _jsx(LzaprCardArtwork, { label: selectedCard.label, balanceSats: selectedCard.balanceSats, active: selectedCard.active, programmed: selectedCard.programmed, size: "md", className: "mb-5" }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex justify-between text-sm", children: [_jsx("span", { className: "text-[#64748B]", children: "Balance" }), _jsx("span", { className: "mono text-[#F7931A]", children: formatSats(selectedCard.balanceSats) })] }), _jsxs("div", { className: "flex justify-between text-sm", children: [_jsx("span", { className: "text-[#64748B]", children: "Daily limit" }), _jsx("span", { className: "mono text-[#F1F5F9]", children: formatSats(selectedCard.dailyLimitSats) })] }), _jsxs("div", { className: "flex justify-between text-sm", children: [_jsx("span", { className: "text-[#64748B]", children: "Issued" }), _jsx("span", { className: "text-[#F1F5F9]", children: formatDate(selectedCard.createdAt) })] }), _jsxs("div", { className: "flex justify-between text-sm", children: [_jsx("span", { className: "text-[#64748B]", children: "Status" }), _jsx(Badge, { variant: !selectedCard.active ? "danger" : !selectedCard.programmed ? "warning" : "success", children: !selectedCard.active ? "Revoked" : !selectedCard.programmed ? "Needs programming" : "Active" })] })] }), _jsxs("div", { className: "mt-8 space-y-3", children: [selectedCard.active && (_jsxs("button", { onClick: () => setFundCardModal({ card: selectedCard, amountSats: 10_000 }), className: "w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium border border-[#1E2535] text-[#F1F5F9] hover:bg-[#1E2535] transition-colors", children: [_jsx(Wallet, { className: "w-4 h-4" }), " Fund Card"] })), selectedCard.active && selectedCard.programmed && (_jsxs(_Fragment, { children: [_jsxs("button", { onClick: async () => {
                                                    try {
                                                        const data = await apiFetch(`/cards/${selectedCard.id}/export`);
                                                        setLzaprExport(data);
                                                    }
                                                    catch (e) {
                                                        alert(e instanceof Error ? e.message : "Export failed");
                                                    }
                                                }, className: "w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium border border-[#1E2535] text-[#F1F5F9] hover:bg-[#1E2535] transition-colors", children: [_jsx(Smartphone, { className: "w-4 h-4" }), " Add to LZAPr"] }), _jsxs("button", { onClick: () => {
                                                    setScanToPayCard(selectedCard);
                                                    setScanMode("camera");
                                                    setScanBolt11("");
                                                    setScanError(null);
                                                }, className: "w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium border border-[#1E2535] text-[#F1F5F9] hover:bg-[#1E2535] transition-colors", children: [_jsx(Scan, { className: "w-4 h-4" }), " Scan to Pay"] })] })), selectedCard.active && (_jsxs("button", { onClick: () => onRevokeCard(selectedCard), className: "w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium border border-[#EF4444]/20 text-[#EF4444] hover:bg-[#EF4444]/8 transition-colors", children: [_jsx(Trash2, { className: "w-4 h-4" }), " Revoke Card"] }))] })] }) })) }), _jsx(AnimatePresence, { children: lzaprExport && (_jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/70 backdrop-blur-sm", children: _jsxs(motion.div, { initial: { opacity: 0, scale: 0.95 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.95 }, className: "glass rounded-2xl p-6 md:p-8 w-full max-w-md glow-orange", children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsx("h2", { className: "text-lg font-bold text-white", style: { fontFamily: "Plus Jakarta Sans" }, children: "Add to LZAPr" }), _jsx("button", { onClick: () => setLzaprExport(null), className: "text-[#64748B] hover:text-[#F1F5F9]", children: _jsx(X, { className: "w-5 h-5" }) })] }), _jsx("div", { className: "bg-white rounded-xl p-4 mb-5 flex items-center justify-center", children: _jsx("img", { src: lzaprExport.qrDataUrl, alt: "LZAPr Virtual Bolt Card QR", className: "w-64 h-64" }) }), _jsx("p", { className: "text-xs text-[#64748B] mb-5", children: "Scan this QR with the Virtual Bolt Card app or Bolt Card NFC Programmer to add this card to LZAPr for tap-to-pay." }), _jsxs("div", { className: "flex gap-4", children: [_jsxs("a", { href: lzaprExport.qrDataUrl, download: `lzapr-${lzaprExport.cardId.slice(0, 8)}.png`, className: "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border border-[#1E2535] text-[#64748B] hover:text-[#F1F5F9] transition-colors", children: [_jsx(Download, { className: "w-3.5 h-3.5" }), " Save QR"] }), _jsx("button", { onClick: () => setLzaprExport(null), className: "flex-1 py-2 rounded-lg text-sm font-semibold", style: { background: "linear-gradient(135deg, #F7931A, #e8820f)", color: "#080A0F" }, children: "Done" })] })] }) })) }), _jsx(AnimatePresence, { children: fundCardModal && (_jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/70 backdrop-blur-sm", children: _jsxs(motion.div, { initial: { opacity: 0, scale: 0.95 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.95 }, className: "glass rounded-2xl p-6 md:p-8 w-full max-w-md glow-orange", children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsxs("h2", { className: "text-lg font-bold text-white", style: { fontFamily: "Plus Jakarta Sans" }, children: ["Fund Card \u2014 ", fundCardModal.card.label] }), _jsx("button", { onClick: () => setFundCardModal(null), className: "text-[#64748B] hover:text-[#F1F5F9]", children: _jsx(X, { className: "w-5 h-5" }) })] }), !fundCardModal.bolt11 ? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "mb-5", children: [_jsx("label", { className: "block text-xs text-[#64748B] font-medium mb-1.5 uppercase tracking-wide", children: "Amount (sats)" }), _jsx("input", { type: "number", value: fundCardModal.amountSats, onChange: (e) => setFundCardModal((prev) => prev ? { ...prev, amountSats: Math.max(1, parseInt(e.target.value, 10) || 0) } : null), className: "w-full bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 text-[#F7931A] mono text-sm focus:outline-none focus:border-[#F7931A] transition-colors" })] }), fundCardModal.error && (_jsx("p", { className: "text-xs text-[#EF4444] mb-5", children: fundCardModal.error })), _jsx("button", { onClick: async () => {
                                            const { card, amountSats } = fundCardModal;
                                            setFundCardModal((p) => (p ? { ...p, loading: true, error: undefined } : null));
                                            try {
                                                const res = await apiFetch(`/cards/${card.id}/invoice`, {
                                                    method: "POST",
                                                    body: JSON.stringify({ amountSats }),
                                                });
                                                setFundCardModal((p) => p ? { ...p, bolt11: res.bolt11, paymentHash: res.paymentHash, loading: false } : null);
                                            }
                                            catch (e) {
                                                setFundCardModal((p) => p
                                                    ? {
                                                        ...p,
                                                        loading: false,
                                                        error: e instanceof Error ? e.message : "Failed to create invoice",
                                                    }
                                                    : null);
                                            }
                                        }, disabled: fundCardModal.loading, className: "w-full py-3 rounded-lg font-semibold text-sm transition-all disabled:opacity-50", style: { background: "linear-gradient(135deg, #F7931A, #e8820f)", color: "#080A0F" }, children: fundCardModal.loading ? "Creating invoice..." : "Create Invoice" })] })) : (_jsxs(_Fragment, { children: [_jsx("p", { className: "text-xs text-[#64748B] mb-4", children: "Pay this invoice from any Lightning wallet (Zeus, Phoenix, etc.) to fund the card." }), _jsx("div", { className: "bg-[#161B27] border border-[#1E2535] rounded-lg p-4 mb-5", children: _jsx("p", { className: "text-xs text-[#64748B] mono break-all select-all", children: fundCardModal.bolt11 }) }), _jsx("button", { onClick: () => {
                                            navigator.clipboard.writeText(fundCardModal.bolt11 ?? "");
                                        }, className: "w-full py-3 rounded-lg text-sm font-medium border border-[#1E2535] text-[#F1F5F9] hover:bg-[#1E2535] transition-colors mb-3", children: "Copy Invoice" }), _jsx("button", { onClick: () => {
                                            setFundCardModal(null);
                                            void loadCards();
                                        }, className: "w-full py-2.5 rounded-lg text-sm font-semibold", style: { background: "linear-gradient(135deg, #F7931A, #e8820f)", color: "#080A0F" }, children: "Done \u2014 I've Paid" })] }))] }) })) }), _jsx(AnimatePresence, { children: scanToPayCard && (_jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/70 backdrop-blur-sm", children: _jsxs(motion.div, { initial: { opacity: 0, scale: 0.95 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.95 }, className: "glass rounded-2xl p-6 md:p-8 w-full max-w-md glow-orange", children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsx("h2", { className: "text-lg font-bold text-white", style: { fontFamily: "Plus Jakarta Sans" }, children: "Scan to Pay" }), _jsx("button", { onClick: () => {
                                            setScanToPayCard(null);
                                            setScanBolt11("");
                                            setScanError(null);
                                        }, className: "text-[#64748B] hover:text-[#F1F5F9]", children: _jsx(X, { className: "w-5 h-5" }) })] }), _jsxs("p", { className: "text-xs text-[#64748B] mb-4", children: ["Scan or paste BOLT11 or LNURL to pay from ", _jsx("span", { className: "text-[#F7931A]", children: scanToPayCard.label }), "."] }), _jsxs("div", { className: "flex gap-3 mb-4", children: [_jsxs("button", { onClick: () => setScanMode("camera"), className: `flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors ${scanMode === "camera"
                                            ? "bg-[#F7931A]/20 border border-[#F7931A]/50 text-[#F7931A]"
                                            : "bg-[#161B27] border border-[#1E2535] text-[#64748B] hover:text-[#F1F5F9]"}`, children: [_jsx(Camera, { className: "w-4 h-4" }), " Scan"] }), _jsxs("button", { onClick: () => setScanMode("paste"), className: `flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors ${scanMode === "paste"
                                            ? "bg-[#F7931A]/20 border border-[#F7931A]/50 text-[#F7931A]"
                                            : "bg-[#161B27] border border-[#1E2535] text-[#64748B] hover:text-[#F1F5F9]"}`, children: [_jsx(Type, { className: "w-4 h-4" }), " Paste"] })] }), scanMode === "camera" ? (_jsx("div", { id: "scan-to-pay-qr-reader", className: "rounded-xl overflow-hidden mb-4 [&_.qr-shaded-region]:border-[#F7931A]" })) : (_jsx("textarea", { value: scanBolt11, onChange: (e) => {
                                    setScanBolt11(e.target.value);
                                    setScanError(null);
                                }, placeholder: "lnbc1... or lnurl...", className: "w-full h-24 bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 text-[#F1F5F9] text-sm font-mono placeholder:text-[#475569] focus:outline-none focus:border-[#F7931A] transition-colors resize-none mb-4" })), scanError && (_jsx("p", { className: "text-xs text-[#EF4444] mt-2", children: scanError })), _jsx("button", { onClick: async () => {
                                    const raw = scanBolt11.trim();
                                    if (!raw) {
                                        setScanError("Enter a BOLT11 invoice or LNURL");
                                        return;
                                    }
                                    setScanPaying(true);
                                    setScanError(null);
                                    try {
                                        await apiFetch(`/cards/${scanToPayCard.id}/pay`, {
                                            method: "POST",
                                            body: JSON.stringify({ bolt11: raw }),
                                        });
                                        setScanToPayCard(null);
                                        setScanBolt11("");
                                        void loadCards();
                                    }
                                    catch (e) {
                                        setScanError(e instanceof Error ? e.message : "Payment failed");
                                    }
                                    finally {
                                        setScanPaying(false);
                                    }
                                }, disabled: scanPaying || !scanBolt11.trim(), className: "mt-4 w-full py-3 rounded-lg font-semibold text-sm transition-all disabled:opacity-50", style: { background: "linear-gradient(135deg, #F7931A, #e8820f)", color: "#080A0F" }, children: scanPaying ? "Paying..." : "Pay Invoice" })] }) })) })] }));
}
