"use client";

import Link from "next/link";
import { ShoppingCart, LogIn, LogOut, ExternalLink, Megaphone } from "lucide-react";
import type { SiteSettingsData } from "@/lib/types";
import { useStore } from "@/components/providers/StoreProvider";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";

export function Navbar({ settings }: { settings: SiteSettingsData }) {
  const { player, cartCount, setIsCartOpen, openLoginModal, logoutPlayer } =
    useStore();

  return (
    <header className="sticky top-0 z-40">
      {settings.announcementEnabled && settings.announcementText && (
        <div className="border-b border-pink-200 bg-gradient-to-r from-pink-200 via-white to-pink-200 px-4 py-2 text-center text-xs sm:text-sm">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-2">
            {settings.announcementBadge && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-accent ring-1 ring-accent/30">
                <Megaphone className="h-3 w-3" />
                {settings.announcementBadge}
              </span>
            )}
            <span className="text-ink-800">{settings.announcementText}</span>
          </div>
        </div>
      )}

      <nav className="border-b border-pink-200 bg-surface-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <img
              src={settings.logoUrl}
              alt={settings.siteName}
              className="h-10 w-10 rounded-xl border border-pink-200 bg-surface-900 object-contain p-1"
            />
            <div>
              <span className="font-display text-xl font-bold tracking-wide text-ink-900">
                {settings.siteName}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/#store-catalog"
              className="hidden rounded-xl px-3.5 py-2 text-sm font-semibold text-ink-700 transition hover:bg-pink-50 hover:text-ink-900 sm:inline-flex"
            >
              {settings.navStoreLabel || "Store"}
            </Link>

            {settings.discordUrl && (
              <a
                href={settings.discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold text-ink-700 transition hover:bg-pink-50 hover:text-ink-900 md:inline-flex"
              >
                <span>{settings.navDiscordLabel || "Discord"}</span>
                <ExternalLink className="h-3.5 w-3.5 opacity-70" />
              </a>
            )}

            {player ? (
              <div className="flex items-center gap-2 rounded-xl border border-pink-200 bg-surface-900/90 py-1 pl-1.5 pr-2.5">
                <button
                  type="button"
                  onClick={() => openLoginModal()}
                  title="Switch Minecraft username"
                  className="flex items-center gap-2 text-left"
                >
                  <PlayerAvatar username={player.username} size={30} />
                  <div className="hidden leading-tight sm:block">
                    <div className="text-xs font-bold text-ink-900">
                      {player.username}
                    </div>
                    <div className="text-[10px] text-accent">
                      {player.edition}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={logoutPlayer}
                  title="Log out"
                  aria-label="Log out"
                  className="ml-1 rounded-lg p-1 text-ink-600 transition hover:bg-pink-100 hover:text-rose-600"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openLoginModal()}
                className="inline-flex items-center gap-2 rounded-xl border border-pink-200 bg-surface-900 px-3.5 py-2 text-sm font-semibold text-ink-800 transition hover:border-accent/50 hover:text-ink-900"
              >
                <LogIn className="h-4 w-4 text-accent" />
                <span>{settings.navLoginLabel || "Login"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-xl bg-accent px-3.5 py-2 text-sm font-bold text-white transition hover:brightness-110"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden sm:inline">
                {settings.navCartLabel || "Cart"}
              </span>
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-surface-950/20 px-1.5 text-xs font-extrabold">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
}
