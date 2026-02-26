# LZAPr Quick Start — Get a Node Running ASAP

**Option A: Hosted LNbits (Fastest — ~2 min)** — No node to run. Instant Lightning capability.

## Steps

### 1. Create wallet at legend.lnbits.com

1. Go to [legend.lnbits.com](https://legend.lnbits.com)
2. Create a wallet (or use the default one)
3. **Extensions** → **Bolt Cards** → Enable
4. Copy:
   - **Admin key** (Wallet → API info)
   - **Bolt Card extension key** (Extensions → Bolt Cards → API keys)

### 2. Get PostgreSQL

Choose one:

- **Neon** (free): [neon.tech](https://neon.tech) — create project, copy connection string
- **Supabase** (free): [supabase.com](https://supabase.com) — create project, copy Postgres URL
- **Docker:** `docker run -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16-alpine`

### 3. Configure lzap-api

```bash
cd lzap-api
cp .env.example .env
```

Edit `.env`:

```
DATABASE_URL=postgresql://...   # from Neon, Supabase, or localhost:5432
LNBITS_URL=https://legend.lnbits.com
LNBITS_ADMIN_KEY=<your admin key>
LNBITS_BOLT_CARD_EXT_KEY=<bolt card extension key>
LNBITS_WEBHOOK_SECRET=<optional random string for webhook auth>
```

### 4. Run migrations

```bash
npm run db:migrate
```

### 5. Expose API for webhook (local dev)

LNbits must reach your API. Options:

- **ngrok:** `ngrok http 3001` → use `https://xxx.ngrok.io/api/v1/transactions/webhook`
- **Cloudflare Tunnel** or similar
- Or deploy API first (Railway, Render) and use production URL

In LNbits → Bolt Cards → Webhook URL, set your public URL (e.g. `https://xxx.ngrok.io/api/v1/transactions/webhook`). The webhook must be reachable so LNbits can notify lzap-api when card taps complete. If `LNBITS_WEBHOOK_SECRET` is set, add the same value in LNbits webhook settings.

**Transaction history:** NFC card taps are recorded when LNbits sends the webhook with `card_id` or `wallet_id`. **Scan to Pay** (paying from the LZAPr web app) is always recorded. If history is empty, ensure the webhook URL is reachable and configured in Bolt Cards.

### 6. Start the stack

```bash
# Terminal 1 — API
cd lzap-api && npm run dev

# Terminal 2 — Web
cd lzap-web && npm run dev
```

Open [http://localhost:5174](http://localhost:5174). Enter your LND or NWC address to continue (kept in memory only; nothing stored). **NWC** (`nostr+walletconnect://...`) enables full wallet transaction history (incoming + outgoing) on the Transactions page.

**Fund a card:** Select a card → **Fund Card** → enter amount → Create Invoice → pay the BOLT11 from any Lightning wallet (Zeus, Phoenix, etc.). Set `BASE_URL` (e.g. ngrok URL) for automatic balance updates when the invoice is paid.

---

## Option B: Self-Hosted (Docker + LND)

For your own node, see the infrastructure docs in the parent repo.

---

## Note

The lzap-api creates a **new LNbits wallet per card**. Verify that legend.lnbits.com allows creating sub-wallets with your admin key. If not, use self-hosted LNbits (Option B).
