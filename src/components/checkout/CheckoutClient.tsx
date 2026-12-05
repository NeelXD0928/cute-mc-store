"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  Eye,
  EyeOff,
  Lock,
  QrCode,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Loader2,
  Receipt,
  Sparkles,
  X,
} from "lucide-react";
import type { OrderData, SiteSettingsData } from "@/lib/types";
import { formatMoney } from "@/lib/validation";
import { useStore } from "@/components/providers/StoreProvider";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { LoginModal } from "@/components/store/LoginModal";

const INITIAL_SESSION_SECONDS = 15 * 60;

export function CheckoutClient({ settings }: { settings: SiteSettingsData }) {
  const {
    player,
    playerHydrated,
    cart,
    cartSubtotal,
    clearCart,
    openLoginModal,
  } = useStore();

  const [secondsLeft, setSecondsLeft] = useState(INITIAL_SESSION_SECONDS);
  const [qrRevealed, setQrRevealed] = useState(false);
  const [transactionId, setTransactionId] = useState("");
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [completedOrder, setCompletedOrder] = useState<OrderData | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const minutesStr = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secondsStr = String(secondsLeft % 60).padStart(2, "0");

  // The screenshot stays in the browser until the order is placed. It is then
  // sent with the order and attached to the order email (never stored on the server).
  const handleScreenshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Please attach an image (PNG, JPG, WEBP or GIF).");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Screenshot is too large (max 4 MB).");
      return;
    }
    if (screenshotUrl) URL.revokeObjectURL(screenshotUrl);
    setScreenshotFile(file);
    setScreenshotUrl(URL.createObjectURL(file));
  };

  const removeScreenshot = () => {
    if (screenshotUrl) URL.revokeObjectURL(screenshotUrl);
    setScreenshotFile(null);
    setScreenshotUrl(null);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!player) {
      openLoginModal();
      return;
    }

    if (cart.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    if (transactionId.trim().length < 4) {
      setError("Please enter a valid Transaction ID / UTR Number.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append(
        "order",
        JSON.stringify({
          username: player.username,
          edition: player.edition,
          transactionId: transactionId.trim(),
          items: cart.map((item) => ({
            itemId: item.id,
            quantity: item.quantity,
          })),
        })
      );
      if (screenshotFile) formData.append("screenshot", screenshotFile);

      const res = await fetch("/api/orders", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          data?.error ||
            (res.status === 413
              ? "Screenshot is too large (max 4 MB)."
              : "Could not submit your order.")
        );
        return;
      }
      setCompletedOrder(data.order);
      removeScreenshot();
      clearCart();
    } catch {
      setError("Network error while submitting order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const discordSupportHref = settings.discordTicketUrl || settings.discordUrl;

  if (completedOrder) {
    return (
      <div className="min-h-screen bg-surface-950 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <div className="glass-panel overflow-hidden rounded-3xl shadow-2xl">
            <div className="border-b border-line bg-gradient-to-r from-emerald-500/15 via-accent/10 to-surface-900 px-6 py-6 sm:px-8">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/40">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    {completedOrder.status}
                  </span>
                  <h1 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">
                    Order {completedOrder.orderCode} Submitted!
                  </h1>
                </div>
              </div>
            </div>

            <div className="space-y-6 p-6 sm:p-8">
              <div className="grid gap-4 rounded-2xl border border-line bg-surface-950/80 p-4 sm:grid-cols-2">
                <div className="flex items-center gap-3">
                  <PlayerAvatar username={completedOrder.username} size={42} />
                  <div>
                    <div className="text-xs text-ink-600">Player</div>
                    <div className="font-semibold text-ink-900">
                      {completedOrder.username} ({completedOrder.edition})
                    </div>
                  </div>
                </div>
                <div className="sm:text-right">
                  <div className="text-xs text-ink-600">
                    Submitted Transaction / UTR
                  </div>
                  <div className="font-mono text-sm font-bold text-accent">
                    {completedOrder.transactionId}
                  </div>
                </div>
              </div>

              <div>
                <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-ink-600">
                  Order Items
                </h2>
                <div className="divide-y divide-line rounded-2xl border border-line bg-surface-950/60">
                  {completedOrder.items.map((line) => (
                    <div
                      key={line.id}
                      className="flex items-center justify-between px-4 py-3 text-sm"
                    >
                      <span className="text-ink-800">
                        {line.itemTitle}{" "}
                        <span className="text-ink-500">× {line.quantity}</span>
                      </span>
                      <span className="font-semibold text-ink-900">
                        {formatMoney(
                          line.lineTotal,
                          completedOrder.currencySymbol
                        )}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between px-4 py-3.5 text-base font-bold">
                    <span className="text-ink-700">Total Paid</span>
                    <span className="text-emerald-400">
                      {formatMoney(
                        completedOrder.totalAmount,
                        completedOrder.currencySymbol
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-300">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                  <div className="space-y-1.5">
                    <p className="font-semibold text-amber-300">
                      Stay online on the Minecraft server!
                    </p>
                    <p className="text-xs leading-relaxed text-amber-300">
                      Our team will manually verify your payment.{" "}
                      <strong>
                        Staying online on the Minecraft server is mandatory
                      </strong>
                      —your item(s) will be delivered in-game within{" "}
                      <strong>15 to 20 minutes</strong> after verification.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-xl border border-line bg-tint-50 px-5 py-3 text-sm font-semibold text-ink-800 transition hover:bg-tint-100 hover:text-ink-900"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Store
                </Link>
                {discordSupportHref && (
                  <a
                    href={discordSupportHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl btn-gradient px-5 py-3 text-sm font-bold text-surface-950 transition"
                  >
                    Open Discord Support Ticket
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-950 px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface-900/90 px-4 py-2 text-xs font-semibold text-ink-700 transition hover:border-line-strong hover:text-ink-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Store
          </Link>
          <div className="flex items-center gap-2 rounded-full border border-line bg-surface-900/90 px-3.5 py-1.5 text-xs font-semibold text-ink-700">
            <Lock className="h-3.5 w-3.5 text-emerald-400" />
            Direct Verification Checkout
          </div>
        </div>

        {/* Main Checkout Card */}
        <div className="glass-panel overflow-hidden rounded-3xl shadow-2xl">
          {/* Structured Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-line bg-gradient-to-r from-surface-900 via-surface-850 to-surface-900 px-6 py-5 sm:flex-row sm:items-center sm:px-8">
            <div className="flex items-center gap-4">
              <img
                src={settings.logoUrl}
                alt={settings.siteName}
                className="h-12 w-12 rounded-2xl border border-line-strong bg-surface-950 object-contain p-1.5"
              />
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-accent">
                  {settings.siteName}
                </div>
                <h1 className="font-display text-2xl font-bold text-ink-900">
                  {settings.checkoutTitle || "Complete Your Order"}
                </h1>
                <p className="text-xs text-ink-600">
                  {settings.checkoutSubtitle ||
                    "Secure Direct QR Payment & Manual Verification"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 self-start sm:self-auto">
              <div className="rounded-xl border border-line bg-surface-950/90 px-4 py-2 text-right">
                <div className="flex items-center justify-end gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-600">
                  <Clock className="h-3.5 w-3.5 text-accent" />
                  Session Timer
                </div>
                <div className="font-mono text-lg font-bold text-ink-900">
                  {minutesStr}:{secondsStr}
                </div>
              </div>
              <div className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-2 text-right">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                  Total Payable
                </div>
                <div className="font-display text-2xl font-bold text-ink-900">
                  {formatMoney(cartSubtotal, settings.currencySymbol)}
                </div>
              </div>
            </div>
          </div>

          {cart.length === 0 ? (
            <div className="p-12 text-center">
              <Receipt className="mx-auto mb-3 h-10 w-10 text-ink-500" />
              <h2 className="font-display text-2xl font-bold text-ink-900">
                Your checkout cart is empty
              </h2>
              <p className="mt-1 text-sm text-ink-600">
                Select at least one package from the store before proceeding to
                payment.
              </p>
              <Link
                href="/"
                className="mt-6 inline-flex items-center gap-2 rounded-xl btn-gradient px-6 py-3 text-sm font-bold text-surface-950 transition"
              >
                Browse Packages
              </Link>
            </div>
          ) : (
            <div className="grid divide-y divide-line lg:grid-cols-12 lg:divide-x lg:divide-y-0">
              {/* Left Column: Order Summary & Mandatory Notices */}
              <div className="space-y-6 p-6 sm:p-8 lg:col-span-5">
                {/* Player Info */}
                <div>
                  <div className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-600">
                    Delivering To Player
                  </div>
                  {player ? (
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-950/80 p-3.5">
                      <div className="flex items-center gap-3">
                        <PlayerAvatar username={player.username} size={42} />
                        <div>
                          <div className="font-semibold text-ink-900">
                            {player.username}
                          </div>
                          <div className="text-xs text-accent">
                            {player.edition} Edition
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openLoginModal()}
                        className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink-700 transition hover:bg-tint-50 hover:text-ink-900"
                      >
                        Change
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4">
                      <p className="text-xs font-medium text-amber-300">
                        {playerHydrated
                          ? "Please enter your Minecraft username before submitting your order."
                          : "Loading player session..."}
                      </p>
                      <button
                        type="button"
                        onClick={() => openLoginModal()}
                        className="mt-2.5 rounded-xl btn-gradient px-4 py-2 text-xs font-bold text-surface-950"
                      >
                        Enter Minecraft Username
                      </button>
                    </div>
                  )}
                </div>

                {/* Order Summary Items */}
                <div>
                  <div className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-600">
                    Order Summary ({cart.length})
                  </div>
                  <div className="divide-y divide-line rounded-2xl border border-line bg-surface-950/70">
                    {cart.map((item) => {
                      const unit =
                        item.discountPrice !== null && item.discountPrice >= 0
                          ? item.discountPrice
                          : item.price;
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 px-4 py-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="h-9 w-9 shrink-0 rounded-lg bg-surface-900 object-contain p-1"
                            />
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-ink-900">
                                {item.title}
                              </div>
                              <div className="text-xs text-ink-600">
                                {formatMoney(unit, settings.currencySymbol)} ×{" "}
                                {item.quantity}
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 text-sm font-bold text-ink-900">
                            {formatMoney(
                              unit * item.quantity,
                              settings.currencySymbol
                            )}
                          </div>
                        </div>
                      );
                    })}
                    <div className="flex items-center justify-between px-4 py-3.5">
                      <span className="text-sm font-semibold text-ink-700">
                        Total Payable Amount
                      </span>
                      <span className="font-display text-xl font-bold text-accent">
                        {formatMoney(cartSubtotal, settings.currencySymbol)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Mandatory Notices */}
                <div className="space-y-3 rounded-2xl border border-line bg-surface-900/70 p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-accent">
                    Important Payment &amp; Delivery Rules
                  </div>
                  <ol className="space-y-3 text-xs leading-relaxed text-ink-700">
                    <li className="flex gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-[11px] font-bold text-accent">
                        1
                      </span>
                      <span>
                        {settings.checkoutInstruction1 ||
                          "Scan the QR code and complete your payment, then enter your Transaction ID / UTR below."}
                      </span>
                    </li>
                    <li className="flex gap-2.5 rounded-xl border border-amber-400/25 bg-amber-500/10 p-2.5 text-amber-300">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-400/20 text-[11px] font-bold text-amber-300">
                        2
                      </span>
                      <span>
                        Our team will manually verify your payment.{" "}
                        <strong className="text-ink-900">
                          Staying online on the Minecraft server is mandatory
                        </strong>
                        —your item(s) will be delivered in-game within{" "}
                        <strong className="text-ink-900">15 to 20 minutes</strong>{" "}
                        after verification.
                      </span>
                    </li>
                    <li className="flex gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-[11px] font-bold text-accent">
                        3
                      </span>
                      <span>
                        {settings.checkoutInstruction3 ||
                          "Need help? Join our Discord server and open a support ticket."}{" "}
                        {discordSupportHref && (
                          <a
                            href={discordSupportHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-accent underline underline-offset-2 hover:brightness-125"
                          >
                            Join Discord Support
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </span>
                    </li>
                  </ol>
                </div>
              </div>

              {/* Right Column: Generative Blurred QR + Verification Form */}
              <div className="space-y-6 p-6 sm:p-8 lg:col-span-7">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-ink-700">
                      Step 1 — Scan Payment QR Code
                    </span>
                    {settings.paymentReceiverLabel && (
                      <span className="text-xs text-ink-600">
                        Payee:{" "}
                        <strong className="text-ink-800">
                          {settings.paymentReceiverLabel}
                        </strong>
                      </span>
                    )}
                  </div>

                  {/* Generative-Style Blurred QR Container */}
                  <div className="qr-generative-bg relative mx-auto flex max-w-sm flex-col items-center justify-center overflow-hidden rounded-3xl border border-line-strong p-6 shadow-2xl">
                    {/* Shimmer sweep */}
                    {!qrRevealed && (
                      <div className="pointer-events-none absolute inset-0 overflow-hidden">
                        <div className="h-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shimmer" />
                      </div>
                    )}

                    {/* Corner scan reticles */}
                    <div className="pointer-events-none absolute left-4 top-4 h-5 w-5 rounded-tl-lg border-l-2 border-t-2 border-accent/60" />
                    <div className="pointer-events-none absolute right-4 top-4 h-5 w-5 rounded-tr-lg border-r-2 border-t-2 border-accent/60" />
                    <div className="pointer-events-none absolute bottom-4 left-4 h-5 w-5 rounded-bl-lg border-b-2 border-l-2 border-accent/60" />
                    <div className="pointer-events-none absolute bottom-4 right-4 h-5 w-5 rounded-br-lg border-b-2 border-r-2 border-accent/60" />

                    <div className="relative flex h-60 w-60 items-center justify-center overflow-hidden rounded-2xl bg-white p-3 shadow-inner">
                      <img
                        src={settings.qrCodeUrl}
                        alt="Payment QR Code"
                        className={`h-full w-full object-contain transition-all duration-500 ${
                          qrRevealed
                            ? "scale-100 opacity-100 blur-0"
                            : "scale-110 opacity-45 blur-xl select-none"
                        }`}
                      />

                      {!qrRevealed && (
                        <button
                          type="button"
                          onClick={() => setQrRevealed(true)}
                          className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-surface-950/60 p-4 text-center backdrop-blur-md transition hover:bg-surface-950/45"
                        >
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl btn-gradient text-surface-950 shadow-lg">
                            <QrCode className="h-6 w-6" />
                          </div>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-tint-200 px-4 py-1.5 text-xs font-bold text-ink-900 ring-1 ring-line-strong">
                            <Eye className="h-3.5 w-3.5 text-accent" />
                            Click to Reveal QR Code
                          </span>
                          <span className="flex items-center gap-1 text-[11px] text-ink-700">
                            <Sparkles className="h-3 w-3 text-accent" />
                            Protected Payment Frame
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="mt-4 flex w-full items-center justify-between text-xs">
                      <span className="font-semibold text-ink-800">
                        Amount:{" "}
                        <span className="text-accent">
                          {formatMoney(cartSubtotal, settings.currencySymbol)}
                        </span>
                      </span>
                      {qrRevealed && (
                        <button
                          type="button"
                          onClick={() => setQrRevealed(false)}
                          className="inline-flex items-center gap-1 rounded-lg bg-tint-100 px-2.5 py-1 text-[11px] font-semibold text-ink-800 transition hover:bg-tint-200"
                        >
                          <EyeOff className="h-3 w-3" />
                          Blur QR
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Step 2: Verification Form */}
                <form onSubmit={handleSubmitOrder} className="space-y-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-ink-700">
                    Step 2 — Submit Payment Proof
                  </div>

                  <div>
                    <label
                      htmlFor="utr-input"
                      className="mb-1.5 block text-xs font-semibold text-ink-700"
                    >
                      Transaction ID / UTR Number{" "}
                      <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="utr-input"
                      type="text"
                      required
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      placeholder="Enter your 12-digit UTR or Transaction Reference ID"
                      className="w-full rounded-xl border border-line-strong bg-surface-950/90 px-4 py-3 font-mono text-sm text-ink-900 placeholder-ink-400 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-ink-700">
                      Payment Screenshot (Optional)
                    </label>
                    {screenshotUrl ? (
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={screenshotUrl}
                            alt="Uploaded payment proof"
                            className="h-12 w-12 rounded-lg object-cover ring-1 ring-line-strong"
                          />
                          <div className="text-xs">
                            <div className="font-semibold text-emerald-400">
                              Screenshot attached
                            </div>
                            <div className="text-ink-600">
                              Will be emailed with your order
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={removeScreenshot}
                          className="rounded-lg p-1.5 text-ink-600 transition hover:bg-tint-100 hover:text-ink-900"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-dashed border-line-strong bg-surface-950/60 px-4 py-4 text-xs font-semibold text-ink-700 transition hover:border-accent/50 hover:text-ink-900">
                        {uploading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin text-accent" />
                            Uploading image...
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4 text-accent" />
                            Click to attach payment screenshot (PNG, JPG, WEBP)
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={handleScreenshotUpload}
                          disabled={uploading}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  {error && (
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-400">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || uploading}
                    className="accent-glow flex w-full items-center justify-center gap-2 rounded-xl btn-gradient px-6 py-4 text-sm font-bold text-surface-950 transition disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting Order...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm &amp; Submit Order
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      <LoginModal siteName={settings.siteName} />
    </div>
  );
}
