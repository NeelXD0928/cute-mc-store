"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  CartItem,
  MinecraftEdition,
  PlayerSession,
  StoreItemData,
} from "@/lib/types";

interface StoreContextValue {
  player: PlayerSession | null;
  playerHydrated: boolean;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isLoginModalOpen: boolean;
  openLoginModal: (onSuccess?: (player: PlayerSession) => void) => void;
  closeLoginModal: () => void;
  loginPlayer: (
    username: string,
    edition: MinecraftEdition
  ) => Promise<{ ok: boolean; error?: string }>;
  logoutPlayer: () => Promise<void>;
  addToCart: (item: StoreItemData, sectionName?: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  requirePlayerOrPrompt: (action: (player: PlayerSession) => void) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = "mcstore_cart_v1";
const PLAYER_STORAGE_KEY = "mcstore_player_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [player, setPlayer] = useState<PlayerSession | null>(null);
  const [playerHydrated, setPlayerHydrated] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [pendingCallback, setPendingCallback] = useState<
    ((player: PlayerSession) => void) | null
  >(null);

  useEffect(() => {
    // Hydrate cart from localStorage
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) {
          setCart(parsed);
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setCartHydrated(true);
    }

    // Hydrate player from localStorage first, then confirm with cookie endpoint
    try {
      const savedPlayer = localStorage.getItem(PLAYER_STORAGE_KEY);
      if (savedPlayer) {
        const parsed = JSON.parse(savedPlayer);
        if (parsed?.username) {
          setPlayer({
            username: parsed.username,
            edition: parsed.edition === "Bedrock" ? "Bedrock" : "Java",
          });
        }
      }
    } catch {
      // Ignore malformed storage
    }

    fetch("/api/auth/player")
      .then((res) => res.json())
      .then((data) => {
        if (data?.player?.username) {
          const p: PlayerSession = {
            username: data.player.username,
            edition: data.player.edition === "Bedrock" ? "Bedrock" : "Java",
          };
          setPlayer(p);
          try {
            localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(p));
          } catch {
            // Ignore storage errors
          }
        }
      })
      .catch(() => {
        // Keep localStorage fallback if offline
      })
      .finally(() => {
        setPlayerHydrated(true);
      });
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart, cartHydrated]);

  const openLoginModal = useCallback(
    (onSuccess?: (player: PlayerSession) => void) => {
      setPendingCallback(() => onSuccess || null);
      setIsLoginModalOpen(true);
    },
    []
  );

  const closeLoginModal = useCallback(() => {
    setIsLoginModalOpen(false);
    setPendingCallback(null);
  }, []);

  const loginPlayer = useCallback(
    async (
      username: string,
      edition: MinecraftEdition
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch("/api/auth/player", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, edition }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data?.error || "Login failed." };
        }
        const session: PlayerSession = data.player;
        setPlayer(session);
        try {
          localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(session));
        } catch {
          // Ignore storage errors
        }
        setIsLoginModalOpen(false);
        if (pendingCallback) {
          const cb = pendingCallback;
          setPendingCallback(null);
          cb(session);
        }
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error. Please try again." };
      }
    },
    [pendingCallback]
  );

  const logoutPlayer = useCallback(async () => {
    setPlayer(null);
    try {
      localStorage.removeItem(PLAYER_STORAGE_KEY);
    } catch {
      // Ignore
    }
    await fetch("/api/auth/player", { method: "DELETE" }).catch(() => {});
  }, []);

  const commitAddToCart = useCallback(
    (item: StoreItemData, sectionName?: string) => {
      setCart((prev) => {
        const existing = prev.find((c) => c.id === item.id);
        if (existing) {
          return prev.map((c) =>
            c.id === item.id
              ? { ...c, quantity: Math.min(99, c.quantity + 1) }
              : c
          );
        }
        return [
          ...prev,
          {
            id: item.id,
            title: item.title,
            imageUrl: item.imageUrl,
            price: item.price,
            discountPrice: item.discountPrice,
            quantity: 1,
            sectionName,
          },
        ];
      });
      setIsCartOpen(true);
    },
    []
  );

  const addToCart = useCallback(
    (item: StoreItemData, sectionName?: string) => {
      if (!player) {
        openLoginModal(() => commitAddToCart(item, sectionName));
        return;
      }
      commitAddToCart(item, sectionName);
    },
    [player, openLoginModal, commitAddToCart]
  );

  const updateQuantity = useCallback((itemId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((c) => c.id !== itemId));
      return;
    }
    setCart((prev) =>
      prev.map((c) =>
        c.id === itemId ? { ...c, quantity: Math.min(99, quantity) } : c
      )
    );
  }, []);

  const removeFromCart = useCallback((itemId: string) => {
    setCart((prev) => prev.filter((c) => c.id !== itemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const requirePlayerOrPrompt = useCallback(
    (action: (p: PlayerSession) => void) => {
      if (player) {
        action(player);
      } else {
        openLoginModal(action);
      }
    },
    [player, openLoginModal]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () =>
      cart.reduce((sum, item) => {
        const unit =
          item.discountPrice !== null && item.discountPrice >= 0
            ? item.discountPrice
            : item.price;
        return sum + unit * item.quantity;
      }, 0),
    [cart]
  );

  const value = useMemo(
    () => ({
      player,
      playerHydrated,
      cart,
      cartCount,
      cartSubtotal,
      isCartOpen,
      setIsCartOpen,
      isLoginModalOpen,
      openLoginModal,
      closeLoginModal,
      loginPlayer,
      logoutPlayer,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      requirePlayerOrPrompt,
    }),
    [
      player,
      playerHydrated,
      cart,
      cartCount,
      cartSubtotal,
      isCartOpen,
      isLoginModalOpen,
      openLoginModal,
      closeLoginModal,
      loginPlayer,
      logoutPlayer,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      requirePlayerOrPrompt,
    ]
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
