import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import sensible from "@fastify/sensible";

import { cardRoutes } from "./routes/cards.js";
import { transactionRoutes } from "./routes/transactions.js";
import { liquidityRoutes } from "./routes/liquidity.js";
import { walletRoutes } from "./routes/wallet.js";

const app = Fastify({
  logger: {
    level: process.env["NODE_ENV"] === "production" ? "warn" : "info",
    transport:
      process.env["NODE_ENV"] !== "production"
        ? { target: "pino-pretty", options: { colorize: true } }
        : undefined,
  },
});

// ── Plugins ───────────────────────────────────────────────────────────────────

await app.register(cors, {
  origin: process.env["CORS_ORIGIN"] ?? "http://localhost:5174",
  credentials: true,
});

await app.register(rateLimit, {
  global: true,
  max: 200,
  timeWindow: "1 minute",
  errorResponseBuilder: () => ({
    error: "Too many requests",
    statusCode: 429,
  }),
});

await app.register(sensible);

// ── Health ────────────────────────────────────────────────────────────────────

app.get("/health", async () => ({
  status: "ok",
  service: "lzapr-api",
  timestamp: new Date().toISOString(),
  network: "lightning",
  fiat: false,
}));

// ── Routes ────────────────────────────────────────────────────────────────────

await app.register(cardRoutes, { prefix: "/api/v1" });
await app.register(transactionRoutes, { prefix: "/api/v1" });
await app.register(liquidityRoutes, { prefix: "/api/v1" });
await app.register(walletRoutes, { prefix: "/api/v1" });

// ── Start ─────────────────────────────────────────────────────────────────────

const port = parseInt(process.env["PORT"] ?? "3001", 10);
const host = process.env["NODE_ENV"] === "production" ? "0.0.0.0" : "127.0.0.1";

try {
  await app.listen({ port, host });
  console.log(`\n⚡ LZAPr API running on http://${host}:${port}`);
  console.log(`   Network: Lightning Network (Bitcoin only)`);
  console.log(`   Health:  http://${host}:${port}/health\n`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
