"use client";

import { useRouter } from "next/navigation";
import { X, ShoppingBag, Plus, Minus, Trash2, ArrowRight } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { formatMoney } from "@/lib/validation";

export function CartDrawer({ currencySymbol }: { currencySymbol: string }) {
  const router = useRouter();
  const {
    cart,
    cartCount,
    cartSubtotal,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    player,
    requirePlayerOrPrompt,
  } = useStore();

  if (!isCartOpen) return null;

  const handleCheckout = () => {
    if (cart.length === 0) return;
    requirePlayerOrPrompt(() => {
      setIsCartOpen(false);
      router.push("/checkout");
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink-900/40 backdrop-blur-sm"
      onClick={() => setIsCartOpen(false)}
    >
      <aside
        className="glass-panel flex h-full w-full max-w-md flex-col border-l border-pink-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-pink-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 text-accent">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-ink-900">
                Your Cart ({cartCount})
              </h2>
              <p className="text-xs text-ink-600">
                Review packages before payment
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close cart"
            className="rounded-lg p-1.5 text-ink-600 transition hover:bg-pink-100 hover:text-ink-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {player && (
          <div className="mx-5 mt-4 flex items-center gap-3 rounded-xl border border-pink-200 bg-surface-950/70 px-3.5 py-2.5">
            <PlayerAvatar username={player.username} size={34} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-ink-900">
                {player.username}
              </div>
              <div className="text-xs text-ink-600">
                {player.edition} Edition
              </div>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
              Verified
            </span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-pink-50 text-ink-500">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="text-sm font-semibold text-ink-800">
                Your shopping cart is empty
              </p>
              <p className="mt-1 max-w-xs text-xs text-ink-500">
                Add ranks, crate keys, coins, or seasonal bundles from the store
                to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item) => {
                const effectivePrice =
                  item.discountPrice !== null && item.discountPrice >= 0
                    ? item.discountPrice
                    : item.price;
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-3.5 rounded-xl border border-pink-200 bg-surface-900/80 p-3"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-14 w-14 shrink-0 rounded-xl bg-surface-950 object-contain p-1.5 ring-1 ring-pink-200"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-ink-900">
                        {item.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs">
                        <span className="font-bold text-accent">
                          {formatMoney(effectivePrice, currencySymbol)}
                        </span>
                        {item.discountPrice !== null &&
                          item.discountPrice < item.price && (
                            <span className="text-ink-500 line-through">
                              {formatMoney(item.price, currencySymbol)}
                            </span>
                          )}
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="inline-flex items-center rounded-lg border border-pink-200 bg-surface-950">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.id, item.quantity - 1)
                            }
                            aria-label="Decrease quantity"
                            className="p-1.5 text-ink-700 transition hover:text-ink-900"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[26px] text-center text-xs font-bold text-ink-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.id, item.quantity + 1)
                            }
                            aria-label="Increase quantity"
                            className="p-1.5 text-ink-700 transition hover:text-ink-900"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          aria-label="Remove item"
                          className="rounded-lg p-1.5 text-ink-500 transition hover:bg-rose-500/15 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <div className="text-right text-sm font-bold text-ink-900">
                      {formatMoney(
                        effectivePrice * item.quantity,
                        currencySymbol
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-pink-200 bg-surface-950/80 p-5">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm text-ink-600">Subtotal</span>
            <span className="font-display text-2xl font-bold text-ink-900">
              {formatMoney(cartSubtotal, currencySymbol)}
            </span>
          </div>
          <button
            type="button"
            disabled={cart.length === 0}
            onClick={handleCheckout}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span>Proceed to Purchase</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </aside>
    </div>
  );
}
