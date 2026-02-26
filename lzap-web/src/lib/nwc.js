/**
 * NWC (Nostr Wallet Connect) — fetch wallet transaction history.
 * Only works when the user connects via nostr+walletconnect:// URL.
 */
import { NWCClient } from "@getalby/sdk";
export function isNwcWallet(wallet) {
    if (!wallet || typeof wallet !== "string")
        return false;
    const trimmed = wallet.trim();
    return (trimmed.startsWith("nostr+walletconnect://") ||
        trimmed.startsWith("nostr+wss://"));
}
export async function fetchWalletTransactions(nwcUrl, limit = 100) {
    const client = new NWCClient({ nostrWalletConnectUrl: nwcUrl.trim() });
    const result = await client.listTransactions({
        limit,
        // No from/until — get most recent
    });
    const txs = result.transactions ?? [];
    return txs.map((t) => {
        const amountSats = Math.floor((t.amount ?? 0) / 1000);
        const settledAt = t.settled_at ? t.settled_at * 1000 : t.created_at * 1000;
        const status = t.state === "settled"
            ? "confirmed"
            : t.state === "failed"
                ? "failed"
                : "pending";
        return {
            id: t.payment_hash || `wallet-${t.created_at}-${Math.random().toString(36).slice(2)}`,
            source: "wallet",
            type: t.type,
            amountSats: t.type === "outgoing" ? -amountSats : amountSats,
            description: t.description || null,
            paymentHash: t.payment_hash || null,
            status,
            timestamp: new Date(settledAt).toISOString(),
        };
    });
}
