import { useEffect, useState, useCallback } from "react";
import { Activity, Filter, RefreshCw, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { apiFetch, formatSats, formatDate, truncateId, getStreamUrl } from "@/lib/utils";
import { useWallet } from "@/context/WalletContext";
import {
  isNwcWallet,
  fetchWalletTransactions,
  type WalletTransaction,
} from "@/lib/nwc";

interface CardTransaction {
  id: string;
  cardId: string;
  amountSats: number;
  merchantHint: string | null;
  paymentHash: string | null;
  status: "pending" | "confirmed" | "failed";
  timestamp: string;
}

type UnifiedTransaction =
  | (CardTransaction & { source: "card" })
  | (WalletTransaction & { source: "wallet" });

const statusVariant: Record<string, "success" | "warning" | "danger"> = {
  confirmed: "success",
  pending: "warning",
  failed: "danger",
};

function toUnified(cardTx: CardTransaction): UnifiedTransaction {
  return {
    ...cardTx,
    source: "card",
  };
}

export function Transactions() {
  const { wallet } = useWallet();
  const [cardTxs, setCardTxs] = useState<CardTransaction[]>([]);
  const [walletTxs, setWalletTxs] = useState<WalletTransaction[]>([]);
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "confirmed" | "failed">("all");
  const [loading, setLoading] = useState(true);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());

  const loadCardTxs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<CardTransaction[]>(
        `/transactions?limit=100${filter !== "all" ? `&status=${filter}` : ""}`
      );
      setCardTxs(data);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  const loadWalletTxs = useCallback(async () => {
    if (!wallet || !isNwcWallet(wallet)) return;
    setWalletLoading(true);
    setWalletError(null);
    try {
      const data = await fetchWalletTransactions(wallet, 100);
      setWalletTxs(data);
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : "Failed to load wallet history");
      setWalletTxs([]);
    } finally {
      setWalletLoading(false);
    }
  }, [wallet]);

  useEffect(() => {
    void loadCardTxs();
  }, [loadCardTxs]);

  useEffect(() => {
    if (wallet && isNwcWallet(wallet)) {
      void loadWalletTxs();
    } else {
      setWalletTxs([]);
      setWalletError(null);
    }
  }, [wallet, loadWalletTxs]);

  // SSE for live card tap updates
  useEffect(() => {
    const es = new EventSource(getStreamUrl("/api/v1/transactions/stream"));
    es.onmessage = (e) => {
      const data = JSON.parse(e.data as string) as {
        type: string;
        data?: CardTransaction;
      };
      if (data.type === "transaction" && data.data) {
        const tx = data.data;
        if (filter === "all" || filter === tx.status) {
          setCardTxs((prev) => [tx, ...prev.slice(0, 99)]);
          setNewIds((prev) => new Set([...prev, tx.id]));
          setTimeout(
            () =>
              setNewIds((prev) => {
                const n = new Set(prev);
                n.delete(tx.id);
                return n;
              }),
            1500
          );
        }
      }
    };
    return () => es.close();
  }, [filter]);

  const merged: UnifiedTransaction[] = [
    ...cardTxs.map(toUnified),
    ...walletTxs,
  ].sort(
    (a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const filtered =
    filter === "all"
      ? merged
      : merged.filter((tx) => tx.status === filter);

  const hasWallet = !!wallet && isNwcWallet(wallet);

  return (
    <div className="p-8 md:p-10 space-y-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1
            className="text-2xl md:text-3xl font-bold text-white"
            style={{ fontFamily: "Plus Jakarta Sans" }}
          >
            Transactions
          </h1>
          <p className="text-sm text-[#64748B] mt-1.5">
            {hasWallet
              ? "Card taps + wallet history"
              : "Card tap history — connect NWC for full wallet history"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasWallet && (
            <button
              onClick={() => void loadWalletTxs()}
              disabled={walletLoading}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border border-[#1E2535] text-[#64748B] hover:text-[#F1F5F9] hover:bg-[#1E2535] transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${walletLoading ? "animate-spin" : ""}`}
              />{" "}
              Refresh wallet
            </button>
          )}
          <Badge variant="cyan" pulse>
            Live
          </Badge>
        </div>
      </div>

      {walletError && (
        <div className="p-4 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/20 text-sm text-[#EF4444]">
          Wallet history: {walletError}
        </div>
      )}

      {/* Filter */}
      <div className="flex items-center gap-3">
        <Filter className="w-4 h-4 text-[#334155]" />
        {(["all", "confirmed", "failed"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${
              filter === f
                ? "bg-[#F7931A]/10 text-[#F7931A] border border-[#F7931A]/20"
                : "text-[#64748B] hover:text-[#F1F5F9] border border-transparent"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-[#1E2535] text-xs text-[#334155] uppercase tracking-widest font-medium">
          <div className="col-span-2">Source</div>
          <div className="col-span-2">Amount</div>
          <div className="col-span-4">Description</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-2 text-right">Time</div>
        </div>

        {(loading && !hasWallet) || (hasWallet && walletLoading && walletTxs.length === 0) ? (
          <div className="py-16 text-center text-[#334155] text-sm">
            Loading...
          </div>
        ) : (
          <div className="divide-y divide-[#1E2535]">
            {filtered.map((tx) => (
              <div
                key={`${tx.source}-${tx.id}`}
                className={`grid grid-cols-12 gap-4 px-6 py-4 items-center border-l-2 transition-all duration-300 ${
                  newIds.has(tx.id)
                    ? "border-l-[#22D3EE] bg-[#22D3EE]/4 tx-new"
                    : "border-l-transparent hover:bg-[#161B27]"
                }`}
              >
                <div className="col-span-2 flex items-center gap-1.5">
                  {tx.source === "card" ? (
                    <>
                      <Activity className="w-3.5 h-3.5 text-[#22D3EE]" />
                      <span className="text-xs text-[#64748B]">
                        Card {truncateId(tx.cardId, 6)}
                      </span>
                    </>
                  ) : (
                    <>
                      <Wallet className="w-3.5 h-3.5 text-[#8B5CF6]" />
                      <span className="text-xs text-[#8B5CF6]">Wallet</span>
                    </>
                  )}
                </div>
                <div
                  className={`col-span-2 mono text-sm font-semibold ${
                    tx.source === "card" || (tx.source === "wallet" && tx.amountSats < 0)
                      ? "text-[#F7931A]"
                      : "text-[#10B981]"
                  }`}
                >
                  {tx.source === "card"
                    ? `-${Math.abs(tx.amountSats).toLocaleString()} sats`
                    : tx.amountSats >= 0
                      ? `+${tx.amountSats.toLocaleString()} sats`
                      : `-${Math.abs(tx.amountSats).toLocaleString()} sats`}
                </div>
                <div className="col-span-4 text-sm text-[#F1F5F9] truncate">
                  {tx.source === "card"
                    ? tx.merchantHint ?? (
                        <span className="text-[#334155]">P2P Lightning tap</span>
                      )
                    : tx.description ?? (
                        <span className="text-[#334155]">
                          {tx.type === "incoming" ? "Incoming payment" : "Outgoing payment"}
                        </span>
                      )}
                </div>
                <div className="col-span-2">
                  <Badge variant={statusVariant[tx.status] ?? "muted"}>
                    {tx.status}
                  </Badge>
                </div>
                <div className="col-span-2 text-right text-xs text-[#334155]">
                  {formatDate(tx.timestamp)}
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="py-16 text-center text-[#334155] text-sm">
                No transactions yet.
                {hasWallet
                  ? " Your wallet history loads when you connect via NWC."
                  : " Connect your NWC wallet to see full history."}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
