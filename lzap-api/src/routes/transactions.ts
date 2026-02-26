import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { eq, desc, and, gte } from "drizzle-orm";
import { db } from "../db/client.js";
import { cards, transactions } from "../db/schema.js";
import { generateId } from "../services/boltcard.js";

const webhookSchema = z.object({
  payment_hash: z.string(),
  checking_id: z.string(),
  amount: z.number(), // millisatoshis — LNbits webhook format
  fee: z.number().default(0),
  memo: z.string().optional(),
  wallet_id: z.string().optional(),
  extra: z
    .object({
      bolt11: z.string().optional(),
      card_id: z.string().optional(),
      tag: z.string().optional(),
      hit: z.string().optional(),
    })
    .passthrough()
    .optional(),
});

export async function transactionRoutes(app: FastifyInstance): Promise<void> {
  // GET /transactions — all transactions (paginated)
  app.get("/transactions", async (request, reply) => {
    const query = z
      .object({
        limit: z.coerce.number().int().positive().max(200).default(50),
        offset: z.coerce.number().int().min(0).default(0),
        cardId: z.string().optional(),
        status: z.enum(["pending", "confirmed", "failed"]).optional(),
      })
      .parse(request.query);

    const conditions = [];
    if (query.cardId) conditions.push(eq(transactions.cardId, query.cardId));
    if (query.status) conditions.push(eq(transactions.status, query.status));

    const rows = await db
      .select()
      .from(transactions)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(transactions.timestamp))
      .limit(query.limit)
      .offset(query.offset);

    return reply.send(rows);
  });

  // GET /transactions/stats — 24h volume and summary
  app.get(
    "/transactions/stats",
    async (_request, reply) => {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const recent = await db
        .select()
        .from(transactions)
        .where(
          and(
            eq(transactions.status, "confirmed"),
            gte(transactions.timestamp, since)
          )
        );

      const totalSats = recent.reduce((sum, tx) => sum + tx.amountSats, 0);
      const tapCount = recent.length;

      return reply.send({
        last24hSats: totalSats,
        last24hTaps: tapCount,
        since: since.toISOString(),
      });
    }
  );

  /**
   * POST /transactions/webhook
   *
   * LNbits calls this endpoint when a card tap payment is completed.
   * Configure this URL in LNbits → Extensions → Bolt Card → Webhook URL.
   *
   * This endpoint does NOT require JWT auth — it's called by LNbits.
   * Security is provided by the webhook secret header.
   */
  app.post("/transactions/webhook", async (request, reply) => {
    const webhookSecret = request.headers["x-webhook-secret"];
    if (
      process.env["LNBITS_WEBHOOK_SECRET"] &&
      webhookSecret !== process.env["LNBITS_WEBHOOK_SECRET"]
    ) {
      return reply.status(401).send({ error: "Invalid webhook secret" });
    }

    const body = webhookSchema.safeParse(request.body);
    if (!body.success) {
      return reply.status(400).send({ error: "Invalid webhook payload" });
    }

    const { payment_hash, amount, memo, extra, wallet_id } = body.data;
    const amountSats = Math.abs(Math.floor(amount / 1000));
    const cardIdFromExtra = extra?.card_id;

    let cardId: string | null = null;

    // 1. Try extra.card_id as our cards.id (external_id we pass to LNbits)
    if (cardIdFromExtra) {
      const [byId] = await db
        .select({ id: cards.id })
        .from(cards)
        .where(eq(cards.id, cardIdFromExtra))
        .limit(1);
      if (byId) cardId = byId.id;
    }

    // 2. Try extra.card_id as lnbitsCardId (LNbits internal card id)
    if (!cardId && cardIdFromExtra) {
      const [byLnbits] = await db
        .select({ id: cards.id })
        .from(cards)
        .where(eq(cards.lnbitsCardId, cardIdFromExtra))
        .limit(1);
      if (byLnbits) cardId = byLnbits.id;
    }

    // 3. Try wallet_id as lnbitsWalletId (each card has its own wallet)
    if (!cardId && wallet_id) {
      const [byWallet] = await db
        .select({ id: cards.id })
        .from(cards)
        .where(eq(cards.lnbitsWalletId, wallet_id))
        .limit(1);
      if (byWallet) cardId = byWallet.id;
    }

    if (!cardId) {
      return reply.status(200).send({ received: true, indexed: false });
    }

    await db.insert(transactions).values({
      id: generateId(),
      cardId,
      amountSats,
      merchantHint: memo ?? null,
      bolt11: extra?.bolt11 ?? null,
      paymentHash: payment_hash,
      status: "confirmed",
      timestamp: new Date(),
    });

    const [card] = await db
      .select({ balanceSats: cards.balanceSats })
      .from(cards)
      .where(eq(cards.id, cardId))
      .limit(1);
    const newBalance = Math.max(0, (card?.balanceSats ?? 0) - amountSats);
    await db
      .update(cards)
      .set({
        balanceSats: newBalance,
        updatedAt: new Date(),
      })
      .where(eq(cards.id, cardId));

    // Emit SSE event to connected admin dashboard clients
    app.server.emit("lzap:transaction", {
      cardId,
      amountSats,
      paymentHash: payment_hash,
      timestamp: new Date().toISOString(),
    });

    return reply.send({ received: true, indexed: true });
  });

  // GET /transactions/stream — Server-Sent Events for live transaction feed
  app.get(
    "/transactions/stream",
    async (request, reply) => {
      reply.raw.setHeader("Content-Type", "text/event-stream");
      reply.raw.setHeader("Cache-Control", "no-cache");
      reply.raw.setHeader("Connection", "keep-alive");
      reply.raw.setHeader("X-Accel-Buffering", "no");

      const send = (data: unknown) => {
        reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
      };

      send({ type: "connected", timestamp: new Date().toISOString() });

      const listener = (tx: unknown) => send({ type: "transaction", data: tx });
      app.server.on("lzap:transaction", listener);

      const keepAlive = setInterval(() => {
        reply.raw.write(": ping\n\n");
      }, 30_000);

      request.raw.on("close", () => {
        clearInterval(keepAlive);
        app.server.removeListener("lzap:transaction", listener);
      });
    }
  );
}
