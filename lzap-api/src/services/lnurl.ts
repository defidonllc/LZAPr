/**
 * LNURL-pay resolution: decode LNURL or Lightning Address and fetch BOLT11 invoice.
 */

import { requestInvoice, requestPayServiceParams, utils } from "lnurl-pay";

function isBolt11(input: string): boolean {
  const trimmed = input.trim();
  return trimmed.startsWith("lnbc") || trimmed.startsWith("lnbcrt") || trimmed.startsWith("lntb");
}

function looksLikeLnurl(input: string): boolean {
  const trimmed = input.trim().toLowerCase();
  return (
    trimmed.startsWith("lnurl") ||
    trimmed.startsWith("lnurlp") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    /^[a-z0-9_.+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(trimmed)
  );
}

/**
 * Resolve input to BOLT11 invoice.
 * - If BOLT11, return as-is.
 * - If LNURL-pay or Lightning Address, fetch invoice using amountSats (default: min).
 */
export async function resolveToBolt11(
  input: string,
  amountSats?: number
): Promise<string> {
  const trimmed = input.trim();

  if (isBolt11(trimmed)) {
    return trimmed;
  }

  if (!looksLikeLnurl(trimmed)) {
    throw new Error("Invalid input: expected BOLT11 invoice or LNURL");
  }

  const params = await requestPayServiceParams({
    lnUrlOrAddress: trimmed,
  });

  const tokens = amountSats !== undefined ? utils.toSats(amountSats) : params.min;

  if (tokens < params.min || tokens > params.max) {
    throw new Error(`Amount must be between ${params.min} and ${params.max} sats`);
  }

  const { invoice } = await requestInvoice({
    lnUrlOrAddress: trimmed,
    tokens,
  });

  if (!invoice) {
    throw new Error("No invoice in LNURL response");
  }

  return invoice;
}
