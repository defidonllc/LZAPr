import { useEffect, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { Html5Qrcode } from "html5-qrcode";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Download, Trash2, Smartphone, Scan, Camera, Type, Wallet, RefreshCw } from "lucide-react";
import { LzaprCardArtwork } from "@/components/cards/LzaprCardArtwork";
import { Badge } from "@/components/ui/Badge";
import { apiFetch, formatSats, formatDate } from "@/lib/utils";

interface Card {
  id: string;
  label: string;
  balanceSats: number;
  dailyLimitSats: number;
  active: boolean;
  programmed: boolean;
  createdAt: string;
}

interface NewCardResponse {
  cardId: string;
  label: string;
  qrDataUrl: string;
  lnurlwEndpoint: string;
  message: string;
}

interface ExportResponse {
  cardId: string;
  label: string;
  programmingPayload: Record<string, string>;
  qrDataUrl: string;
  lnurlwEndpoint: string;
  message: string;
}

const newCardSchema = z.object({
  label: z.string().min(1).max(64),
  dailyLimitSats: z.coerce.number().int().positive().max(10_000_000),
  txLimitSats: z.coerce.number().int().positive().max(1_000_000),
});

type NewCardForm = z.infer<typeof newCardSchema>;

export function Cards() {
  const [cards, setCards] = useState<Card[]>([]);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [programmingCard, setProgrammingCard] = useState<NewCardResponse | null>(null);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [loading, setLoading] = useState(true);
  const [lzaprExport, setLzaprExport] = useState<ExportResponse | null>(null);
  const [scanToPayCard, setScanToPayCard] = useState<Card | null>(null);
  const [scanMode, setScanMode] = useState<"paste" | "camera">("camera");
  const [scanBolt11, setScanBolt11] = useState("");
  const [scanPaying, setScanPaying] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [fundCardModal, setFundCardModal] = useState<{
    card: Card;
    amountSats: number;
    bolt11?: string;
    paymentHash?: string;
    loading?: boolean;
    error?: string;
  } | null>(null);
  const qrScannerRef = useRef<Html5Qrcode | null>(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<NewCardForm>({
    resolver: zodResolver(newCardSchema),
    defaultValues: { dailyLimitSats: 100_000, txLimitSats: 50_000 },
  });

  const loadCards = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const data = await apiFetch<Card[]>("/cards");
      setCards(data);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await loadCards(false);
    setRefreshing(false);
  };

  useEffect(() => { void loadCards(); }, []);

  // Camera scanner for Scan to Pay
  useEffect(() => {
    if (!scanToPayCard || scanMode !== "camera") return;
    const el = document.getElementById("scan-to-pay-qr-reader");
    if (!el) return;

    const scanner = new Html5Qrcode("scan-to-pay-qr-reader");
    qrScannerRef.current = scanner;

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 5, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          if (decodedText && (decodedText.startsWith("lnbc") || decodedText.startsWith("LNURL") || decodedText.startsWith("lnurl") || decodedText.startsWith("https://") || decodedText.startsWith("http://"))) {
            setScanBolt11(decodedText);
            setScanError(null);
            setScanMode("paste");
            void scanner.stop().catch(() => {});
            qrScannerRef.current = null;
          }
        },
        () => {}
      )
      .catch((err) => {
        setScanError(err?.message ?? "Camera access denied");
      });

    return () => {
      scanner
        .stop()
        .then(() => scanner.clear())
        .catch(() => {});
      qrScannerRef.current = null;
    };
  }, [scanToPayCard, scanMode]);

  const onIssueCard = async (data: NewCardForm) => {
    const res = await apiFetch<NewCardResponse>("/cards", {
      method: "POST",
      body: JSON.stringify(data),
    });
    setShowIssueModal(false);
    reset();
    setProgrammingCard(res);
    void loadCards();
  };

  const onRevokeCard = async (card: Card) => {
    if (!confirm(`Revoke card "${card.label}"? This cannot be undone.`)) return;
    await apiFetch(`/cards/${card.id}`, { method: "DELETE" });
    void loadCards();
    if (selectedCard?.id === card.id) setSelectedCard(null);
  };

  return (
    <div className="p-8 md:p-10 space-y-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white" style={{ fontFamily: "Plus Jakarta Sans" }}>
            Cards
          </h1>
          <p className="text-sm text-[#64748B] mt-1.5">{cards.length} cards · Lightning Network</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-[#1E2535] text-[#64748B] hover:text-[#F1F5F9] hover:bg-[#1E2535] transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button
            onClick={() => setShowIssueModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
            style={{ background: "linear-gradient(135deg, #F7931A 0%, #e8820f 100%)", color: "#080A0F" }}
          >
            <Plus className="w-4 h-4" /> Issue Card
          </button>
        </div>
      </div>

      {loading && (
        <div className="text-center py-24 text-[#334155]">Loading cards...</div>
      )}

      {/* Card grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 md:gap-6">
        {cards.map((card) => (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass rounded-xl p-5 md:p-6 cursor-pointer hover:border-[#2A3650] transition-all"
            onClick={() => setSelectedCard(card)}
          >
            <LzaprCardArtwork
              label={card.label}
              balanceSats={card.balanceSats}
              active={card.active}
              programmed={card.programmed}
              size="sm"
              className="mb-3 w-full"
            />
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#F1F5F9] font-medium truncate">{card.label}</span>
                <Badge
                  variant={!card.active ? "danger" : !card.programmed ? "warning" : "success"}
                >
                  {!card.active ? "Revoked" : !card.programmed ? "Setup" : "Active"}
                </Badge>
              </div>
              <div className="mono text-xs text-[#F7931A]">{formatSats(card.balanceSats)}</div>
              <div className="text-xs text-[#334155]">Limit: {formatSats(card.dailyLimitSats)}/day</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Issue Card Modal */}
      <AnimatePresence>
        {showIssueModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass rounded-2xl p-6 md:p-8 w-full max-w-md glow-orange"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-white" style={{ fontFamily: "Plus Jakarta Sans" }}>
                  Issue New LZAPr Card
                </h2>
                <button onClick={() => setShowIssueModal(false)} className="text-[#64748B] hover:text-[#F1F5F9]">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit(onIssueCard)} className="space-y-5">
                <div>
                  <label className="block text-xs text-[#64748B] font-medium mb-1.5 uppercase tracking-wide">
                    Card Label
                  </label>
                  <input
                    {...register("label")}
                    className="w-full bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 text-[#F1F5F9] text-sm focus:outline-none focus:border-[#F7931A] transition-colors"
                    placeholder="e.g. Card 001, Alice, Wallet A"
                  />
                  {errors.label && <p className="text-[#EF4444] text-xs mt-1">{errors.label.message}</p>}
                </div>

                <div>
                  <label className="block text-xs text-[#64748B] font-medium mb-1.5 uppercase tracking-wide">
                    Daily Limit (sats)
                  </label>
                  <input
                    {...register("dailyLimitSats")}
                    type="number"
                    className="w-full bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 text-[#F7931A] mono text-sm focus:outline-none focus:border-[#F7931A] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#64748B] font-medium mb-1.5 uppercase tracking-wide">
                    Per-Tap Limit (sats)
                  </label>
                  <input
                    {...register("txLimitSats")}
                    type="number"
                    className="w-full bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 text-[#F7931A] mono text-sm focus:outline-none focus:border-[#F7931A] transition-colors"
                  />
                </div>

                <div className="p-4 rounded-lg bg-[#F7931A]/5 border border-[#F7931A]/10 text-xs text-[#64748B]">
                  A QR code will be generated. Scan it with the Bolt Card NFC Programmer app,
                  then tap a blank NTAG 424 DNA card to activate.
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 rounded-lg font-semibold text-sm transition-all disabled:opacity-50"
                  style={{ background: "linear-gradient(135deg, #F7931A, #e8820f)", color: "#080A0F" }}
                >
                  {isSubmitting ? "Generating keys..." : "Issue Card"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Programming QR Modal */}
      <AnimatePresence>
        {programmingCard && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass rounded-2xl p-6 md:p-8 w-full max-w-md"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-white" style={{ fontFamily: "Plus Jakarta Sans" }}>
                  Program Your Card
                </h2>
                <button onClick={() => setProgrammingCard(null)} className="text-[#64748B] hover:text-[#F1F5F9]">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-white rounded-xl p-4 mb-5 flex items-center justify-center">
                <img src={programmingCard.qrDataUrl} alt="Card programming QR" className="w-64 h-64" />
              </div>

              <div className="space-y-3 mb-5">
                <div className="p-3 rounded-lg bg-[#F59E0B]/8 border border-[#F59E0B]/15">
                  <p className="text-xs text-[#F59E0B] font-medium mb-1">⚠️ Security Notice</p>
                  <p className="text-xs text-[#64748B]">
                    This QR contains plaintext AES-128 keys. Scan only on a private, trusted network.
                    Keys are shown once only.
                  </p>
                </div>
                <p className="text-xs text-[#64748B]">
                  1. Open the Bolt Card NFC Programmer app on Android<br />
                  2. Scan this QR code<br />
                  3. Tap a blank NTAG 424 DNA card to your phone
                </p>
              </div>

              <div className="flex gap-4">
                <a
                  href={programmingCard.qrDataUrl}
                  download={`lzapr-card-${programmingCard.cardId.slice(0, 8)}.png`}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border border-[#1E2535] text-[#64748B] hover:text-[#F1F5F9] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Save QR
                </a>
                <button
                  onClick={() => setProgrammingCard(null)}
                  className="flex-1 py-2 rounded-lg text-sm font-semibold"
                  style={{ background: "linear-gradient(135deg, #F7931A, #e8820f)", color: "#080A0F" }}
                >
                  Done — Card is Live ⚡
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Card detail drawer */}
      <AnimatePresence>
        {selectedCard && (
          <div className="fixed inset-0 z-40 flex justify-end" onClick={() => setSelectedCard(null)}>
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="w-80 md:w-96 h-full bg-[#0F1117] border-l border-[#1E2535] p-6 md:p-8 overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-[#F1F5F9]" style={{ fontFamily: "Plus Jakarta Sans" }}>
                  {selectedCard.label}
                </h3>
                <button onClick={() => setSelectedCard(null)} className="text-[#64748B] hover:text-[#F1F5F9]">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <LzaprCardArtwork
                label={selectedCard.label}
                balanceSats={selectedCard.balanceSats}
                active={selectedCard.active}
                programmed={selectedCard.programmed}
                size="md"
                className="mb-5"
              />

              <div className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-[#64748B]">Balance</span>
                  <span className="mono text-[#F7931A]">{formatSats(selectedCard.balanceSats)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#64748B]">Daily limit</span>
                  <span className="mono text-[#F1F5F9]">{formatSats(selectedCard.dailyLimitSats)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#64748B]">Issued</span>
                  <span className="text-[#F1F5F9]">{formatDate(selectedCard.createdAt)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#64748B]">Status</span>
                  <Badge variant={!selectedCard.active ? "danger" : !selectedCard.programmed ? "warning" : "success"}>
                    {!selectedCard.active ? "Revoked" : !selectedCard.programmed ? "Needs programming" : "Active"}
                  </Badge>
                </div>
              </div>

              <div className="mt-8 space-y-3">
                {selectedCard.active && (
                  <button
                    onClick={() => setFundCardModal({ card: selectedCard, amountSats: 10_000 })}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium border border-[#1E2535] text-[#F1F5F9] hover:bg-[#1E2535] transition-colors"
                  >
                    <Wallet className="w-4 h-4" /> Fund Card
                  </button>
                )}
                {selectedCard.active && selectedCard.programmed && (
                  <>
                    <button
                      onClick={async () => {
                        try {
                          const data = await apiFetch<ExportResponse>(`/cards/${selectedCard.id}/export`);
                          setLzaprExport(data);
                        } catch (e) {
                          alert(e instanceof Error ? e.message : "Export failed");
                        }
                      }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium border border-[#1E2535] text-[#F1F5F9] hover:bg-[#1E2535] transition-colors"
                    >
                      <Smartphone className="w-4 h-4" /> Add to LZAPr
                    </button>
                    <button
                      onClick={() => {
                        setScanToPayCard(selectedCard);
                        setScanMode("camera");
                        setScanBolt11("");
                        setScanError(null);
                      }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium border border-[#1E2535] text-[#F1F5F9] hover:bg-[#1E2535] transition-colors"
                    >
                      <Scan className="w-4 h-4" /> Scan to Pay
                    </button>
                  </>
                )}
                {selectedCard.active && (
                  <button
                    onClick={() => onRevokeCard(selectedCard)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium border border-[#EF4444]/20 text-[#EF4444] hover:bg-[#EF4444]/8 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" /> Revoke Card
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add to LZAPr modal */}
      <AnimatePresence>
        {lzaprExport && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass rounded-2xl p-6 md:p-8 w-full max-w-md glow-orange"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-white" style={{ fontFamily: "Plus Jakarta Sans" }}>
                  Add to LZAPr
                </h2>
                <button onClick={() => setLzaprExport(null)} className="text-[#64748B] hover:text-[#F1F5F9]">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-white rounded-xl p-4 mb-5 flex items-center justify-center">
                <img src={lzaprExport.qrDataUrl} alt="LZAPr Virtual Bolt Card QR" className="w-64 h-64" />
              </div>

              <p className="text-xs text-[#64748B] mb-5">
                Scan this QR with the Virtual Bolt Card app or Bolt Card NFC Programmer to add this card to LZAPr for tap-to-pay.
              </p>

              <div className="flex gap-4">
                <a
                  href={lzaprExport.qrDataUrl}
                  download={`lzapr-${lzaprExport.cardId.slice(0, 8)}.png`}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border border-[#1E2535] text-[#64748B] hover:text-[#F1F5F9] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Save QR
                </a>
                <button
                  onClick={() => setLzaprExport(null)}
                  className="flex-1 py-2 rounded-lg text-sm font-semibold"
                  style={{ background: "linear-gradient(135deg, #F7931A, #e8820f)", color: "#080A0F" }}
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Fund Card modal */}
      <AnimatePresence>
        {fundCardModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass rounded-2xl p-6 md:p-8 w-full max-w-md glow-orange"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-white" style={{ fontFamily: "Plus Jakarta Sans" }}>
                  Fund Card — {fundCardModal.card.label}
                </h2>
                <button
                  onClick={() => setFundCardModal(null)}
                  className="text-[#64748B] hover:text-[#F1F5F9]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!fundCardModal.bolt11 ? (
                <>
                  <div className="mb-5">
                    <label className="block text-xs text-[#64748B] font-medium mb-1.5 uppercase tracking-wide">
                      Amount (sats)
                    </label>
                    <input
                      type="number"
                      value={fundCardModal.amountSats}
                      onChange={(e) =>
                        setFundCardModal((prev) =>
                          prev ? { ...prev, amountSats: Math.max(1, parseInt(e.target.value, 10) || 0) } : null
                        )
                      }
                      className="w-full bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 text-[#F7931A] mono text-sm focus:outline-none focus:border-[#F7931A] transition-colors"
                    />
                  </div>
                  {fundCardModal.error && (
                    <p className="text-xs text-[#EF4444] mb-5">{fundCardModal.error}</p>
                  )}
                  <button
                    onClick={async () => {
                      const { card, amountSats } = fundCardModal;
                      setFundCardModal((p) => (p ? { ...p, loading: true, error: undefined } : null));
                      try {
                        const res = await apiFetch<{ bolt11: string; paymentHash: string }>(
                          `/cards/${card.id}/invoice`,
                          {
                            method: "POST",
                            body: JSON.stringify({ amountSats }),
                          }
                        );
                        setFundCardModal((p) =>
                          p ? { ...p, bolt11: res.bolt11, paymentHash: res.paymentHash, loading: false } : null
                        );
                      } catch (e) {
                        setFundCardModal((p) =>
                          p
                            ? {
                                ...p,
                                loading: false,
                                error: e instanceof Error ? e.message : "Failed to create invoice",
                              }
                            : null
                        );
                      }
                    }}
                    disabled={fundCardModal.loading}
                    className="w-full py-3 rounded-lg font-semibold text-sm transition-all disabled:opacity-50"
                    style={{ background: "linear-gradient(135deg, #F7931A, #e8820f)", color: "#080A0F" }}
                  >
                    {fundCardModal.loading ? "Creating invoice..." : "Create Invoice"}
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs text-[#64748B] mb-4">
                    Pay this invoice from any Lightning wallet (Zeus, Phoenix, etc.) to fund the card.
                  </p>
                  <div className="bg-[#161B27] border border-[#1E2535] rounded-lg p-4 mb-5">
                    <p className="text-xs text-[#64748B] mono break-all select-all">{fundCardModal.bolt11}</p>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(fundCardModal.bolt11 ?? "");
                    }}
                    className="w-full py-3 rounded-lg text-sm font-medium border border-[#1E2535] text-[#F1F5F9] hover:bg-[#1E2535] transition-colors mb-3"
                  >
                    Copy Invoice
                  </button>
                  <button
                    onClick={() => {
                      setFundCardModal(null);
                      void loadCards();
                    }}
                    className="w-full py-2.5 rounded-lg text-sm font-semibold"
                    style={{ background: "linear-gradient(135deg, #F7931A, #e8820f)", color: "#080A0F" }}
                  >
                    Done — I've Paid
                  </button>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Scan to Pay modal */}
      <AnimatePresence>
        {scanToPayCard && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass rounded-2xl p-6 md:p-8 w-full max-w-md glow-orange"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-white" style={{ fontFamily: "Plus Jakarta Sans" }}>
                  Scan to Pay
                </h2>
                <button
                  onClick={() => {
                    setScanToPayCard(null);
                    setScanBolt11("");
                    setScanError(null);
                  }}
                  className="text-[#64748B] hover:text-[#F1F5F9]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-[#64748B] mb-4">
                Scan or paste BOLT11 or LNURL to pay from <span className="text-[#F7931A]">{scanToPayCard.label}</span>.
              </p>

              <div className="flex gap-3 mb-4">
                <button
                  onClick={() => setScanMode("camera")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors ${
                    scanMode === "camera"
                      ? "bg-[#F7931A]/20 border border-[#F7931A]/50 text-[#F7931A]"
                      : "bg-[#161B27] border border-[#1E2535] text-[#64748B] hover:text-[#F1F5F9]"
                  }`}
                >
                  <Camera className="w-4 h-4" /> Scan
                </button>
                <button
                  onClick={() => setScanMode("paste")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors ${
                    scanMode === "paste"
                      ? "bg-[#F7931A]/20 border border-[#F7931A]/50 text-[#F7931A]"
                      : "bg-[#161B27] border border-[#1E2535] text-[#64748B] hover:text-[#F1F5F9]"
                  }`}
                >
                  <Type className="w-4 h-4" /> Paste
                </button>
              </div>

              {scanMode === "camera" ? (
                <div
                  id="scan-to-pay-qr-reader"
                  className="rounded-xl overflow-hidden mb-4 [&_.qr-shaded-region]:border-[#F7931A]"
                />
              ) : (
                <textarea
                  value={scanBolt11}
                  onChange={(e) => {
                    setScanBolt11(e.target.value);
                    setScanError(null);
                  }}
                  placeholder="lnbc1... or lnurl..."
                  className="w-full h-24 bg-[#161B27] border border-[#1E2535] rounded-lg px-3 py-2.5 text-[#F1F5F9] text-sm font-mono placeholder:text-[#475569] focus:outline-none focus:border-[#F7931A] transition-colors resize-none mb-4"
                />
              )}

              {scanError && (
                <p className="text-xs text-[#EF4444] mt-2">{scanError}</p>
              )}

              <button
                onClick={async () => {
                  const raw = scanBolt11.trim();
                  if (!raw) {
                    setScanError("Enter a BOLT11 invoice or LNURL");
                    return;
                  }
                  setScanPaying(true);
                  setScanError(null);
                  try {
                    await apiFetch<{ success: boolean }>(`/cards/${scanToPayCard.id}/pay`, {
                      method: "POST",
                      body: JSON.stringify({ bolt11: raw }),
                    });
                    setScanToPayCard(null);
                    setScanBolt11("");
                    void loadCards();
                  } catch (e) {
                    setScanError(e instanceof Error ? e.message : "Payment failed");
                  } finally {
                    setScanPaying(false);
                  }
                }}
                disabled={scanPaying || !scanBolt11.trim()}
                className="mt-4 w-full py-3 rounded-lg font-semibold text-sm transition-all disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #F7931A, #e8820f)", color: "#080A0F" }}
              >
                {scanPaying ? "Paying..." : "Pay Invoice"}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
