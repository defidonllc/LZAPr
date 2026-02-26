import {
  pgTable,
  text,
  integer,
  bigint,
  boolean,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const txStatusEnum = pgEnum("tx_status", [
  "pending",
  "confirmed",
  "failed",
]);

export const liquidityTypeEnum = pgEnum("liquidity_type", [
  "rewardsly",
  "manual",
  "rebalance",
]);

export const adminRoleEnum = pgEnum("admin_role", ["super_admin", "operator"]);

// ─── Cards ────────────────────────────────────────────────────────────────────
// No PII stored. Cards identified by encrypted UID only.

export const cards = pgTable("cards", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  encryptedUid: text("encrypted_uid"),
  k1Hash: text("k1_hash").notNull(),
  lnbitsWalletId: text("lnbits_wallet_id").notNull(),
  lnbitsInvoiceKey: text("lnbits_invoice_key").notNull(),
  lnbitsAdminKey: text("lnbits_admin_key"),
  lnbitsCardId: text("lnbits_card_id"),
  balanceSats: bigint("balance_sats", { mode: "number" }).notNull().default(0),
  dailyLimitSats: bigint("daily_limit_sats", { mode: "number" })
    .notNull()
    .default(100000),
  tapCounterLast: integer("tap_counter_last").notNull().default(0),
  active: boolean("active").notNull().default(true),
  programmed: boolean("programmed").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Transactions ─────────────────────────────────────────────────────────────

export const transactions = pgTable("transactions", {
  id: text("id").primaryKey(),
  cardId: text("card_id")
    .notNull()
    .references(() => cards.id),
  amountSats: bigint("amount_sats", { mode: "number" }).notNull(),
  merchantHint: text("merchant_hint"),
  bolt11: text("bolt11"),
  paymentHash: text("payment_hash"),
  status: txStatusEnum("status").notNull().default("pending"),
  failureReason: text("failure_reason"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

// ─── Liquidity Events ─────────────────────────────────────────────────────────

export const liquidityEvents = pgTable("liquidity_events", {
  id: text("id").primaryKey(),
  type: liquidityTypeEnum("type").notNull(),
  amountSats: bigint("amount_sats", { mode: "number" }).notNull(),
  channelId: text("channel_id"),
  txHash: text("tx_hash"),
  notes: text("notes"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

// ─── Admin Users ──────────────────────────────────────────────────────────────

export const adminUsers = pgTable("admin_users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: adminRoleEnum("role").notNull().default("operator"),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── Relations ────────────────────────────────────────────────────────────────

export const cardsRelations = relations(cards, ({ many }) => ({
  transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  card: one(cards, {
    fields: [transactions.cardId],
    references: [cards.id],
  }),
}));
