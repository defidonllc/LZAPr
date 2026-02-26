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

interface NodeInfo {
  nodeId: string;
  alias: string;
  localBalanceSats: number;
  remoteBalanceSats: number;
  channelCount: number;
  totalBalanceSats: number;
}

interface LiquidityEvent {
  id: string;
  type: "rewardsly" | "manual" | "rebalance";
  amountSats: number;
  notes: string | null;
  timestamp: string;
}

const rewardsSchema = z.object({
  destinationNodePubkey: z.string().length(66, "Must be a 66-char hex public key"),
  amountSats: z.coerce.number().int().positive().max(10_000_000),
  memo: z.string().max(128).optional(),
});
type RewardsForm = z.infer<typeof rewardsSchema>;

const eventTypeVariant: Record<string, "orange" | "purple" | "cyan"> = {
  rewardsly: "orange",
  manual:    "cyan",
  rebalance: "purple",
};

export function Liquidity() {
  const [node, setNode] = useState<NodeInfo | null>(null);
  const [events, setEvents] = useState<LiquidityEvent[]>([]);
  const [rewardsResult, setRewardsResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<RewardsForm>({
    resolver: zodResolver(rewardsSchema),
    defaultValues: { amountSats: 100_000, memo: "LZAPr Rewardsly payout" },
  });

  useEffect(() => {
    Promise.all([
      apiFetch<NodeInfo>("/liquidity/node").catch(() => null),
      apiFetch<LiquidityEvent[]>("/liquidity/events").catch(() => []),
    ]).then(([n, e]) => {
      setNode(n);
      setEvents(e as LiquidityEvent[]);
      setLoading(false);
    });
  }, []);

  const onRewardsPayout = async (data: RewardsForm) => {
    setRewardsResult(null);
    try {
      const res = await apiFetch<{ success: boolean; amountSats: number; message: string }>(
        "/liquidity/rewards-payout",
        { method: "POST", body: JSON.stringify(data) }
      );
      setRewardsResult(res.success
        ? `✓ Sent ${res.amountSats.toLocaleString()} sats via Rewardsly ⚡`
        : res.message
      );
      if (res.success) {
        reset();
        const e = await apiFetch<LiquidityEvent[]>("/liquidity/events");
        setEvents(e);
      }
    } catch (err) {
      setRewardsResult(err instanceof Error ? err.message : "Failed");
    }
  };

  const localPct = node && node.totalBalanceSats > 0
    ? Math.round((node.localBalanceSats / node.totalBalanceSats) * 100)
    : 0;

  const gaugeData = [
    { name: "Local",  value: localPct,       fill: "#F7931A" },
    { name: "Remote", value: 100 - localPct, fill: "#8B5CF6" },
  ];

  return (
    <div className="p-8 md:p-10 space-y-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white" style={{ fontFamily: "Plus Jakarta Sans" }}>
            Liquidity
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Channel health · Rewardsly funding · Grid Switch rebalancing
          </p>
        </div>
        <Badge variant="purple" pulse>Lightning Grid</Badge>
      </div>

      {/* Node stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-5 md:gap-6">
        <StatTile label="Local Balance"  value={node ? formatSats(node.localBalanceSats)  : "—"} accent="orange" icon={<Zap className="w-4 h-4" />} />
        <StatTile label="Remote Balance" value={node ? formatSats(node.remoteBalanceSats) : "—"} accent="purple" icon={<RefreshCw className="w-4 h-4" />} />
        <StatTile label="Channels"       value={node ? String(node.channelCount)          : "—"} accent="cyan"   />
        <StatTile label="Total Capacity" value={node ? formatSats(node.totalBalanceSats)  : "—"} accent="green"  />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 md:gap-8">
        {/* Channel balance gauge */}
        <div className="glass rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#F1F5F9] mb-5" style={{ fontFamily: "Plus Jakarta Sans" }}>
            Channel Balance Distribution
          </h2>
          <div className="flex items-center gap-6">
            <div className="w-40 h-40">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  innerRadius="60%"
                  outerRadius="100%"
                  data={gaugeData}
                  startAngle={90}
                  endAngle={-270}
                >
                  <RadialBar dataKey="value" cornerRadius={4} />
                  <Tooltip
                    contentStyle={{ background: "#161B27", border: "1px solid #1E2535", borderRadius: 8 }}
                    labelStyle={{ color: "#64748B", fontSize: 11 }}
                    itemStyle={{ color: "#F1F5F9", fontSize: 12 }}
                    formatter={(v: number) => [`${v}%`]}
                  />
                </RadialBarChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#F7931A]" />
                <span className="text-sm text-[#64748B]">Local (outbound)</span>
                <span className="mono text-sm text-[#F7931A] font-semibold ml-auto">{localPct}%</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#8B5CF6]" />
                <span className="text-sm text-[#64748B]">Remote (inbound)</span>
                <span className="mono text-sm text-[#8B5CF6] font-semibold ml-auto">{100 - localPct}%</span>
              </div>
              <div className="pt-2 border-t border-[#1E2535] text-xs text-[#334155]">
                Lightning Network only<br />No fiat rails
              </div>
            </div>
          </div>
        </div>

        {/* Rewardsly funding form */}
        <div className="glass rounded-xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: "rgba(247,147,26,0.12)" }}>
              <Send className="w-3.5 h-3.5 text-[#F7931A]" />
            </div>
            <h2 className="text-sm font-semibold text-[#F1F5F9]" style={{ fontFamily: "Plus Jakarta Sans" }}>
              Rewardsly Bitcoin Cashback
            </h2>
          </div>
          <p className="text-xs text-[#64748B] mb-5">
            Phase 3: Retail & Funding — Fund cards anonymously via Lightspark Rewardsly.
            Platform KYC only. No cardholder identity required. Pure Lightning Network.
          </p>

          <form onSubmit={handleSubmit(onRewardsPayout)} className="space-y-4">
            <div>
              <label className="block text-xs text-[#64748B] mb-1.5 uppercase tracking-wide font-medium">
                Destination Node Pubkey
              </label>
              <input
                {...register("destinationNodePubkey")}
                className="w-full bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 mono text-xs text-[#F1F5F9] focus:outline-none focus:border-[#F7931A] transition-colors"
                placeholder="02abc...66chars"
              />
              {errors.destinationNodePubkey && (
                <p className="text-[#EF4444] text-xs mt-1">{errors.destinationNodePubkey.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs text-[#64748B] mb-1.5 uppercase tracking-wide font-medium">
                Amount (sats)
              </label>
              <input
                {...register("amountSats")}
                type="number"
                className="w-full bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 mono text-sm text-[#F7931A] focus:outline-none focus:border-[#F7931A] transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs text-[#64748B] mb-1.5 uppercase tracking-wide font-medium">
                Memo (optional)
              </label>
              <input
                {...register("memo")}
                className="w-full bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#F7931A] transition-colors"
              />
            </div>

            {rewardsResult && (
              <div className={`flex items-start gap-2 p-3 rounded-lg text-xs ${
                rewardsResult.startsWith("✓")
                  ? "bg-[#10B981]/8 border border-[#10B981]/15 text-[#10B981]"
                  : "bg-[#EF4444]/8 border border-[#EF4444]/15 text-[#EF4444]"
              }`}>
                <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                {rewardsResult}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-lg text-sm font-semibold transition-all disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #F7931A, #e8820f)", color: "#080A0F" }}
            >
              {isSubmitting ? "Sending via Rewardsly..." : "Send Rewardsly Payout ⚡"}
            </button>
          </form>
        </div>
      </div>

      {/* Liquidity event history */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#1E2535]">
          <h2 className="text-sm font-semibold text-[#F1F5F9]" style={{ fontFamily: "Plus Jakarta Sans" }}>
            Funding & Rebalance History
          </h2>
        </div>
        <div className="divide-y divide-[#1E2535]">
          {events.length === 0 && !loading && (
            <div className="py-12 text-center text-[#334155] text-sm">No events yet.</div>
          )}
          {events.map((ev) => (
            <motion.div
              key={ev.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center justify-between px-6 py-4"
            >
              <div className="flex items-center gap-3">
                <Badge variant={eventTypeVariant[ev.type] ?? "muted"}>
                  {ev.type}
                </Badge>
                <span className="text-sm text-[#64748B]">{ev.notes ?? "—"}</span>
              </div>
              <div className="text-right">
                <div className="mono text-sm font-semibold text-[#F7931A]">
                  +{ev.amountSats.toLocaleString()} sats
                </div>
                <div className="text-xs text-[#334155]">{formatDate(ev.timestamp)}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
