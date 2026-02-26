import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { desc } from "drizzle-orm";
import { db } from "../db/client.js";
import { liquidityEvents } from "../db/schema.js";
import {
  getNodeInfo,
  listChannels,
  rebalanceChannel,
  sendRewardslyPayout,
} from "../services/lightspark.js";
import { generateId } from "../services/boltcard.js";

const rewardsPayoutSchema = z.object({
  destinationNodePubkey: z.string().min(66).max(66),
  amountSats: z.number().int().positive().max(10_000_000),
  memo: z.string().max(128).default("LZAPr Rewardsly payout"),
});

const rebalanceSchema = z.object({
  fromChannelId: z.string(),
  toChannelId: z.string(),
  amountSats: z.number().int().positive().max(10_000_000),
});

export async function liquidityRoutes(app: FastifyInstance): Promise<void> {
  // GET /liquidity/node — Lightning node info and overall balance
  app.get(
    "/liquidity/node",
    async (_request, reply) => {
      const nodeInfo = await getNodeInfo();
      return reply.send(nodeInfo);
    }
  );

  // GET /liquidity/channels — all Lightning channels with balances
  app.get(
    "/liquidity/channels",
    async (_request, reply) => {
      const channels = await listChannels();
      return reply.send(channels);
    }
  );

  // GET /liquidity/events — history of funding and rebalance events
  app.get(
    "/liquidity/events",
    async (_request, reply) => {
      const events = await db
        .select()
        .from(liquidityEvents)
        .orderBy(desc(liquidityEvents.timestamp))
        .limit(100);
      return reply.send(events);
    }
  );

  /**
   * POST /liquidity/rebalance
   *
   * Trigger a Lightning channel rebalance via Lightspark Grid Switch.
   * Pure Lightning Network operation — moves sats between channels
   * to optimize outbound liquidity for card taps.
   * Requires super_admin role.
   */
  app.post(
    "/liquidity/rebalance",
    async (request, reply) => {
      const body = rebalanceSchema.safeParse(request.body);
      if (!body.success) {
        return reply.status(400).send({ error: body.error.flatten() });
      }

      const result = await rebalanceChannel(
        body.data.fromChannelId,
        body.data.toChannelId,
        body.data.amountSats
      );

      if (result.success) {
        await db.insert(liquidityEvents).values({
          id: generateId(),
          type: "rebalance",
          amountSats: result.amountSats,
          channelId: body.data.toChannelId,
          txHash: result.paymentHash,
          notes: `Rebalanced ${result.amountSats} sats via Grid Switch. Fee: ${result.feeSats} sats`,
        });
      }

      return reply.send(result);
    }
  );

  /**
   * POST /liquidity/rewards-payout
   *
   * Fund the LZAPr node via Lightspark Rewardsly.
   *
   * This is the Phase 3 "Retail & Funding" mechanism.
   * The platform operator (KYC'd at entity level) pushes Bitcoin
   * rewards/cashback to the node wallet. Individual cardholders
   * receive sats with NO KYC requirement — pure Lightning,
   * no fiat, no bank intermediary.
   *
   * Requires super_admin role.
   */
  app.post(
    "/liquidity/rewards-payout",
    async (request, reply) => {
      const body = rewardsPayoutSchema.safeParse(request.body);
      if (!body.success) {
        return reply.status(400).send({ error: body.error.flatten() });
      }

      const result = await sendRewardslyPayout(
        body.data.destinationNodePubkey,
        body.data.amountSats,
        body.data.memo
      );

      if (result.success) {
        await db.insert(liquidityEvents).values({
          id: generateId(),
          type: "rewardsly",
          amountSats: result.amountSats,
          txHash: result.paymentHash,
          notes: body.data.memo,
        });
      }

      return reply.send(result);
    }
  );
}
