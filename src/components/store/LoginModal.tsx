"use client";

import { useState, useEffect } from "react";
import { X, Gamepad2, ShieldCheck, Loader2 } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import type { MinecraftEdition } from "@/lib/types";

export function LoginModal({ siteName }: { siteName: string }) {
  const { isLoginModalOpen, closeLoginModal, loginPlayer, player } = useStore();
  const [username, setUsername] = useState("");
  const [edition, setEdition] = useState<MinecraftEdition>("Java");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isLoginModalOpen) {
      setError("");
      if (player) {
        setUsername(player.username);
        setEdition(player.edition);
      }
    }
  }, [isLoginModalOpen, player]);

  if (!isLoginModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const res = await loginPlayer(username, edition);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || "Please enter a valid Minecraft username.");
    }
  };

  const previewName = username.trim().length >= 3 ? username.trim() : "Steve";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-4 backdrop-blur-sm"
      onClick={closeLoginModal}
    >
      <div
        className="glass-panel relative w-full max-w-md overflow-hidden rounded-2xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-accent/15 blur-3xl" />

        <button
          type="button"
          onClick={closeLoginModal}
          aria-label="Close login modal"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-ink-600 transition hover:bg-pink-100 hover:text-ink-900"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5 flex items-center gap-3.5">
          <PlayerAvatar username={previewName} size={52} />
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
              <Gamepad2 className="h-3.5 w-3.5" />
              Player Verification
            </span>
            <h2 className="font-display text-2xl font-bold text-ink-900">
              Enter Minecraft Username
            </h2>
          </div>
        </div>

        <p className="mb-5 text-sm text-ink-600">
          Log in with your exact in-game username on{" "}
          <span className="font-medium text-ink-800">{siteName}</span> so we
          deliver your items to the right player. No password required.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700">
              Edition
            </label>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-950/90 p-1 ring-1 ring-pink-200">
              {(["Java", "Bedrock"] as const).map((ed) => (
                <button
                  key={ed}
                  type="button"
                  onClick={() => setEdition(ed)}
                  className={`rounded-lg py-2 text-sm font-semibold transition ${
                    edition === ed
                      ? "bg-accent text-white shadow"
                      : "text-ink-600 hover:text-ink-900"
                  }`}
                >
                  {ed} Edition
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="mc-username-input"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700"
            >
              Minecraft Username
            </label>
            <input
              id="mc-username-input"
              type="text"
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={
                edition === "Bedrock" ? "e.g. .PlayerName or Gamertag" : "e.g. Notch"
              }
              className="w-full rounded-xl border border-pink-200 bg-surface-950/90 px-4 py-3 text-sm text-ink-900 placeholder-ink-400 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                Continue as {username.trim() || "Player"}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
