/**
 * LNbits REST API Client
 *
 * Wraps the LNbits API for:
 * - Wallet management (create per-card wallet)
 * - Balance queries
 * - Payment (paying Lightning invoices from card wallets)
 * - Bolt Card extension (register/update/delete NFC card entries)
 */

const BASE_URL = () => {
  const url = process.env["LNBITS_URL"];
  if (!url) throw new Error("LNBITS_URL is not set");
  return url.replace(/\/$/, "");
};

const ADMIN_KEY = () => {
  const key = process.env["LNBITS_ADMIN_KEY"];
  if (!key) throw new Error("LNBITS_ADMIN_KEY is not set");
  return key;
};

const BOLT_KEY = () => {
  const key = process.env["LNBITS_BOLT_CARD_EXT_KEY"];
  if (!key) throw new Error("LNBITS_BOLT_CARD_EXT_KEY is not set");
  return key;
};

async function request<T>(
  path: string,
  options: RequestInit & { adminKey?: string; invoiceKey?: string } = {}
): Promise<T> {
  const { adminKey, invoiceKey, ...fetchOptions } = options;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(adminKey ? { "X-Api-Key": adminKey } : {}),
    ...(invoiceKey ? { "X-Api-Key": invoiceKey } : {}),
    ...(options.headers as Record<string, string>),
  };

  const res = await fetch(`${BASE_URL()}${path}`, {
    ...fetchOptions,
    headers,
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`LNbits API error ${res.status}: ${body}`);
  }

  return res.json() as Promise<T>;
}

// ─── Wallet ───────────────────────────────────────────────────────────────────

export interface LNbitsWallet {
  id: string;
  name: string;
  adminkey: string;
  inkey: string;
  balance: number; // millisatoshis
}

export async function createWallet(name: string): Promise<LNbitsWallet> {
  return request<LNbitsWallet>("/api/v1/wallet", {
    method: "POST",
    body: JSON.stringify({ name }),
    adminKey: ADMIN_KEY(),
  });
}

export async function getWalletBalance(invoiceKey: string): Promise<number> {
  const wallet = await request<{ balance: number }>("/api/v1/wallet", {
    invoiceKey,
  });
  return Math.floor(wallet.balance / 1000); // convert msats to sats
}

// ─── Payments ─────────────────────────────────────────────────────────────────

export interface InvoiceResult {
  payment_hash: string;
  payment_request: string;
  checking_id: string;
}

export async function createInvoice(
  amountSats: number,
  memo: string,
  invoiceKey: string,
  webhookUrl?: string
): Promise<InvoiceResult> {
  const body: Record<string, unknown> = {
    out: false,
    amount: amountSats,
    memo,
    expiry: 3600,
  };
  if (webhookUrl) body.webhook = webhookUrl;
  return request<InvoiceResult>("/api/v1/payments", {
    method: "POST",
    body: JSON.stringify(body),
    invoiceKey,
  });
}

export interface PaymentResult {
  payment_hash: string;
  checking_id: string;
  fee: number;
}

export async function payInvoice(
  bolt11: string,
  walletAdminKey: string
): Promise<PaymentResult> {
  return request<PaymentResult>("/api/v1/payments", {
    method: "POST",
    body: JSON.stringify({ out: true, bolt11 }),
    adminKey: walletAdminKey,
  });
}

export async function checkPayment(
  paymentHash: string,
  invoiceKey: string
): Promise<{ paid: boolean }> {
  return request<{ paid: boolean }>(
    `/api/v1/payments/${paymentHash}`,
    { invoiceKey }
  );
}

// ─── Bolt Card Extension ──────────────────────────────────────────────────────

export interface BoltCardRecord {
  id: string;
  card_name: string;
  uid: string;
  external_id: string;
  k0: string;
  k1: string;
  k2: string;
  k3: string;
  k4: string;
  otp: string;
  lnurlw_base: string;
  daily_limit: number; // sats
  tx_limit: number; // sats per tap
  enable: boolean;
}

export async function createBoltCard(params: {
  cardName: string;
  walletId: string;
  externalId: string;
  k0: string;
  k1: string;
  k2: string;
  dailyLimitSats: number;
  txLimitSats: number;
}): Promise<BoltCardRecord> {
  return request<BoltCardRecord>("/boltcards/api/v1/cards", {
    method: "POST",
    body: JSON.stringify({
      card_name: params.cardName,
      wallet: params.walletId,
      external_id: params.externalId,
      k0: params.k0,
      k1: params.k1,
      k2: params.k2,
      k3: params.k1,
      k4: params.k2,
      daily_limit: params.dailyLimitSats,
      tx_limit: params.txLimitSats,
      enable: true,
    }),
    adminKey: BOLT_KEY(),
  });
}

export async function getBoltCard(cardId: string): Promise<BoltCardRecord> {
  return request<BoltCardRecord>(`/boltcards/api/v1/cards/${cardId}`, {
    adminKey: BOLT_KEY(),
  });
}

export async function updateBoltCardLimits(
  cardId: string,
  dailyLimitSats: number,
  txLimitSats: number
): Promise<BoltCardRecord> {
  return request<BoltCardRecord>(`/boltcards/api/v1/cards/${cardId}`, {
    method: "PUT",
    body: JSON.stringify({
      daily_limit: dailyLimitSats,
      tx_limit: txLimitSats,
    }),
    adminKey: BOLT_KEY(),
  });
}

export async function enableBoltCard(
  cardId: string,
  enable: boolean
): Promise<BoltCardRecord> {
  return request<BoltCardRecord>(`/boltcards/api/v1/cards/${cardId}`, {
    method: "PUT",
    body: JSON.stringify({ enable }),
    adminKey: BOLT_KEY(),
  });
}

export async function deleteBoltCard(cardId: string): Promise<void> {
  await request(`/boltcards/api/v1/cards/${cardId}`, {
    method: "DELETE",
    adminKey: BOLT_KEY(),
  });
}

export async function listBoltCards(): Promise<BoltCardRecord[]> {
  return request<BoltCardRecord[]>("/boltcards/api/v1/cards", {
    adminKey: BOLT_KEY(),
  });
}

/**
 * Build the lnurlw scan endpoint URL for a card.
 * This URL is written to the NTAG 424 DNA chip.
 */
export function buildLnurlwEndpoint(lnbitsCardId: string): string {
  return `${BASE_URL()}/boltcards/api/v1/scan/${lnbitsCardId}`;
}
