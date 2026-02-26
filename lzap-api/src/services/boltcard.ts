/**
 * Bolt Card Cryptographic Service
 *
 * Implements NTAG 424 DNA / Bolt Card key derivation and SUN
 * (Secure Unique NFC Message) verification using Node.js built-in crypto.
 *
 * Keys:
 *  k0 — Card application key (protects NFC write access)
 *  k1 — SUN authentication key (CMAC verification on every tap)
 *  k2 — SUN encryption key (encrypts UID + counter on every tap)
 *
 * Tap payload format:
 *  lnurlw://...?p=AES128_CBC(k2, UID||counter)&c=CMAC(k1, UID||counter)
 */

import {
  randomBytes,
  createHmac,
  createCipheriv,
  createDecipheriv,
  timingSafeEqual,
} from "crypto";
import { randomUUID } from "crypto";

export interface BoltCardKeys {
  k0: string; // hex — card application key
  k1: string; // hex — SUN auth key
  k2: string; // hex — SUN encryption key
}

export interface TapPayload {
  p: string; // encrypted UID + counter (hex)
  c: string; // CMAC truncated to 8 bytes (hex)
}

export interface VerifiedTap {
  uid: string;
  counter: number;
  valid: boolean;
}

// ─── Key Generation ───────────────────────────────────────────────────────────

export function generateCardKeys(): BoltCardKeys {
  return {
    k0: randomBytes(16).toString("hex"),
    k1: randomBytes(16).toString("hex"),
    k2: randomBytes(16).toString("hex"),
  };
}

export function deriveK1Hash(k1: string): string {
  return createHmac("sha256", "lzap-k1-hash-v1")
    .update(Buffer.from(k1, "hex"))
    .digest("hex");
}

export function encryptUid(uid: string): string {
  const keyHex = process.env["UID_ENCRYPTION_KEY"];
  if (!keyHex || keyHex.length !== 32) {
    throw new Error("UID_ENCRYPTION_KEY must be a 32-hex-char string (16 bytes)");
  }
  const key = Buffer.from(keyHex, "hex");
  const iv = randomBytes(16);
  const cipher = createCipheriv("aes-128-cbc", key, iv);
  const uidBytes = Buffer.from(uid.replace(/:/g, ""), "hex");
  const encrypted = Buffer.concat([cipher.update(uidBytes), cipher.final()]);
  return `${iv.toString("hex")}:${encrypted.toString("hex")}`;
}

// ─── AES-CMAC (RFC 4493) ─────────────────────────────────────────────────────

function shiftLeft(buf: Buffer): Buffer {
  const out = Buffer.alloc(16);
  let carry = 0;
  for (let i = 15; i >= 0; i--) {
    const b = buf[i]!;
    out[i] = ((b << 1) | carry) & 0xff;
    carry = (b & 0x80) !== 0 ? 1 : 0;
  }
  return out;
}

function aesEcbEncrypt(key: Buffer, block: Buffer): Buffer {
  const cipher = createCipheriv("aes-128-ecb", key, null);
  cipher.setAutoPadding(false);
  return Buffer.from(Buffer.concat([cipher.update(block), cipher.final()]));
}

function aesCmac(key: Buffer, message: Buffer): Buffer {
  const zero = Buffer.alloc(16, 0);
  const L = aesEcbEncrypt(key, zero);

  // K1 subkey
  const K1 = shiftLeft(L);
  if ((L[0]! & 0x80) !== 0) K1[15] = (K1[15] ?? 0) ^ 0x87;

  // K2 subkey
  const K2 = shiftLeft(K1);
  if ((K1[0]! & 0x80) !== 0) K2[15] = (K2[15] ?? 0) ^ 0x87;

  const n = Math.max(1, Math.ceil(message.length / 16));
  const lastBlockComplete = message.length > 0 && message.length % 16 === 0;

  // Build last block
  const M_last = Buffer.alloc(16, 0);
  if (lastBlockComplete) {
    const slice = message.slice((n - 1) * 16);
    for (let i = 0; i < 16; i++) M_last[i] = (slice[i] ?? 0) ^ K1[i]!;
  } else {
    const rem = message.length % 16;
    const padded = Buffer.alloc(16, 0);
    message.copy(padded, 0, (n - 1) * 16);
    padded[rem] = 0x80;
    for (let i = 0; i < 16; i++) M_last[i] = padded[i]! ^ K2[i]!;
  }

  let X = Buffer.alloc(16, 0);
  for (let i = 0; i < n - 1; i++) {
    const block = message.slice(i * 16, (i + 1) * 16);
    const Y = Buffer.alloc(16);
    for (let j = 0; j < 16; j++) Y[j] = X[j]! ^ (block[j] ?? 0);
    X = Buffer.from(aesEcbEncrypt(key, Y));
  }

  const Y_last = Buffer.alloc(16);
  for (let i = 0; i < 16; i++) Y_last[i] = X[i]! ^ M_last[i]!;

  return aesEcbEncrypt(key, Y_last);
}

// ─── Tap Verification ─────────────────────────────────────────────────────────

export function verifyTap(
  payload: TapPayload,
  k1: string,
  k2: string,
  lastCounter: number
): VerifiedTap {
  try {
    const k2Buf = Buffer.from(k2, "hex");
    const k1Buf = Buffer.from(k1, "hex");
    const pBuf = Buffer.from(payload.p, "hex");
    const cBuf = Buffer.from(payload.c, "hex");

    // Decrypt p with k2 (AES-128-CBC, zero IV per Bolt Card spec)
    const iv = Buffer.alloc(16, 0);
    const decipher = createDecipheriv("aes-128-cbc", k2Buf, iv);
    decipher.setAutoPadding(false);
    const decrypted = Buffer.concat([decipher.update(pBuf), decipher.final()]);

    // First 7 bytes = UID, next 3 bytes = counter (little-endian)
    const uid = decrypted.slice(0, 7).toString("hex");
    const counterBytes = decrypted.slice(7, 10);
    const counter =
      ((counterBytes[0] ?? 0) |
        ((counterBytes[1] ?? 0) << 8) |
        ((counterBytes[2] ?? 0) << 16)) >>>
      0;

    // Replay attack protection — counter must be strictly increasing
    if (counter <= lastCounter) {
      return { uid, counter, valid: false };
    }

    // Verify CMAC: c = CMAC(k1, UID_bytes || counter_3bytes_LE)
    const message = Buffer.concat([
      decrypted.slice(0, 7),
      counterBytes.slice(0, 3),
    ]);
    const expectedCmac = aesCmac(k1Buf, message);

    // Bolt Card truncates CMAC to 8 bytes for the tap payload
    const expected8 = expectedCmac.slice(0, 8);
    const actual8 = cBuf.slice(0, 8);

    const valid =
      expected8.length === actual8.length &&
      timingSafeEqual(expected8, actual8);

    return { uid, counter, valid };
  } catch {
    return { uid: "", counter: 0, valid: false };
  }
}

// ─── Card Programming Payload ─────────────────────────────────────────────────

export function buildProgrammingPayload(
  lnurlwEndpoint: string,
  keys: BoltCardKeys,
  cardId: string
): Record<string, string> {
  return {
    LNURLW: lnurlwEndpoint,
    K0: keys.k0.toUpperCase(),
    K1: keys.k1.toUpperCase(),
    K2: keys.k2.toUpperCase(),
    K3: keys.k1.toUpperCase(), // K3 = K1 per Bolt Card spec
    K4: keys.k2.toUpperCase(), // K4 = K2 per Bolt Card spec
    CARDID: cardId,
    VERSION: "1",
  };
}

export function generateId(): string {
  return randomUUID();
}
