import { Wallet, Shield, Info } from "lucide-react";
import { useWallet } from "@/context/WalletContext";

export function Settings() {
  const { wallet } = useWallet();

  return (
      <div className="p-8 md:p-10 space-y-8 md:space-y-10 max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-white" style={{ fontFamily: "Plus Jakarta Sans" }}>
          Settings
        </h1>
        <p className="text-sm text-[#64748B] mt-1.5">Logic only — no storage, no database, no user data</p>
      </div>

      {/* Current wallet — in memory only */}
      <div className="glass rounded-xl p-6 md:p-7 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Wallet className="w-4 h-4 text-[#F7931A]" />
          <h2 className="text-sm font-semibold text-[#F1F5F9]" style={{ fontFamily: "Plus Jakarta Sans" }}>
            Wallet (in memory)
          </h2>
        </div>
        <p className="text-xs text-[#64748B]">
          Your LND or NWC address is kept in memory for this session only. Nothing is stored. Refresh to clear.
        </p>
        <div className="p-3 rounded-lg bg-[#161B27] border border-[#1E2535] mono text-sm text-[#64748B] break-all">
          {wallet ? (wallet.length > 40 ? `${wallet.slice(0, 20)}...${wallet.slice(-12)}` : wallet) : "—"}
        </div>
      </div>

      {/* Info */}
      <div className="glass rounded-xl p-6 md:p-7">
        <div className="flex items-center gap-2 mb-3">
          <Info className="w-4 h-4 text-[#8B5CF6]" />
          <h2 className="text-sm font-semibold text-[#F1F5F9]" style={{ fontFamily: "Plus Jakarta Sans" }}>
            How it works
          </h2>
        </div>
        <p className="text-xs text-[#64748B]">
          This client has only logic — no keys stored, no database for user info. Enter your wallet to spend sats anywhere. Your wallet, your keys, nothing saved.
        </p>
      </div>

      {/* Florida legal notice */}
      <div className="glass rounded-xl p-6 md:p-7">
        <div className="flex items-center gap-2 mb-3">
          <Shield className="w-4 h-4 text-[#10B981]" />
          <h2 className="text-sm font-semibold text-[#F1F5F9]" style={{ fontFamily: "Plus Jakarta Sans" }}>
            Regulatory Status — Florida CS/HB 273
          </h2>
        </div>
        <div className="space-y-2 text-xs text-[#64748B]">
          <div className="flex items-center justify-between py-1.5 border-b border-[#1E2535]">
            <span>Product type</span>
            <span className="text-[#10B981] font-medium">P2P Virtual Currency — Non-Custodial</span>
          </div>
          <div className="flex items-center justify-between py-1.5 border-b border-[#1E2535]">
            <span>Network</span>
            <span className="mono text-[#F7931A]">Bitcoin Lightning Network</span>
          </div>
          <div className="flex items-center justify-between py-1.5 border-b border-[#1E2535]">
            <span>User data stored</span>
            <span className="text-[#10B981]">None</span>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <span>Custodial control</span>
            <span className="text-[#10B981]">None — logic only</span>
          </div>
        </div>
      </div>
    </div>
  );
}
