"use client";

import { X, ShoppingCart, Sparkles, CheckCircle2 } from "lucide-react";
import type { StoreItemData } from "@/lib/types";
import { formatMoney } from "@/lib/validation";

export function ItemDetailModal({
  item,
  sectionName,
  currencySymbol,
  onClose,
  onAddToCart,
}: {
  item: StoreItemData | null;
  sectionName?: string;
  currencySymbol: string;
  onClose: () => void;
  onAddToCart: (item: StoreItemData, sectionName?: string) => void;
}) {
  if (!item) return null;

  const hasDiscount =
    item.discountPrice !== null && item.discountPrice < item.price;
  const effectivePrice = hasDiscount ? item.discountPrice! : item.price;
  const discountPct = hasDiscount
    ? Math.round(((item.price - item.discountPrice!) / item.price) * 100)
    : 0;

  const lines = item.description
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="glass-panel relative w-full max-w-lg overflow-hidden rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close item details"
          className="absolute right-4 top-4 z-10 rounded-lg bg-white/80 p-1.5 text-ink-700 transition hover:bg-pink-200 hover:text-ink-900"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center gap-4 border-b border-pink-200 bg-gradient-to-b from-surface-800/80 to-surface-950/60 p-6 sm:flex-row sm:items-start">
          <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-2xl border border-pink-200 bg-surface-950/90 p-3">
            <img
              src={item.imageUrl}
              alt={item.title}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="mb-1.5 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              {sectionName && (
                <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-ink-800">
                  {sectionName}
                </span>
              )}
              {item.isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                  <Sparkles className="h-3 w-3" />
                  Featured
                </span>
              )}
              {hasDiscount && discountPct > 0 && (
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600">
                  {discountPct}% OFF
                </span>
              )}
            </div>
            <h2 className="font-display text-2xl font-bold text-ink-900">
              {item.title}
            </h2>
            <div className="mt-2 flex items-baseline justify-center gap-2.5 sm:justify-start">
              <span className="font-display text-2xl font-bold text-accent">
                {formatMoney(effectivePrice, currencySymbol)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-ink-500 line-through">
                  {formatMoney(item.price, currencySymbol)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="max-h-72 overflow-y-auto p-6">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-600">
            Package Perks &amp; Details
          </h3>
          <ul className="space-y-2.5">
            {lines.map((line, idx) => {
              const cleaned = line.replace(/^[•\-*]\s*/, "");
              return (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-800"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span>{cleaned}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-pink-200 bg-surface-950/70 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-pink-200 px-4 py-2.5 text-sm font-semibold text-ink-700 transition hover:bg-pink-50 hover:text-ink-900"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onAddToCart(item, sectionName);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
          >
            <ShoppingCart className="h-4 w-4" />
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
}
