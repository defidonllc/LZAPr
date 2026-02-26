import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { cards } from "../db/schema.js";

const fundingWebhookSchema = z.object({
  payment_hash: z.string(),
  amount: z.number(), // LNbits sends msats
  memo: z.string().optional(),
});

/**
 * POST /wallet/funding-webhook
 *
 * LNbits calls this when a funding invoice is paid.
 * Card ID is passed as query param: ?card_id=xxx
 * Configured automatically when creating fund-card invoices (requires BASE_URL).
 */
export async function walletRoutes(app: FastifyInstance): Promise<void> {
  app.post("/wallet/funding-webhook", async (request, reply) => {
    const cardId = (request.query as { card_id?: string }).card_id;
    if (!cardId) {
      return reply.status(400).send({ error: "Missing card_id" });
    }

    const body = fundingWebhookSchema.safeParse(request.body);
    if (!body.success) {
      return reply.status(400).send({ error: "Invalid payload" });
    }

    const amountSats = Math.abs(Math.floor(body.data.amount / 1000));

    const [card] = await db
      .select({ id: cards.id, balanceSats: cards.balanceSats })
      .from(cards)
      .where(eq(cards.id, cardId))
      .limit(1);

    if (!card) {
      return reply.status(200).send({ received: true, indexed: false });
    }

    const newBalance = (card.balanceSats ?? 0) + amountSats;
    await db
      .update(cards)
      .set({ balanceSats: newBalance, updatedAt: new Date() })
      .where(eq(cards.id, cardId));

    return reply.send({ received: true, indexed: true });
  });
}
