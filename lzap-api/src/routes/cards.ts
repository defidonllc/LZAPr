import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { eq, desc } from "drizzle-orm";
import QRCode from "qrcode";
import { db } from "../db/client.js";
import { cards, transactions } from "../db/schema.js";
import {
  generateCardKeys,
  deriveK1Hash,
  buildProgrammingPayload,
  generateId,
} from "../services/boltcard.js";
import bolt11lib from "bolt11";
import {
  createWallet,
  createBoltCard,
  enableBoltCard,
  deleteBoltCard,
  buildLnurlwEndpoint,
  getWalletBalance,
  getBoltCard,
  listBoltCards,
  payInvoice,
  createInvoice,
} from "../services/lnbits.js";
import { resolveToBolt11 } from "../services/lnurl.js";

const createCardSchema = z.object({
  label: z.string().min(1).max(64),
  dailyLimitSats: z.number().int().positive().max(10_000_000).default(100_000),
  txLimitSats: z.number().int().positive().max(1_000_000).default(50_000),
});

const updateCardSchema = z.object({
  label: z.string().min(1).max(64).optional(),
  dailyLimitSats: z.number().int().positive().max(10_000_000).optional(),
  txLimitSats: z.number().int().positive().max(1_000_000).optional(),
  active: z.boolean().optional(),
});

export async function cardRoutes(app: FastifyInstance): Promise<void> {
  // GET /cards — list all cards
  app.get("/cards", async (_request, reply) => {
    const allCards = await db
      .select({
        id: cards.id,
        label: cards.label,
        balanceSats: cards.balanceSats,
        dailyLimitSats: cards.dailyLimitSats,
        active: cards.active,
        programmed: cards.programmed,
        createdAt: cards.createdAt,
      })
      .from(cards)
      .orderBy(desc(cards.createdAt));

    return reply.send(allCards);
  });

  // GET /cards/:id — single card detail
  app.get<{ Params: { id: string } }>(
    "/cards/:id",
    async (request, reply) => {
      const [card] = await db
        .select()
        .from(cards)
        .where(eq(cards.id, request.params.id))
        .limit(1);

      if (!card) {
        return reply.status(404).send({ error: "Card not found" });
      }

      // Get fresh balance from LNbits
      let liveBalanceSats = card.balanceSats;
      try {
        liveBalanceSats = await getWalletBalance(card.lnbitsInvoiceKey);
      } catch {
        // Fall back to cached DB balance
      }

      return reply.send({ ...card, balanceSats: liveBalanceSats });
    }
  );

  // POST /cards/:id/invoice — create invoice to fund card (user pays from any wallet)
  app.post<{ Params: { id: string } }>(
    "/cards/:id/invoice",
    async (request, reply) => {
      const invoiceSchema = z.object({
        amountSats: z.number().int().positive().max(10_000_000),
      });
      const body = invoiceSchema.safeParse(request.body);
      if (!body.success) {
        return reply.status(400).send({ error: body.error.flatten() });
      }

      const [card] = await db
        .select()
        .from(cards)
        .where(eq(cards.id, request.params.id))
        .limit(1);

      if (!card) {
        return reply.status(404).send({ error: "Card not found" });
      }
      if (!card.active) {
        return reply.status(400).send({ error: "Card is revoked" });
      }

      const baseUrl = process.env["BASE_URL"]?.replace(/\/$/, "");
      const webhookUrl = baseUrl
        ? `${baseUrl}/api/v1/wallet/funding-webhook?card_id=${card.id}`
        : undefined;

      try {
        const result = await createInvoice(
          body.data.amountSats,
          `Fund LZAPr Card — ${card.label}`,
          card.lnbitsInvoiceKey,
          webhookUrl
        );
        return reply.send({
          bolt11: result.payment_request,
          paymentHash: result.payment_hash,
          amountSats: body.data.amountSats,
          message: "Pay this invoice from any Lightning wallet to fund the card.",
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to create invoice";
        return reply.status(400).send({ error: message });
      }
    }
  );

  // POST /cards — issue a new card
  app.post("/cards", async (request, reply) => {
    const body = createCardSchema.safeParse(request.body);
    if (!body.success) {
      return reply.status(400).send({ error: body.error.flatten() });
    }

    const { label, dailyLimitSats, txLimitSats } = body.data;
    const cardId = generateId();

    // 1. Generate AES-128 Bolt Card keys
    const keys = generateCardKeys();
    const k1Hash = deriveK1Hash(keys.k1);

    // 2. Create a dedicated LNbits wallet for this card
    const wallet = await createWallet(`lzap-card-${label}-${cardId.slice(0, 8)}`);

    // 3. Register the card with the Bolt Card extension
    const boltCard = await createBoltCard({
      cardName: label,
      walletId: wallet.id,
      externalId: cardId,
      k0: keys.k0,
      k1: keys.k1,
      k2: keys.k2,
      dailyLimitSats,
      txLimitSats,
    });

    // 4. Persist to DB (lnbitsAdminKey for Scan to Pay; lnbitsCardId for LZAPr export)
    await db.insert(cards).values({
      id: cardId,
      label,
      k1Hash,
      lnbitsWalletId: wallet.id,
      lnbitsInvoiceKey: wallet.inkey,
      lnbitsAdminKey: wallet.adminkey,
      lnbitsCardId: boltCard.id,
      dailyLimitSats,
      active: true,
      programmed: false,
    });

    // 5. Build programming QR payload (plaintext keys included — HTTPS only)
    const lnurlwEndpoint = buildLnurlwEndpoint(boltCard.id);
    const programmingPayload = buildProgrammingPayload(
      lnurlwEndpoint,
      keys,
      cardId
    );
    const qrDataUrl = await QRCode.toDataURL(
      JSON.stringify(programmingPayload),
      { errorCorrectionLevel: "H", width: 400 }
    );

    return reply.status(201).send({
      cardId,
      label,
      dailyLimitSats,
      qrDataUrl,
      lnurlwEndpoint,
      message:
        "Card created. Scan the QR code with the Bolt Card NFC Programmer app, then tap a blank NTAG 424 DNA card.",
    });
  });

  // PATCH /cards/:id — update limits or active state
  app.patch<{ Params: { id: string } }>(
    "/cards/:id",
    async (request, reply) => {
      const body = updateCardSchema.safeParse(request.body);
      if (!body.success) {
        return reply.status(400).send({ error: body.error.flatten() });
      }

      const [card] = await db
        .select()
        .from(cards)
        .where(eq(cards.id, request.params.id))
        .limit(1);

      if (!card) {
        return reply.status(404).send({ error: "Card not found" });
      }

      const updates: Partial<typeof card> = { updatedAt: new Date() };
      if (body.data.label !== undefined) updates.label = body.data.label;
      if (body.data.dailyLimitSats !== undefined)
        updates.dailyLimitSats = body.data.dailyLimitSats;
      if (body.data.active !== undefined) {
        updates.active = body.data.active;
        await enableBoltCard(
          card.lnbitsCardId ?? card.lnbitsWalletId,
          body.data.active
        );
      }

      await db
        .update(cards)
        .set(updates)
        .where(eq(cards.id, request.params.id));

      return reply.send({ message: "Card updated" });
    }
  );

  // DELETE /cards/:id — revoke card
  app.delete<{ Params: { id: string } }>(
    "/cards/:id",
    async (request, reply) => {
      const [card] = await db
        .select()
        .from(cards)
        .where(eq(cards.id, request.params.id))
        .limit(1);

      if (!card) {
        return reply.status(404).send({ error: "Card not found" });
      }

      await deleteBoltCard(card.lnbitsCardId ?? card.lnbitsWalletId);
      await db
        .update(cards)
        .set({ active: false, updatedAt: new Date() })
        .where(eq(cards.id, request.params.id));

      return reply.send({ message: "Card revoked" });
    }
  );

  // GET /cards/:id/export — LZAPr export: Bolt Card payload for Virtual Bolt Card app
  app.get<{ Params: { id: string } }>(
    "/cards/:id/export",
    async (request, reply) => {
      const [card] = await db
        .select()
        .from(cards)
        .where(eq(cards.id, request.params.id))
        .limit(1);

      if (!card) {
        return reply.status(404).send({ error: "Card not found" });
      }
      if (!card.active) {
        return reply.status(400).send({ error: "Card is revoked" });
      }

      let boltCard;
      if (card.lnbitsCardId) {
        boltCard = await getBoltCard(card.lnbitsCardId);
      } else {
        const all = await listBoltCards();
        const found = all.find((c) => c.external_id === card.id);
        if (!found) {
          return reply.status(404).send({ error: "Bolt Card not found in LNbits" });
        }
        boltCard = found;
      }

      const lnurlwEndpoint = buildLnurlwEndpoint(boltCard.id);
      const keys = {
        k0: boltCard.k0,
        k1: boltCard.k1,
        k2: boltCard.k2,
      };
      const programmingPayload = buildProgrammingPayload(
        lnurlwEndpoint,
        keys,
        card.id
      );
      const qrDataUrl = await QRCode.toDataURL(
        JSON.stringify(programmingPayload),
        { errorCorrectionLevel: "H", width: 400 }
      );

      return reply.send({
        cardId: card.id,
        label: card.label,
        programmingPayload,
        qrDataUrl,
        lnurlwEndpoint,
        message:
          "Scan with Virtual Bolt Card or Bolt Card NFC Programmer app to add to LZAPr.",
      });
    }
  );

  // POST /cards/:id/pay — LZAPr Scan to Pay: pay invoice from card wallet
  // Accepts BOLT11 or LNURL-pay (resolved to BOLT11). Optional amountSats for LNURL.
  app.post<{ Params: { id: string } }>(
    "/cards/:id/pay",
    async (request, reply) => {
      const paySchema = z.object({
        bolt11: z.string().min(1),
        amountSats: z.number().int().positive().optional(),
      });
      const body = paySchema.safeParse(request.body);
      if (!body.success) {
        return reply.status(400).send({ error: body.error.flatten() });
      }

      const [card] = await db
        .select()
        .from(cards)
        .where(eq(cards.id, request.params.id))
        .limit(1);

      if (!card) {
        return reply.status(404).send({ error: "Card not found" });
      }
      if (!card.active) {
        return reply.status(400).send({ error: "Card is revoked" });
      }
      if (!card.lnbitsAdminKey) {
        return reply.status(400).send({
          error: "Scan to Pay not available for this card (created before LZAPr).",
        });
      }

      let bolt11: string;
      try {
        bolt11 = await resolveToBolt11(body.data.bolt11, body.data.amountSats);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Invalid invoice or LNURL";
        return reply.status(400).send({ error: message });
      }

      try {
        const result = await payInvoice(bolt11, card.lnbitsAdminKey);
        // Record transaction for history (Scan to Pay flow)
        let amountSats = 0;
        try {
          const decoded = bolt11lib.decode(bolt11);
          amountSats = decoded.satoshis ?? Math.floor(Number(decoded.millisatoshis ?? 0) / 1000);
        } catch {
          /* ignore decode errors */
        }
        if (amountSats > 0) {
          const txId = generateId();
          await db.insert(transactions).values({
            id: txId,
            cardId: card.id,
            amountSats,
            merchantHint: null,
            bolt11,
            paymentHash: result.payment_hash,
            status: "confirmed",
            timestamp: new Date(),
          });
          const newBalance = Math.max(0, (card.balanceSats ?? 0) - amountSats);
          await db
            .update(cards)
            .set({ balanceSats: newBalance, updatedAt: new Date() })
            .where(eq(cards.id, card.id));
          app.server.emit("lzap:transaction", {
            cardId: card.id,
            amountSats,
            paymentHash: result.payment_hash,
            timestamp: new Date().toISOString(),
          });
        }
        return reply.send({
          success: true,
          payment_hash: result.payment_hash,
          checking_id: result.checking_id,
          fee: result.fee,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Payment failed";
        return reply.status(400).send({ error: message });
      }
    }
  );

  // GET /cards/:id/program-payload — re-generate programming QR
  app.get<{ Params: { id: string } }>(
    "/cards/:id/program-payload",
    async (request, reply) => {
      const [card] = await db
        .select()
        .from(cards)
        .where(eq(cards.id, request.params.id))
        .limit(1);

      if (!card) {
        return reply.status(404).send({ error: "Card not found" });
      }

      if (card.programmed) {
        return reply
          .status(409)
          .send({ error: "Card already programmed. Revoke to re-issue." });
      }

      return reply.send({
        message:
          "Use the Bolt Card NFC Programmer app to scan and program this card.",
        cardId: card.id,
        note: "Keys are retrieved via the original POST /cards response only.",
      });
    }
  );

  // GET /cards/:id/transactions — card transaction history
  app.get<{ Params: { id: string } }>(
    "/cards/:id/transactions",
    async (request, reply) => {
      const txs = await db
        .select()
        .from(transactions)
        .where(eq(transactions.cardId, request.params.id))
        .orderBy(desc(transactions.timestamp))
        .limit(100);

      return reply.send(txs);
    }
  );
}
