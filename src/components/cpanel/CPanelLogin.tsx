"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldCheck, Lock, ArrowLeft, Loader2 } from "lucide-react";

export function CPanelLogin({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/cpanel/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Invalid password.");
        return;
      }
      onSuccess();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-950 px-4">
      <div className="glass-panel relative w-full max-w-md overflow-hidden rounded-3xl p-8 shadow-2xl">
        <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-accent/15 blur-3xl" />

        <div className="mb-6 flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent ring-1 ring-accent/30">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-accent">
              Admin Control Center
            </div>
            <h1 className="font-display text-2xl font-bold text-ink-900">
              CPanel Login
            </h1>
          </div>
        </div>

        <p className="mb-6 text-sm text-ink-600">
          Enter your administrator password to manage store branding, text
          content, categories, items, QR payment settings, email alerts, and
          orders.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="cpanel-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700"
            >
              Admin Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
              <input
                id="cpanel-password"
                type="password"
                autoFocus
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter CPanel password"
                className="w-full rounded-xl border border-pink-200 bg-surface-950 py-3 pl-10 pr-4 text-sm text-ink-900 placeholder-ink-400 outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Authenticating...
              </>
            ) : (
              "Unlock CPanel"
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-pink-200 pt-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-600 transition hover:text-ink-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
