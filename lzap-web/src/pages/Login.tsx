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
    .refine(
      (val) =>
        val.includes("@") ||
        val.startsWith("nostr+walletconnect://") ||
        val.startsWith("lightning:") ||
        val.includes("lnd://") ||
        /^[a-f0-9]{64}$/i.test(val) ||
        val.includes(":"),
      "Enter a Lightning address (you@domain.com), NWC connection string, or LND connection"
    ),
});

type FormData = z.infer<typeof schema>;

interface LoginProps {
  onLogin?: () => void;
}

export function Login({ onLogin }: LoginProps) {
  const { setWallet } = useWallet();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = (data: FormData) => {
    setError(null);
    // In-memory only — no storage, no persistence, no keys saved
    setWallet(data.walletAddress);
    onLogin?.();
  };

  return (
    <div className="min-h-screen bg-[#080A0F] flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-grid" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(247,147,26,0.08) 0%, transparent 70%)",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md px-6 md:px-8"
      >
        <div className="glass rounded-2xl p-8 md:p-10 glow-orange">
          <div className="flex flex-col items-center mb-10">
            <motion.div
              animate={{ boxShadow: ["0 0 20px rgba(247,147,26,0.3)", "0 0 40px rgba(247,147,26,0.15)", "0 0 20px rgba(247,147,26,0.3)"] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: "rgba(247,147,26,0.12)", border: "1px solid rgba(247,147,26,0.3)" }}
            >
              <Zap className="w-8 h-8 text-[#F7931A]" fill="#F7931A" />
            </motion.div>
            <h1
              className="text-2xl font-bold text-white tracking-tight"
              style={{ fontFamily: "Plus Jakarta Sans" }}
            >
              LZAPr
            </h1>
            <p className="text-[#64748B] text-sm mt-1 text-center">
              Spend sats anywhere — logic only, no storage
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-xs text-[#64748B] font-medium mb-1.5 uppercase tracking-wide">
                LND or NWC address
              </label>
              <div className="relative">
                <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#334155]" />
                <input
                  {...register("walletAddress")}
                  type="text"
                  autoComplete="off"
                  className="w-full bg-[#161B27] border border-[#1E2535] rounded-lg pl-10 pr-4 py-2.5 text-[#F1F5F9] text-sm placeholder-[#334155] focus:outline-none focus:border-[#F7931A] transition-colors"
                  placeholder="you@getalby.com or nostr+walletconnect://..."
                />
              </div>
              {errors.walletAddress && (
                <p className="text-[#EF4444] text-xs mt-1">{errors.walletAddress.message}</p>
              )}
              <p className="text-[10px] text-[#64748B] mt-1.5">
                Kept in memory only. Nothing stored. Refresh to clear.
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/20">
                <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
                <p className="text-[#EF4444] text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-lg font-semibold text-sm transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: "linear-gradient(135deg, #F7931A 0%, #e8820f 100%)",
                color: "#080A0F",
                fontFamily: "Plus Jakarta Sans",
              }}
            >
              {isSubmitting ? "Connecting..." : "Continue"}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#1E2535] text-center">
            <p className="text-[10px] text-[#334155] tracking-wide">
              ⚡ NO STORAGE · NO DATABASE · NO USER DATA · LOGIC ONLY
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
