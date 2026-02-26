import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Zap, Wallet, AlertCircle } from "lucide-react";
import { useWallet } from "@/context/WalletContext";
const schema = z.object({
    walletAddress: z
        .string()
        .min(1, "LND or NWC address is required")
        .refine((val) => val.includes("@") ||
        val.startsWith("nostr+walletconnect://") ||
        val.startsWith("lightning:") ||
        val.includes("lnd://") ||
        /^[a-f0-9]{64}$/i.test(val) ||
        val.includes(":"), "Enter a Lightning address (you@domain.com), NWC connection string, or LND connection"),
});
export function Login({ onLogin }) {
    const { setWallet } = useWallet();
    const [error, setError] = useState(null);
    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
        resolver: zodResolver(schema),
    });
    const onSubmit = (data) => {
        setError(null);
        // In-memory only — no storage, no persistence, no keys saved
        setWallet(data.walletAddress);
        onLogin?.();
    };
    return (_jsxs("div", { className: "min-h-screen bg-[#080A0F] flex items-center justify-center relative overflow-hidden", children: [_jsx("div", { className: "absolute inset-0 bg-grid" }), _jsx("div", { className: "absolute inset-0 pointer-events-none", style: {
                    background: "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(247,147,26,0.08) 0%, transparent 70%)",
                } }), _jsx(motion.div, { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, ease: "easeOut" }, className: "relative z-10 w-full max-w-md px-6 md:px-8", children: _jsxs("div", { className: "glass rounded-2xl p-8 md:p-10 glow-orange", children: [_jsxs("div", { className: "flex flex-col items-center mb-10", children: [_jsx(motion.div, { animate: { boxShadow: ["0 0 20px rgba(247,147,26,0.3)", "0 0 40px rgba(247,147,26,0.15)", "0 0 20px rgba(247,147,26,0.3)"] }, transition: { duration: 3, repeat: Infinity }, className: "w-16 h-16 rounded-2xl flex items-center justify-center mb-4", style: { background: "rgba(247,147,26,0.12)", border: "1px solid rgba(247,147,26,0.3)" }, children: _jsx(Zap, { className: "w-8 h-8 text-[#F7931A]", fill: "#F7931A" }) }), _jsx("h1", { className: "text-2xl font-bold text-white tracking-tight", style: { fontFamily: "Plus Jakarta Sans" }, children: "LZAPr" }), _jsx("p", { className: "text-[#64748B] text-sm mt-1 text-center", children: "Spend sats anywhere \u2014 logic only, no storage" })] }), _jsxs("form", { onSubmit: handleSubmit(onSubmit), className: "space-y-5", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-xs text-[#64748B] font-medium mb-1.5 uppercase tracking-wide", children: "LND or NWC address" }), _jsxs("div", { className: "relative", children: [_jsx(Wallet, { className: "absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#334155]" }), _jsx("input", { ...register("walletAddress"), type: "text", autoComplete: "off", className: "w-full bg-[#161B27] border border-[#1E2535] rounded-lg pl-10 pr-4 py-2.5 text-[#F1F5F9] text-sm placeholder-[#334155] focus:outline-none focus:border-[#F7931A] transition-colors", placeholder: "you@getalby.com or nostr+walletconnect://..." })] }), errors.walletAddress && (_jsx("p", { className: "text-[#EF4444] text-xs mt-1", children: errors.walletAddress.message })), _jsx("p", { className: "text-[10px] text-[#64748B] mt-1.5", children: "Kept in memory only. Nothing stored. Refresh to clear." })] }), error && (_jsxs("div", { className: "flex items-center gap-2 p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/20", children: [_jsx(AlertCircle, { className: "w-4 h-4 text-[#EF4444] shrink-0" }), _jsx("p", { className: "text-[#EF4444] text-sm", children: error })] })), _jsx("button", { type: "submit", disabled: isSubmitting, className: "w-full py-3 rounded-lg font-semibold text-sm transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed", style: {
                                        background: "linear-gradient(135deg, #F7931A 0%, #e8820f 100%)",
                                        color: "#080A0F",
                                        fontFamily: "Plus Jakarta Sans",
                                    }, children: isSubmitting ? "Connecting..." : "Continue" })] }), _jsx("div", { className: "mt-6 pt-5 border-t border-[#1E2535] text-center", children: _jsx("p", { className: "text-[10px] text-[#334155] tracking-wide", children: "\u26A1 NO STORAGE \u00B7 NO DATABASE \u00B7 NO USER DATA \u00B7 LOGIC ONLY" }) })] }) })] }));
}
