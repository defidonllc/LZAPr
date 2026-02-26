/**
 * NWC (Nostr Wallet Connect) — fetch wallet transaction history.
 * Only works when the user connects via nostr+walletconnect:// URL.
 */

import { NWCClient } from "@getalby/sdk";

export function isNwcWallet(wallet: string | null): boolean {
  if (!wallet || typeof wallet !== "string") return false;
  const trimmed = wallet.trim();
  return (
    trimmed.startsWith("nostr+walletconnect://") ||
    trimmed.startsWith("nostr+wss://")
  );
}

export interface WalletTransaction {
  id: string;
  source: "wallet";
  type: "incoming" | "outgoing";
  amountSats: number;
  description: string | null;
  paymentHash: string | null;
  status: "confirmed" | "pending" | "failed";
  timestamp: string;
}

export async function fetchWalletTransactions(
  nwcUrl: string,
  limit = 100
): Promise<WalletTransaction[]> {
  const client = new NWCClient({ nostrWalletConnectUrl: nwcUrl.trim() });

  const result = await client.listTransactions({
    limit,
    // No from/until — get most recent
  });

  const txs = result.transactions ?? [];
  return txs.map((t) => {
    const amountSats = Math.floor((t.amount ?? 0) / 1000);
    const settledAt = t.settled_at ? t.settled_at * 1000 : t.created_at * 1000;
    const status: "confirmed" | "pending" | "failed" =
      t.state === "settled"
        ? "confirmed"
        : t.state === "failed"
          ? "failed"
          : "pending";

    return {
      id: t.payment_hash || `wallet-${t.created_at}-${Math.random().toString(36).slice(2)}`,
      source: "wallet" as const,
      type: t.type,
      amountSats: t.type === "outgoing" ? -amountSats : amountSats,
      description: t.description || null,
      paymentHash: t.payment_hash || null,
      status,
      timestamp: new Date(settledAt).toISOString(),
    };
  });
}
