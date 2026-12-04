"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Copy,
  Check,
  Sparkles,
  Search,
  ShoppingCart,
  Eye,
  ExternalLink,
  Server,
  ShieldAlert,
  LayoutGrid,
  MessageSquare,
} from "lucide-react";
import type {
  CustomSectionData,
  SiteSettingsData,
  StoreItemData,
  StoreSectionData,
} from "@/lib/types";
import { formatMoney } from "@/lib/validation";
import { useStore } from "@/components/providers/StoreProvider";
import { Navbar } from "@/components/store/Navbar";
import { CartDrawer } from "@/components/store/CartDrawer";
import { LoginModal } from "@/components/store/LoginModal";
import { ItemDetailModal } from "@/components/store/ItemDetailModal";
import { SectionIcon } from "@/components/shared/IconMapper";

export function StorefrontClient({
  settings,
  sections,
  customSections,
}: {
  settings: SiteSettingsData;
  sections: StoreSectionData[];
  customSections: CustomSectionData[];
}) {
  const { addToCart } = useStore();
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [ipMode, setIpMode] = useState<"java" | "bedrock">("java");
  const [copiedIp, setCopiedIp] = useState(false);
  const [selectedItem, setSelectedItem] = useState<{
    item: StoreItemData;
    sectionName: string;
  } | null>(null);

  const displayedIp =
    ipMode === "java"
      ? settings.javaPort && settings.javaPort !== "25565"
        ? `${settings.serverIp}:${settings.javaPort}`
        : settings.serverIp
      : `${settings.bedrockIp || settings.serverIp}:${settings.bedrockPort || "19132"}`;

  const handleCopyIp = async () => {
    try {
      await navigator.clipboard.writeText(displayedIp);
      setCopiedIp(true);
      setTimeout(() => setCopiedIp(false), 2200);
    } catch {
      // Fallback ignored
    }
  };

  const featuredItems = useMemo(() => {
    const list: Array<{ item: StoreItemData; sectionName: string }> = [];
    for (const sec of sections) {
      for (const item of sec.items) {
        if (item.isFeatured) {
          list.push({ item, sectionName: sec.name });
        }
      }
    }
    return list;
  }, [sections]);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sections
      .filter((sec) => activeCategory === "all" || sec.id === activeCategory)
      .map((sec) => ({
        ...sec,
        items: sec.items.filter((item) => {
          if (!q) return true;
          return (
            item.title.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((sec) => sec.items.length > 0 || activeCategory === sec.id);
  }, [sections, activeCategory, searchQuery]);

  const beforeStoreCustom = useMemo(
    () => customSections.filter((c) => c.placement === "before_store"),
    [customSections]
  );

  const afterStoreCustom = useMemo(
    () => customSections.filter((c) => c.placement !== "before_store"),
    [customSections]
  );

  const renderCustomSection = (sec: CustomSectionData) => (
    <section key={sec.id} className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="glass-panel relative overflow-hidden rounded-2xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-accent/10 blur-3xl" />
        <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-3xl space-y-2">
            {sec.badgeText && (
              <span className="inline-flex items-center rounded-full bg-accent/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent">
                {sec.badgeText}
              </span>
            )}
            <h2 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">
              {sec.title}
            </h2>
            {sec.subtitle && (
              <p className="text-sm font-medium text-accent/90">{sec.subtitle}</p>
            )}
            {sec.body && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink-700">
                {sec.body}
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-4">
            {sec.imageUrl && (
              <img
                src={sec.imageUrl}
                alt={sec.title}
                className="h-24 w-24 rounded-2xl border border-pink-200 bg-surface-950 object-cover"
              />
            )}
            {sec.buttonText && sec.buttonUrl && (
              <a
                href={sec.buttonUrl}
                target={sec.buttonUrl.startsWith("http") ? "_blank" : undefined}
                rel={
                  sec.buttonUrl.startsWith("http")
                    ? "noopener noreferrer"
                    : undefined
                }
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white transition hover:brightness-110"
              >
                <span>{sec.buttonText}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );

  const renderItemCard = (item: StoreItemData, sectionName: string) => {
    const hasDiscount =
      item.discountPrice !== null && item.discountPrice < item.price;
    const effectivePrice = hasDiscount ? item.discountPrice! : item.price;
    const discountPct = hasDiscount
      ? Math.round(((item.price - item.discountPrice!) / item.price) * 100)
      : 0;

    return (
      <article
        key={item.id}
        className="glass-card group relative flex flex-col overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1 hover:border-accent/40 hover:shadow-xl hover:shadow-pink-200/70"
      >
        <div className="relative flex h-44 items-center justify-center overflow-hidden bg-gradient-to-b from-surface-800/60 to-surface-950/70 p-6">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgb(var(--accent-rgb)/0.12),transparent_65%)] opacity-0 transition duration-300 group-hover:opacity-100" />
          {hasDiscount && discountPct > 0 && (
            <span className="absolute left-3 top-3 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 ring-1 ring-emerald-500/30">
              -{discountPct}%
            </span>
          )}
          {item.isFeatured && (
            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-semibold text-accent ring-1 ring-accent/30">
              <Sparkles className="h-3 w-3" />
              Hot
            </span>
          )}
          <button
            type="button"
            onClick={() => setSelectedItem({ item, sectionName })}
            className="relative flex h-28 w-28 items-center justify-center transition duration-300 group-hover:scale-105"
          >
            <img
              src={item.imageUrl}
              alt={item.title}
              className="h-full w-full object-contain drop-shadow-lg"
            />
          </button>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-600">
            {sectionName}
          </div>
          <h3 className="font-display text-xl font-bold text-ink-900 transition group-hover:text-accent">
            <button
              type="button"
              onClick={() => setSelectedItem({ item, sectionName })}
              className="text-left"
            >
              {item.title}
            </button>
          </h3>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-ink-900">
              {formatMoney(effectivePrice, settings.currencySymbol)}
            </span>
            {hasDiscount && (
              <span className="text-sm text-ink-500 line-through">
                {formatMoney(item.price, settings.currencySymbol)}
              </span>
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setSelectedItem({ item, sectionName })}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-pink-200 bg-pink-50 px-3 py-2.5 text-xs font-semibold text-ink-800 transition hover:bg-pink-100 hover:text-ink-900"
            >
              <Eye className="h-3.5 w-3.5" />
              View Details
            </button>
            <button
              type="button"
              onClick={() => addToCart(item, sectionName)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent px-3 py-2.5 text-xs font-bold text-white transition hover:brightness-110"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              Add to Cart
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar settings={settings} />

      <main className="flex-1">
        {/* Hero Banner */}
        <section className="relative overflow-hidden border-b border-pink-200">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-35"
            style={{ backgroundImage: `url('${settings.heroBannerUrl}')` }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-surface-950/75 via-surface-950/70 to-surface-950" />
          <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-accent/15 blur-[120px]" />

          <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="mb-5 flex items-center gap-4">
                  <img
                    src={settings.logoUrl}
                    alt={settings.siteName}
                    className="h-16 w-16 animate-float rounded-2xl border border-pink-300 bg-surface-900/90 object-contain p-2 shadow-xl sm:h-20 sm:w-20"
                  />
                  <div>
                    {settings.heroBadge && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent ring-1 ring-accent/30">
                        <Sparkles className="h-3.5 w-3.5" />
                        {settings.heroBadge}
                      </span>
                    )}
                    <div className="mt-1 font-display text-lg font-bold text-ink-800">
                      {settings.siteName}
                    </div>
                  </div>
                </div>

                <h1 className="text-gradient-brand font-display text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                  {settings.heroTitle}
                </h1>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-700 sm:text-lg">
                  {settings.heroSubtitle}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <a
                    href="#store-catalog"
                    className="accent-glow inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3.5 text-sm font-bold text-white transition hover:brightness-110"
                  >
                    <LayoutGrid className="h-4 w-4" />
                    {settings.heroCtaText || "Browse Store"}
                  </a>
                  {settings.discordUrl && (
                    <a
                      href={settings.discordUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-pink-300 bg-pink-50 px-5 py-3.5 text-sm font-semibold text-ink-900 backdrop-blur transition hover:border-indigo-400/50 hover:bg-indigo-500/15"
                    >
                      <MessageSquare className="h-4 w-4 text-indigo-500" />
                      Join Discord
                    </a>
                  )}
                </div>
              </div>

              {/* Server IP Widget */}
              <div className="lg:col-span-5">
                <div className="glass-panel rounded-2xl p-6 shadow-2xl">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-700">
                      <Server className="h-4 w-4 text-accent" />
                      Connect &amp; Play
                    </div>
                    <div className="inline-flex rounded-lg bg-surface-950/90 p-1 ring-1 ring-pink-200">
                      <button
                        type="button"
                        onClick={() => setIpMode("java")}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                          ipMode === "java"
                            ? "bg-accent text-white"
                            : "text-ink-600 hover:text-ink-900"
                        }`}
                      >
                        Java
                      </button>
                      <button
                        type="button"
                        onClick={() => setIpMode("bedrock")}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                          ipMode === "bedrock"
                            ? "bg-accent text-white"
                            : "text-ink-600 hover:text-ink-900"
                        }`}
                      >
                        Bedrock
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyIp}
                    className="group flex w-full items-center justify-between gap-3 rounded-xl border border-pink-200 bg-surface-950/90 px-4 py-3.5 text-left transition hover:border-accent/50"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-600">
                        {ipMode === "java"
                          ? `Java Server IP (Port ${settings.javaPort || "25565"})`
                          : `Bedrock IP & Port (${settings.bedrockPort || "19132"})`}
                      </div>
                      <div className="truncate font-mono text-base font-bold text-ink-900">
                        {displayedIp}
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-accent/15 px-3 py-1.5 text-xs font-bold text-accent transition group-hover:bg-accent group-hover:text-white">
                      {copiedIp ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy IP
                        </>
                      )}
                    </span>
                  </button>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-ink-600">
                    <div className="rounded-xl border border-pink-100 bg-white/[0.02] p-3">
                      <div className="font-semibold text-ink-800">
                        Java Port
                      </div>
                      <div className="mt-0.5 font-mono text-accent">
                        {settings.javaPort || "25565"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-pink-100 bg-white/[0.02] p-3">
                      <div className="font-semibold text-ink-800">
                        Bedrock Port
                      </div>
                      <div className="mt-0.5 font-mono text-accent">
                        {settings.bedrockPort || "19132"}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Custom Sections Before Store */}
        {beforeStoreCustom.map(renderCustomSection)}

        {/* Featured Items */}
        {featuredItems.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent">
                  <Sparkles className="h-3.5 w-3.5" />
                  Spotlight
                </div>
                <h2 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">
                  {settings.featuredSectionTitle}
                </h2>
                {settings.featuredSectionSubtitle && (
                  <p className="mt-1 text-sm text-ink-600">
                    {settings.featuredSectionSubtitle}
                  </p>
                )}
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featuredItems.map(({ item, sectionName }) =>
                renderItemCard(item, sectionName)
              )}
            </div>
          </section>
        )}

        {/* Store Catalog with Sidebar & Mobile Category Bar */}
        <section
          id="store-catalog"
          className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
        >
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:col-span-3 lg:block">
              <div className="glass-panel sticky top-24 rounded-2xl p-4">
                <div className="mb-3 px-2 text-xs font-bold uppercase tracking-wider text-ink-600">
                  Categories
                </div>
                <nav className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveCategory("all")}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      activeCategory === "all"
                        ? "bg-accent text-white"
                        : "text-ink-700 hover:bg-pink-50 hover:text-ink-900"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <LayoutGrid className="h-4 w-4" />
                      All Packages
                    </span>
                    <span
                      className={`text-xs ${
                        activeCategory === "all"
                          ? "text-white/80"
                          : "text-ink-500"
                      }`}
                    >
                      {sections.reduce((acc, s) => acc + s.items.length, 0)}
                    </span>
                  </button>
                  {sections.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setActiveCategory(sec.id)}
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                        activeCategory === sec.id
                          ? "bg-accent text-white"
                          : "text-ink-700 hover:bg-pink-50 hover:text-ink-900"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <SectionIcon name={sec.icon} className="h-4 w-4 shrink-0" />
                        <span className="truncate">{sec.name}</span>
                      </span>
                      <span
                        className={`text-xs ${
                          activeCategory === sec.id
                            ? "text-white/80"
                            : "text-ink-500"
                        }`}
                      >
                        {sec.items.length}
                      </span>
                    </button>
                  ))}
                </nav>
              </div>
            </aside>

            {/* Main Catalog Column */}
            <div className="space-y-8 lg:col-span-9">
              {/* Mobile Category Pills + Search */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
                  <button
                    type="button"
                    onClick={() => setActiveCategory("all")}
                    className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition ${
                      activeCategory === "all"
                        ? "bg-accent text-white"
                        : "border border-pink-200 bg-surface-900 text-ink-700"
                    }`}
                  >
                    All
                  </button>
                  {sections.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setActiveCategory(sec.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        activeCategory === sec.id
                          ? "bg-accent text-white"
                          : "border border-pink-200 bg-surface-900 text-ink-700"
                      }`}
                    >
                      <SectionIcon name={sec.icon} className="h-3.5 w-3.5" />
                      {sec.name}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:max-w-xs lg:ml-auto">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ranks, keys, coins..."
                    className="w-full rounded-xl border border-pink-200 bg-surface-900/90 py-2.5 pl-10 pr-4 text-sm text-ink-900 placeholder-ink-400 outline-none transition focus:border-accent"
                  />
                </div>
              </div>

              {filteredSections.length === 0 ? (
                <div className="glass-panel rounded-2xl p-12 text-center">
                  <p className="text-base font-semibold text-ink-900">
                    No matching store packages found
                  </p>
                  <p className="mt-1 text-sm text-ink-600">
                    Try clearing your search filter or switching categories.
                  </p>
                </div>
              ) : (
                filteredSections.map((sec) => (
                  <div key={sec.id} className="space-y-4">
                    <div className="flex items-center gap-3 border-b border-pink-200 pb-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
                        <SectionIcon name={sec.icon} className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="font-display text-2xl font-bold text-ink-900">
                          {sec.name}
                        </h2>
                        {sec.description && (
                          <p className="text-xs text-ink-600">
                            {sec.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {sec.items.length === 0 ? (
                      <p className="text-sm text-ink-500">
                        No items currently listed in this section.
                      </p>
                    ) : (
                      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {sec.items.map((item) =>
                          renderItemCard(item, sec.name)
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Custom Sections After Store */}
        {afterStoreCustom.map(renderCustomSection)}
      </main>

      {/* Footer */}
      <footer className="border-t border-pink-200 bg-surface-950/90 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <img
                src={settings.logoUrl}
                alt={settings.siteName}
                className="h-7 w-7 rounded-lg object-contain"
              />
              <span className="font-display text-lg font-bold text-ink-900">
                {settings.siteName}
              </span>
            </div>
            <p className="text-xs text-ink-600">{settings.footerText}</p>
            <p className="flex items-center gap-1.5 text-[11px] text-ink-500">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              {settings.footerDisclaimer}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            {settings.discordUrl && (
              <a
                href={settings.discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-pink-200 bg-pink-50 px-4 py-2 text-ink-700 transition hover:text-ink-900"
              >
                Discord Community
              </a>
            )}
            <Link
              href="/cpanel"
              className="rounded-xl border border-pink-200 bg-pink-50 px-4 py-2 text-ink-600 transition hover:border-accent/40 hover:text-accent"
            >
              Admin CPanel
            </Link>
          </div>
        </div>
      </footer>

      <LoginModal siteName={settings.siteName} />
      <CartDrawer currencySymbol={settings.currencySymbol} />
      <ItemDetailModal
        item={selectedItem?.item || null}
        sectionName={selectedItem?.sectionName}
        currencySymbol={settings.currencySymbol}
        onClose={() => setSelectedItem(null)}
        onAddToCart={addToCart}
      />
    </div>
  );
}
