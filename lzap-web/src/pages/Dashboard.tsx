import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { CreditCard, Zap, Activity, TrendingUp, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { StatTile } from "@/components/ui/StatTile";
import { Badge } from "@/components/ui/Badge";
import { formatSats, formatDate, apiFetch, getStreamUrl } from "@/lib/utils";

interface TxStats {
  last24hSats: number;
  last24hTaps: number;
}

interface Card {
  id: string;
  label: string;
  balanceSats: number;
  active: boolean;
  programmed: boolean;
}

interface Transaction {
  id: string;
  cardId: string;
  amountSats: number;
  merchantHint: string | null;
  status: "pending" | "confirmed" | "failed";
  timestamp: string;
}

export function Dashboard() {
  const [stats, setStats] = useState<TxStats | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [recentTxs, setRecentTxs] = useState<Transaction[]>([]);
  const [newTxIds, setNewTxIds] = useState<Set<string>>(new Set());
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    void apiFetch<TxStats>("/transactions/stats").then(setStats).catch(() => null);
    void apiFetch<Card[]>("/cards").then(setCards).catch(() => null);
    void apiFetch<Transaction[]>("/transactions?limit=20").then(setRecentTxs).catch(() => null);
  }, []);

  // Live transaction SSE feed (no auth — stream is public)
  useEffect(() => {
    const es = new EventSource(getStreamUrl("/api/v1/transactions/stream"));
    eventSourceRef.current = es;

    es.onmessage = (e) => {
      const data = JSON.parse(e.data as string) as { type: string; data?: Transaction };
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

  return (
    <div className="p-8 md:p-10 space-y-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1
            className="text-2xl md:text-3xl font-bold text-white"
            style={{ fontFamily: "Plus Jakarta Sans" }}
          >
            Dashboard
          </h1>
          <p className="text-sm text-[#64748B] mt-1.5">
            Lightning Network · Satoshis only · No fiat
          </p>
        </div>
        <Badge variant="success" pulse>Live</Badge>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-5">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}>
          <StatTile
            label="Active Cards"
            value={String(activeCards)}
            subtext={`${cards.length} total issued`}
            icon={<CreditCard className="w-4 h-4" />}
            accent="orange"
          />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <StatTile
            label="Total Balance"
            value={formatSats(totalBalance)}
            subtext="across all card wallets"
            icon={<Zap className="w-4 h-4" />}
            accent="purple"
          />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <StatTile
            label="24h Tap Volume"
            value={stats ? formatSats(stats.last24hSats) : "—"}
            subtext={stats ? `${stats.last24hTaps} taps` : "Loading..."}
            icon={<TrendingUp className="w-4 h-4" />}
            accent="cyan"
          />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <StatTile
            label="Network"
            value="Lightning"
            subtext="Bitcoin · P2P · No KYC"
            icon={<Activity className="w-4 h-4" />}
            accent="green"
          />
        </motion.div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-8">
        {/* Live transaction feed */}
        <div className="xl:col-span-3 glass rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-5 border-b border-[#1E2535]">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#22D3EE]" />
              <span className="text-sm font-semibold text-[#F1F5F9]" style={{ fontFamily: "Plus Jakarta Sans" }}>
                Live Tap Feed
              </span>
            </div>
            <Badge variant="cyan" pulse>streaming</Badge>
          </div>

          <div className="divide-y divide-[#1E2535]">
            {recentTxs.length === 0 && (
              <div className="px-6 py-14 text-center text-[#334155] text-sm">
                No transactions yet. Card taps will appear here instantly.
              </div>
            )}
            {recentTxs.map((tx) => (
              <div
                key={tx.id}
                className={`flex items-center justify-between px-6 py-4 border-l-2 transition-all duration-300 ${
                  newTxIds.has(tx.id)
                    ? "border-l-[#22D3EE] bg-[#22D3EE]/5"
                    : "border-l-transparent"
                }`}
              >
                <div>
                  <div className="text-xs text-[#64748B] mono truncate max-w-[160px]">
                    {tx.cardId.slice(0, 12)}...
                  </div>
                  <div className="text-xs text-[#334155] mt-0.5">
                    {tx.merchantHint ?? "P2P Lightning tap"}
                  </div>
                </div>
                <div className="text-right">
                  <div className="mono text-sm font-semibold text-[#F7931A]">
                    -{tx.amountSats.toLocaleString()} sats
                  </div>
                  <div className="text-xs text-[#334155]">{formatDate(tx.timestamp)}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="px-6 py-4 border-t border-[#1E2535]">
            <Link href="/transactions">
              <a className="flex items-center gap-1 text-xs text-[#64748B] hover:text-[#F7931A] transition-colors">
                View all transactions <ArrowRight className="w-3 h-3" />
              </a>
            </Link>
          </div>
        </div>

        {/* Recent cards */}
        <div className="xl:col-span-2 glass rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-5 border-b border-[#1E2535]">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#F7931A]" />
              <span className="text-sm font-semibold text-[#F1F5F9]" style={{ fontFamily: "Plus Jakarta Sans" }}>
                Cards
              </span>
            </div>
          </div>

          <div className="divide-y divide-[#1E2535]">
            {cards.slice(0, 6).map((card) => (
              <div key={card.id} className="flex items-center justify-between px-6 py-4">
                <div>
                  <div className="text-sm text-[#F1F5F9] font-medium truncate max-w-[120px]">
                    {card.label}
                  </div>
                  <div className="mono text-xs text-[#64748B] mt-0.5">
                    {card.balanceSats.toLocaleString()} sats
                  </div>
                </div>
                <Badge
                  variant={!card.active ? "danger" : !card.programmed ? "warning" : "success"}
                >
                  {!card.active ? "Revoked" : !card.programmed ? "Setup" : "Active"}
                </Badge>
              </div>
            ))}
            {cards.length === 0 && (
              <div className="px-6 py-14 text-center text-[#334155] text-sm">
                No cards issued yet.
              </div>
            )}
          </div>

          <div className="px-6 py-4 border-t border-[#1E2535]">
            <Link href="/cards">
              <a className="flex items-center gap-1 text-xs text-[#64748B] hover:text-[#F7931A] transition-colors">
                Manage cards <ArrowRight className="w-3 h-3" />
              </a>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
