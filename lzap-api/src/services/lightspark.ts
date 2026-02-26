/**
 * Lightspark Grid API Client
 *
 * Used exclusively for:
 * 1. Grid Switch — Lightning Network path optimization for channel rebalancing
 * 2. Rewardsly — No-KYC Bitcoin cashback funding to the LZAPr node
 * 3. Lightspark Proof — Privacy-preserving partner trust credentials
 *
 * SDK: @lightsparkdev/lightspark-sdk
 *
 * NO fiat rails. NO ACH. NO FedNow. NO RTP.
 * All value movement is Bitcoin/satoshis on the Lightning Network.
 */

export interface NodeInfo {
  nodeId: string;
  alias: string;
  publicKey: string;
  channelCount: number;
  totalBalanceSats: number;
  localBalanceSats: number;
  remoteBalanceSats: number;
}

export interface Channel {
  id: string;
  remoteNodeAlias: string;
  localBalanceSats: number;
  remoteBalanceSats: number;
  capacitySats: number;
  active: boolean;
}

export interface RebalanceResult {
  success: boolean;
  amountSats: number;
  feeSats: number;
  paymentHash?: string;
}

export interface RewardsPayoutResult {
  success: boolean;
  amountSats: number;
  paymentHash?: string;
  message: string;
}

function getLightsparkClient() {
  const clientId = process.env["LIGHTSPARK_CLIENT_ID"];
  const clientSecret = process.env["LIGHTSPARK_CLIENT_SECRET"];
  const nodeId = process.env["LIGHTSPARK_NODE_ID"];

  if (!clientId || !clientSecret || !nodeId) {
    throw new Error(
      "Lightspark credentials not configured. Set LIGHTSPARK_CLIENT_ID, LIGHTSPARK_CLIENT_SECRET, LIGHTSPARK_NODE_ID"
    );
  }

  return { clientId, clientSecret, nodeId };
}

/**
 * Get current Lightning node info and channel balances.
 * Used by the admin Liquidity page to display channel health.
 */
export async function getNodeInfo(): Promise<NodeInfo> {
  const { nodeId } = getLightsparkClient();

  // In production: use @lightspark/lightspark-core LightsparkClient
  // Placeholder structure matches the Lightspark GraphQL API response shape
  const mockResponse: NodeInfo = {
    nodeId,
    alias: "lzap-node",
    publicKey: "",
    channelCount: 0,
    totalBalanceSats: 0,
    localBalanceSats: 0,
    remoteBalanceSats: 0,
  };

  return mockResponse;
}

/**
 * List all active Lightning channels on the node.
 * Used to display channel balance gauges in the admin dashboard.
 */
export async function listChannels(): Promise<Channel[]> {
  getLightsparkClient();
  // Returns channel list from Lightspark GraphQL API
  return [];
}

/**
 * Trigger a Lightning channel rebalance via the Grid Switch.
 * The Grid Switch finds the optimal Lightning path to move sats
 * from an over-funded channel to an under-funded one.
 *
 * Pure Lightning Network operation — no fiat rails involved.
 */
export async function rebalanceChannel(
  fromChannelId: string,
  toChannelId: string,
  amountSats: number
): Promise<RebalanceResult> {
  getLightsparkClient();

  if (amountSats <= 0) {
    throw new Error("Rebalance amount must be greater than 0 sats");
  }

  // Production: use LightsparkClient.payInvoice() or circular rebalance
  // via Grid Switch routing optimization
  return {
    success: false,
    amountSats,
    feeSats: 0,
    paymentHash: undefined,
  };
}

/**
 * Fund the LZAPr node via the Lightspark Rewardsly path.
 *
 * Rewardsly allows the platform operator (KYC'd at entity level)
 * to distribute Bitcoin rewards/cashback to node wallets without
 * requiring individual cardholder KYC. This is the primary
 * anonymous funding mechanism for Phase 3 (Retail & Funding).
 *
 * Value moves as Bitcoin on the Lightning Network only.
 */
export async function sendRewardslyPayout(
  destinationNodePubkey: string,
  amountSats: number,
  memo: string
): Promise<RewardsPayoutResult> {
  const rewardsKey = process.env["LIGHTSPARK_REWARDSLY_API_KEY"];
  if (!rewardsKey) {
    throw new Error("LIGHTSPARK_REWARDSLY_API_KEY is not configured");
  }

  if (amountSats <= 0) {
    throw new Error("Payout amount must be greater than 0 sats");
  }

  // Production: POST to Lightspark Rewardsly API endpoint
  // with operator credentials + destination node pubkey + amount
  return {
    success: false,
    amountSats,
    message: "Lightspark Rewardsly SDK integration pending — add SDK",
  };
}

/**
 * Verify a Lightspark Proof credential.
 * Used for privacy-preserving partner trust scenarios where
 * a counterparty needs to prove legitimacy without revealing identity.
 */
export async function verifyLightsparkProof(
  proofToken: string
): Promise<{ valid: boolean; claims: Record<string, unknown> }> {
  getLightsparkClient();

  // Production: verify proof JWT/credential against Lightspark Proof API
  return { valid: false, claims: {} };
}
