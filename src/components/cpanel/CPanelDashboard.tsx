"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Palette,
  FileText,
  FolderKanban,
  Package,
  QrCode,
  Mail,
  ShoppingBag,
  LogOut,
  ExternalLink,
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Send,
  RefreshCw,
  Edit3,
  X,
  Search,
  Sparkles,
} from "lucide-react";
import type {
  CustomSectionData,
  NotificationEmailData,
  OrderData,
  SiteSettingsData,
  StoreItemData,
  StoreSectionData,
} from "@/lib/types";
import { formatMoney, hexToRgbTriplet } from "@/lib/validation";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { AVAILABLE_SECTION_ICONS, SectionIcon } from "@/components/shared/IconMapper";
import { ImageUploadField } from "@/components/cpanel/ImageUploadField";
import { CPanelLogin } from "@/components/cpanel/CPanelLogin";

type TabId =
  | "branding"
  | "content"
  | "sections"
  | "items"
  | "payment"
  | "emails"
  | "orders";

const ACCENT_PRESETS = [
  "#ec4899",
  "#f472b6",
  "#db2777",
  "#f43f5e",
  "#c084fc",
  "#fb7185",
];

const ORDER_STATUSES = [
  "Pending Verification",
  "Verified",
  "Delivered",
  "Rejected",
] as const;

export function CPanelDashboard({
  initialAuthenticated,
}: {
  initialAuthenticated: boolean;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [activeTab, setActiveTab] = useState<TabId>("branding");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [settings, setSettings] = useState<SiteSettingsData | null>(null);
  const [sections, setSections] = useState<StoreSectionData[]>([]);
  const [items, setItems] = useState<
    Array<StoreItemData & { section?: { id: string; name: string } }>
  >([]);
  const [customSections, setCustomSections] = useState<CustomSectionData[]>([]);
  const [emails, setEmails] = useState<NotificationEmailData[]>([]);
  const [orders, setOrders] = useState<OrderData[]>([]);

  // Section form state
  const [newSection, setNewSection] = useState({
    name: "",
    description: "",
    icon: "Package",
  });
  const [editingSection, setEditingSection] = useState<StoreSectionData | null>(
    null
  );

  // Item form state
  const [itemFilterSection, setItemFilterSection] = useState<string>("all");
  const [editingItem, setEditingItem] = useState<StoreItemData | null>(null);
  const [newItem, setNewItem] = useState({
    title: "",
    description: "",
    imageUrl: "/defaults/rank-vip.svg",
    price: "9.99",
    discountPrice: "",
    sectionId: "",
    isFeatured: false,
    isVisible: true,
  });

  // Custom section form state
  const [editingCustom, setEditingCustom] = useState<CustomSectionData | null>(
    null
  );
  const [newCustom, setNewCustom] = useState({
    title: "",
    subtitle: "",
    body: "",
    badgeText: "",
    buttonText: "",
    buttonUrl: "",
    imageUrl: "",
    placement: "after_store",
  });

  // Email form state
  const [newEmail, setNewEmail] = useState({ email: "", label: "Staff Alert" });
  const [testingEmailId, setTestingEmailId] = useState<string | null>(null);

  // Orders filter & screenshot modal
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [previewScreenshot, setPreviewScreenshot] = useState<string | null>(
    null
  );

  const notify = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  }, []);

  const loadAllAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, secRes, itRes, csRes, emRes, ordRes] = await Promise.all([
        fetch("/api/cpanel/settings"),
        fetch("/api/cpanel/sections"),
        fetch("/api/cpanel/items"),
        fetch("/api/cpanel/custom-sections"),
        fetch("/api/cpanel/emails"),
        fetch("/api/cpanel/orders"),
      ]);

      if (sRes.status === 401) {
        setAuthenticated(false);
        return;
      }

      const [sData, secData, itData, csData, emData, ordData] =
        await Promise.all([
          sRes.json(),
          secRes.json(),
          itRes.json(),
          csRes.json(),
          emRes.json(),
          ordRes.json(),
        ]);

      if (sData.settings) setSettings(sData.settings);
      if (Array.isArray(secData.sections)) {
        setSections(secData.sections);
        setNewItem((prev) => ({
          ...prev,
          sectionId: prev.sectionId || secData.sections[0]?.id || "",
        }));
      }
      if (Array.isArray(itData.items)) setItems(itData.items);
      if (Array.isArray(csData.customSections))
        setCustomSections(csData.customSections);
      if (Array.isArray(emData.emails)) setEmails(emData.emails);
      if (Array.isArray(ordData.orders)) setOrders(ordData.orders);
    } catch {
      notify("error", "Failed to load admin data.");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (authenticated) {
      loadAllAdminData();
    }
  }, [authenticated, loadAllAdminData]);

  const handleLogout = async () => {
    await fetch("/api/cpanel/auth", { method: "DELETE" });
    setAuthenticated(false);
  };

  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch("/api/cpanel/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("error", data?.error || "Failed to save settings.");
        return;
      }
      setSettings(data.settings);
      document.documentElement.style.setProperty(
        "--accent-rgb",
        hexToRgbTriplet(data.settings.accentColor)
      );
      document.documentElement.style.setProperty(
        "--accent-hex",
        data.settings.accentColor
      );
      notify("success", "Settings saved and live on storefront!");
    } catch {
      notify("error", "Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  };

  // Sections CRUD
  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSection.name.trim()) return;
    const res = await fetch("/api/cpanel/sections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newSection),
    });
    const data = await res.json();
    if (!res.ok) {
      notify("error", data?.error || "Failed to add section.");
      return;
    }
    setNewSection({ name: "", description: "", icon: "Package" });
    notify("success", `Section "${data.section.name}" created.`);
    loadAllAdminData();
  };

  const handleUpdateSection = async (
    sec: StoreSectionData,
    overrides?: Partial<StoreSectionData>
  ) => {
    const payload = { ...sec, ...overrides };
    const res = await fetch("/api/cpanel/sections", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      notify("error", data?.error || "Failed to update section.");
      return;
    }
    setEditingSection(null);
    notify("success", "Store section updated.");
    loadAllAdminData();
  };

  const handleMoveSection = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    const current = sections[index];
    const swap = sections[targetIndex];
    await Promise.all([
      fetch("/api/cpanel/sections", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: current.id, sortOrder: swap.sortOrder }),
      }),
      fetch("/api/cpanel/sections", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: swap.id, sortOrder: current.sortOrder }),
      }),
    ]);
    loadAllAdminData();
  };

  const handleDeleteSection = async (id: string, name: string) => {
    if (
      !confirm(
        `Delete section "${name}" and all items inside it? This cannot be undone.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/cpanel/sections?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      notify("success", `Section "${name}" deleted.`);
      loadAllAdminData();
    } else {
      notify("error", "Failed to delete section.");
    }
  };

  // Items CRUD
  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/cpanel/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newItem,
        price: Number(newItem.price),
        discountPrice: newItem.discountPrice
          ? Number(newItem.discountPrice)
          : null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify("error", data?.error || "Failed to create item.");
      return;
    }
    setNewItem((prev) => ({
      ...prev,
      title: "",
      description: "",
      price: "9.99",
      discountPrice: "",
      isFeatured: false,
    }));
    notify("success", `Item "${data.item.title}" added.`);
    loadAllAdminData();
  };

  const handleSaveEditedItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    const res = await fetch("/api/cpanel/items", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingItem),
    });
    const data = await res.json();
    if (!res.ok) {
      notify("error", data?.error || "Failed to update item.");
      return;
    }
    setEditingItem(null);
    notify("success", `Item "${data.item.title}" updated.`);
    loadAllAdminData();
  };

  const handleDeleteItem = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}"?`)) return;
    const res = await fetch(`/api/cpanel/items?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      notify("success", `Item "${title}" deleted.`);
      loadAllAdminData();
    } else {
      notify("error", "Failed to delete item.");
    }
  };

  // Custom Homepage Sections CRUD
  const handleCreateCustomSection = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/cpanel/custom-sections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newCustom),
    });
    const data = await res.json();
    if (!res.ok) {
      notify("error", data?.error || "Failed to add custom section.");
      return;
    }
    setNewCustom({
      title: "",
      subtitle: "",
      body: "",
      badgeText: "",
      buttonText: "",
      buttonUrl: "",
      imageUrl: "",
      placement: "after_store",
    });
    notify("success", "Custom homepage section added.");
    loadAllAdminData();
  };

  const handleUpdateCustomSection = async (
    cs: CustomSectionData,
    overrides?: Partial<CustomSectionData>
  ) => {
    const res = await fetch("/api/cpanel/custom-sections", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...cs, ...overrides }),
    });
    if (res.ok) {
      setEditingCustom(null);
      notify("success", "Custom section updated.");
      loadAllAdminData();
    } else {
      notify("error", "Failed to update custom section.");
    }
  };

  const handleDeleteCustomSection = async (id: string) => {
    if (!confirm("Delete this custom section?")) return;
    const res = await fetch(
      `/api/cpanel/custom-sections?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      notify("success", "Custom section deleted.");
      loadAllAdminData();
    }
  };

  // Notification Emails CRUD
  const handleAddEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/cpanel/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newEmail),
    });
    const data = await res.json();
    if (!res.ok) {
      notify("error", data?.error || "Failed to add email.");
      return;
    }
    setNewEmail({ email: "", label: "Staff Alert" });
    notify("success", `Added ${data.email.email} to order notifications.`);
    loadAllAdminData();
  };

  const handleToggleEmail = async (em: NotificationEmailData) => {
    const res = await fetch("/api/cpanel/emails", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: em.id, isActive: !em.isActive }),
    });
    if (res.ok) {
      loadAllAdminData();
    }
  };

  const handleTestEmail = async (em: NotificationEmailData) => {
    setTestingEmailId(em.id);
    try {
      const res = await fetch("/api/cpanel/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test", email: em.email }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("error", data?.error || "Test email failed.");
      } else {
        notify("success", `Test email sent to ${em.email}!`);
      }
    } finally {
      setTestingEmailId(null);
    }
  };

  const handleDeleteEmail = async (id: string) => {
    const res = await fetch(`/api/cpanel/emails?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      notify("success", "Email removed.");
      loadAllAdminData();
    }
  };

  // Orders Manager
  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    const res = await fetch("/api/cpanel/orders", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: orderId, status }),
    });
    if (res.ok) {
      notify("success", `Order updated to "${status}".`);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
    } else {
      notify("error", "Failed to update order status.");
    }
  };

  const handleDeleteOrder = async (orderId: string, orderCode: string) => {
    if (!confirm(`Delete order ${orderCode}?`)) return;
    const res = await fetch(
      `/api/cpanel/orders?id=${encodeURIComponent(orderId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      notify("success", `Order ${orderCode} deleted.`);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
    }
  };

  const filteredItems = useMemo(() => {
    if (itemFilterSection === "all") return items;
    return items.filter((it) => it.sectionId === itemFilterSection);
  }, [items, itemFilterSection]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((ord) => {
      const statusOk =
        orderStatusFilter === "all" || ord.status === orderStatusFilter;
      if (!statusOk) return false;
      if (!q) return true;
      return (
        ord.orderCode.toLowerCase().includes(q) ||
        ord.username.toLowerCase().includes(q) ||
        ord.transactionId.toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  if (!authenticated) {
    return <CPanelLogin onSuccess={() => setAuthenticated(true)} />;
  }

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: "branding", label: "Site & Branding", icon: <Palette className="h-4 w-4" /> },
    { id: "content", label: "Content & Text", icon: <FileText className="h-4 w-4" /> },
    { id: "sections", label: "Store Sections", icon: <FolderKanban className="h-4 w-4" /> },
    { id: "items", label: "Store Items", icon: <Package className="h-4 w-4" /> },
    { id: "payment", label: "Payment & QR", icon: <QrCode className="h-4 w-4" /> },
    { id: "emails", label: "Notification Emails", icon: <Mail className="h-4 w-4" /> },
    { id: "orders", label: `Orders (${orders.length})`, icon: <ShoppingBag className="h-4 w-4" /> },
  ];

  const statusBadgeClass = (status: string) => {
    switch (status) {
      case "Delivered":
        return "bg-emerald-500/20 text-emerald-600 ring-emerald-500/30";
      case "Verified":
        return "bg-sky-500/20 text-sky-600 ring-sky-500/30";
      case "Rejected":
        return "bg-rose-500/20 text-rose-600 ring-rose-500/30";
      default:
        return "bg-amber-500/20 text-amber-700 ring-amber-500/30";
    }
  };

  return (
    <div className="min-h-screen bg-surface-950 text-ink-800">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-pink-200 bg-surface-950/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            {settings?.logoUrl && (
              <img
                src={settings.logoUrl}
                alt="Logo"
                className="h-9 w-9 rounded-xl border border-pink-200 bg-surface-900 object-contain p-1"
              />
            )}
            <div>
              <div className="font-display text-lg font-bold text-ink-900">
                {settings?.siteName || "Server Store"} — Admin CPanel
              </div>
              <div className="text-[11px] text-ink-600">
                Full real-time storefront &amp; order control
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200 bg-pink-50 px-3.5 py-2 text-xs font-semibold text-ink-800 transition hover:bg-pink-100 hover:text-ink-900"
            >
              <span>View Storefront</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              Lock CPanel
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl border border-pink-300 bg-surface-900 px-4 py-3 text-sm font-semibold shadow-2xl">
          {toast.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <AlertCircle className="h-5 w-5 text-rose-600" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Tabs Navigation */}
        <div className="mb-8 flex gap-2 overflow-x-auto pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === tab.id
                  ? "bg-accent text-white shadow-lg"
                  : "border border-pink-200 bg-surface-900/80 text-ink-700 hover:border-pink-300 hover:text-ink-900"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {loading && !settings ? (
          <div className="glass-panel rounded-2xl p-12 text-center text-sm text-ink-600">
            Loading CPanel configuration...
          </div>
        ) : (
          <>
            {/* TAB 1: SITE & BRANDING */}
            {activeTab === "branding" && settings && (
              <form
                onSubmit={handleSaveSettings}
                className="glass-panel space-y-6 rounded-2xl p-6 sm:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-pink-200 pb-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-ink-900">
                      Site &amp; Branding Settings
                    </h2>
                    <p className="text-xs text-ink-600">
                      Configure server identity, images, IP addresses, Discord,
                      and theme colors.
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? "Saving..." : "Save Branding"}
                  </button>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Site / Server Name
                    </label>
                    <input
                      type="text"
                      value={settings.siteName}
                      onChange={(e) =>
                        setSettings({ ...settings, siteName: e.target.value })
                      }
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Currency Symbol
                    </label>
                    <input
                      type="text"
                      value={settings.currencySymbol}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          currencySymbol: e.target.value,
                        })
                      }
                      placeholder="$ or ₹ or €"
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <ImageUploadField
                    label="Server Logo"
                    value={settings.logoUrl}
                    onChange={(url) =>
                      setSettings({ ...settings, logoUrl: url })
                    }
                  />
                  <ImageUploadField
                    label="Hero Background Banner"
                    value={settings.heroBannerUrl}
                    onChange={(url) =>
                      setSettings({ ...settings, heroBannerUrl: url })
                    }
                    previewClass="h-14 w-24"
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Java Server IP
                    </label>
                    <input
                      type="text"
                      value={settings.serverIp}
                      onChange={(e) =>
                        setSettings({ ...settings, serverIp: e.target.value })
                      }
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Java Port
                    </label>
                    <input
                      type="text"
                      value={settings.javaPort}
                      onChange={(e) =>
                        setSettings({ ...settings, javaPort: e.target.value })
                      }
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Bedrock IP
                    </label>
                    <input
                      type="text"
                      value={settings.bedrockIp}
                      onChange={(e) =>
                        setSettings({ ...settings, bedrockIp: e.target.value })
                      }
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Bedrock Port
                    </label>
                    <input
                      type="text"
                      value={settings.bedrockPort}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          bedrockPort: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Discord Invite URL
                    </label>
                    <input
                      type="url"
                      value={settings.discordUrl}
                      onChange={(e) =>
                        setSettings({ ...settings, discordUrl: e.target.value })
                      }
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Theme Accent Color
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="color"
                        value={settings.accentColor}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            accentColor: e.target.value,
                          })
                        }
                        className="h-10 w-12 cursor-pointer rounded-xl border border-pink-200 bg-surface-950 p-1"
                      />
                      <input
                        type="text"
                        value={settings.accentColor}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            accentColor: e.target.value,
                          })
                        }
                        className="w-32 rounded-xl border border-pink-200 bg-surface-950 px-3 py-2 font-mono text-sm text-ink-900 outline-none focus:border-accent"
                      />
                      <div className="flex items-center gap-1.5">
                        {ACCENT_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() =>
                              setSettings({ ...settings, accentColor: hex })
                            }
                            style={{ backgroundColor: hex }}
                            className="h-6 w-6 rounded-full ring-2 ring-pink-300 transition hover:scale-110"
                            aria-label={`Select color ${hex}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </form>
            )}

            {/* TAB 2: CONTENT & TEXT EDITOR */}
            {activeTab === "content" && settings && (
              <div className="space-y-8">
                <form
                  onSubmit={handleSaveSettings}
                  className="glass-panel space-y-6 rounded-2xl p-6 sm:p-8"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-pink-200 pb-4">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-ink-900">
                        Word-by-Word Content &amp; Text Editor
                      </h2>
                      <p className="text-xs text-ink-600">
                        Edit announcement bar, hero copy, navbar labels,
                        featured heading, and footer text.
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-bold text-white transition hover:brightness-110"
                    >
                      <Save className="h-4 w-4" />
                      {saving ? "Saving..." : "Save All Texts"}
                    </button>
                  </div>

                  {/* Announcement Bar */}
                  <div className="space-y-3 rounded-2xl border border-pink-200 bg-surface-950/60 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-accent">
                        Top Announcement Bar
                      </span>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-700">
                        <input
                          type="checkbox"
                          checked={settings.announcementEnabled}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              announcementEnabled: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-pink-500"
                        />
                        Enabled
                      </label>
                    </div>
                    <div className="grid gap-3 md:grid-cols-3">
                      <input
                        type="text"
                        value={settings.announcementBadge}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            announcementBadge: e.target.value,
                          })
                        }
                        placeholder="Badge (e.g. SEASON 4 LIVE)"
                        className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                      />
                      <input
                        type="text"
                        value={settings.announcementText}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            announcementText: e.target.value,
                          })
                        }
                        placeholder="Announcement message"
                        className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent md:col-span-2"
                      />
                    </div>
                  </div>

                  {/* Hero Texts */}
                  <div className="space-y-3 rounded-2xl border border-pink-200 bg-surface-950/60 p-4">
                    <span className="block text-xs font-bold uppercase tracking-wider text-accent">
                      Hero Banner Copy
                    </span>
                    <div className="grid gap-3 md:grid-cols-3">
                      <input
                        type="text"
                        value={settings.heroBadge}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            heroBadge: e.target.value,
                          })
                        }
                        placeholder="Hero Badge"
                        className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                      />
                      <input
                        type="text"
                        value={settings.heroTitle}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            heroTitle: e.target.value,
                          })
                        }
                        placeholder="Hero Main Title"
                        className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                      />
                      <input
                        type="text"
                        value={settings.heroCtaText}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            heroCtaText: e.target.value,
                          })
                        }
                        placeholder="CTA Button Text"
                        className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={settings.heroSubtitle}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          heroSubtitle: e.target.value,
                        })
                      }
                      placeholder="Hero Subtitle"
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>

                  {/* Navbar & Featured Labels */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-600">
                        Navbar Store Label
                      </label>
                      <input
                        type="text"
                        value={settings.navStoreLabel}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            navStoreLabel: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3 py-2 text-sm text-ink-900 outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-600">
                        Navbar Discord Label
                      </label>
                      <input
                        type="text"
                        value={settings.navDiscordLabel}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            navDiscordLabel: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3 py-2 text-sm text-ink-900 outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-600">
                        Navbar Login Label
                      </label>
                      <input
                        type="text"
                        value={settings.navLoginLabel}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            navLoginLabel: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3 py-2 text-sm text-ink-900 outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-600">
                        Navbar Cart Label
                      </label>
                      <input
                        type="text"
                        value={settings.navCartLabel}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            navCartLabel: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3 py-2 text-sm text-ink-900 outline-none focus:border-accent"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-600">
                        Featured Section Title
                      </label>
                      <input
                        type="text"
                        value={settings.featuredSectionTitle}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            featuredSectionTitle: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-600">
                        Featured Section Subtitle
                      </label>
                      <input
                        type="text"
                        value={settings.featuredSectionSubtitle}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            featuredSectionSubtitle: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-600">
                        Footer Copyright Text
                      </label>
                      <input
                        type="text"
                        value={settings.footerText}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            footerText: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-600">
                        Footer Disclaimer
                      </label>
                      <input
                        type="text"
                        value={settings.footerDisclaimer}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            footerDisclaimer: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                      />
                    </div>
                  </div>
                </form>

                {/* Custom Homepage Sections Manager */}
                <div className="glass-panel space-y-6 rounded-2xl p-6 sm:p-8">
                  <div>
                    <h3 className="font-display text-xl font-bold text-ink-900">
                      Custom Homepage Banner &amp; Text Sections
                    </h3>
                    <p className="text-xs text-ink-600">
                      Add, edit, toggle, or remove custom promo/support blocks on
                      the homepage.
                    </p>
                  </div>

                  <form
                    onSubmit={handleCreateCustomSection}
                    className="grid gap-3 rounded-2xl border border-pink-200 bg-surface-950/70 p-4 md:grid-cols-2"
                  >
                    <input
                      type="text"
                      required
                      value={newCustom.title}
                      onChange={(e) =>
                        setNewCustom({ ...newCustom, title: e.target.value })
                      }
                      placeholder="Section Title *"
                      className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                    <input
                      type="text"
                      value={newCustom.subtitle}
                      onChange={(e) =>
                        setNewCustom({ ...newCustom, subtitle: e.target.value })
                      }
                      placeholder="Subtitle"
                      className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                    <input
                      type="text"
                      value={newCustom.badgeText}
                      onChange={(e) =>
                        setNewCustom({
                          ...newCustom,
                          badgeText: e.target.value,
                        })
                      }
                      placeholder="Badge (e.g. EVENT)"
                      className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                    <select
                      value={newCustom.placement}
                      onChange={(e) =>
                        setNewCustom({
                          ...newCustom,
                          placement: e.target.value,
                        })
                      }
                      className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    >
                      <option value="before_store">Show Above Store</option>
                      <option value="after_store">Show Below Store</option>
                    </select>
                    <textarea
                      rows={2}
                      value={newCustom.body}
                      onChange={(e) =>
                        setNewCustom({ ...newCustom, body: e.target.value })
                      }
                      placeholder="Body text..."
                      className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent md:col-span-2"
                    />
                    <input
                      type="text"
                      value={newCustom.buttonText}
                      onChange={(e) =>
                        setNewCustom({
                          ...newCustom,
                          buttonText: e.target.value,
                        })
                      }
                      placeholder="Button Text (optional)"
                      className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                    <input
                      type="text"
                      value={newCustom.buttonUrl}
                      onChange={(e) =>
                        setNewCustom({
                          ...newCustom,
                          buttonUrl: e.target.value,
                        })
                      }
                      placeholder="Button URL (optional)"
                      className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                    <div className="md:col-span-2">
                      <ImageUploadField
                        label="Optional Section Image"
                        value={newCustom.imageUrl}
                        onChange={(url) =>
                          setNewCustom({ ...newCustom, imageUrl: url })
                        }
                        placeholder="Optional image URL or upload"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-bold text-white transition hover:brightness-110"
                      >
                        <Plus className="h-4 w-4" />
                        Add Custom Section
                      </button>
                    </div>
                  </form>

                  <div className="space-y-3">
                    {customSections.map((cs) => (
                      <div
                        key={cs.id}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-pink-200 bg-surface-950/60 p-4 sm:flex-row sm:items-center"
                      >
                        {editingCustom?.id === cs.id ? (
                          <div className="w-full space-y-3">
                            <div className="grid gap-3 sm:grid-cols-2">
                              <input
                                type="text"
                                value={editingCustom.title}
                                onChange={(e) =>
                                  setEditingCustom({
                                    ...editingCustom,
                                    title: e.target.value,
                                  })
                                }
                                className="rounded-xl border border-pink-200 bg-surface-900 px-3 py-2 text-sm text-ink-900"
                              />
                              <input
                                type="text"
                                value={editingCustom.subtitle}
                                onChange={(e) =>
                                  setEditingCustom({
                                    ...editingCustom,
                                    subtitle: e.target.value,
                                  })
                                }
                                className="rounded-xl border border-pink-200 bg-surface-900 px-3 py-2 text-sm text-ink-900"
                              />
                              <input
                                type="text"
                                value={editingCustom.buttonText}
                                onChange={(e) =>
                                  setEditingCustom({
                                    ...editingCustom,
                                    buttonText: e.target.value,
                                  })
                                }
                                placeholder="Button text"
                                className="rounded-xl border border-pink-200 bg-surface-900 px-3 py-2 text-sm text-ink-900"
                              />
                              <input
                                type="text"
                                value={editingCustom.buttonUrl}
                                onChange={(e) =>
                                  setEditingCustom({
                                    ...editingCustom,
                                    buttonUrl: e.target.value,
                                  })
                                }
                                placeholder="Button URL"
                                className="rounded-xl border border-pink-200 bg-surface-900 px-3 py-2 text-sm text-ink-900"
                              />
                            </div>
                            <textarea
                              rows={2}
                              value={editingCustom.body}
                              onChange={(e) =>
                                setEditingCustom({
                                  ...editingCustom,
                                  body: e.target.value,
                                })
                              }
                              className="w-full rounded-xl border border-pink-200 bg-surface-900 px-3 py-2 text-sm text-ink-900"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateCustomSection(editingCustom)
                                }
                                className="rounded-xl bg-accent px-4 py-2 text-xs font-bold text-white"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCustom(null)}
                                className="rounded-xl border border-pink-200 px-4 py-2 text-xs font-semibold text-ink-700"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-ink-900">
                                  {cs.title}
                                </span>
                                <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-bold uppercase text-ink-700">
                                  {cs.placement === "before_store"
                                    ? "Above Store"
                                    : "Below Store"}
                                </span>
                                {!cs.isVisible && (
                                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                                    Hidden
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 truncate text-xs text-ink-600">
                                {cs.body || cs.subtitle}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateCustomSection(cs, {
                                    isVisible: !cs.isVisible,
                                  })
                                }
                                className="rounded-lg border border-pink-200 p-2 text-ink-700 hover:text-ink-900"
                                title="Toggle visibility"
                              >
                                {cs.isVisible ? (
                                  <Eye className="h-4 w-4" />
                                ) : (
                                  <EyeOff className="h-4 w-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCustom(cs)}
                                className="rounded-lg border border-pink-200 p-2 text-ink-700 hover:text-ink-900"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCustomSection(cs.id)}
                                className="rounded-lg border border-rose-500/30 p-2 text-rose-600 hover:bg-rose-500/15"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: STORE SECTIONS (CATEGORIES) */}
            {activeTab === "sections" && (
              <div className="glass-panel space-y-6 rounded-2xl p-6 sm:p-8">
                <div>
                  <h2 className="font-display text-2xl font-bold text-ink-900">
                    Store Sections (Categories)
                  </h2>
                  <p className="text-xs text-ink-600">
                    Create, rename, reorder, hide/show, or delete store
                    categories.
                  </p>
                </div>

                <form
                  onSubmit={handleCreateSection}
                  className="grid gap-3 rounded-2xl border border-pink-200 bg-surface-950/70 p-4 md:grid-cols-4"
                >
                  <input
                    type="text"
                    required
                    value={newSection.name}
                    onChange={(e) =>
                      setNewSection({ ...newSection, name: e.target.value })
                    }
                    placeholder="Section Name (e.g. Ranks)"
                    className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                  />
                  <input
                    type="text"
                    value={newSection.description}
                    onChange={(e) =>
                      setNewSection({
                        ...newSection,
                        description: e.target.value,
                      })
                    }
                    placeholder="Short description"
                    className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent md:col-span-2"
                  />
                  <div className="flex gap-2">
                    <select
                      value={newSection.icon}
                      onChange={(e) =>
                        setNewSection({ ...newSection, icon: e.target.value })
                      }
                      className="flex-1 rounded-xl border border-pink-200 bg-surface-950 px-3 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    >
                      {AVAILABLE_SECTION_ICONS.map((ic) => (
                        <option key={ic} value={ic}>
                          {ic}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-white"
                    >
                      <Plus className="h-4 w-4" />
                      Add
                    </button>
                  </div>
                </form>

                <div className="space-y-3">
                  {sections.map((sec, idx) => (
                    <div
                      key={sec.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-pink-200 bg-surface-950/60 p-4 sm:flex-row sm:items-center"
                    >
                      {editingSection?.id === sec.id ? (
                        <div className="grid w-full gap-3 sm:grid-cols-4">
                          <input
                            type="text"
                            value={editingSection.name}
                            onChange={(e) =>
                              setEditingSection({
                                ...editingSection,
                                name: e.target.value,
                              })
                            }
                            className="rounded-xl border border-pink-200 bg-surface-900 px-3 py-2 text-sm text-ink-900"
                          />
                          <input
                            type="text"
                            value={editingSection.description}
                            onChange={(e) =>
                              setEditingSection({
                                ...editingSection,
                                description: e.target.value,
                              })
                            }
                            className="rounded-xl border border-pink-200 bg-surface-900 px-3 py-2 text-sm text-ink-900 sm:col-span-2"
                          />
                          <div className="flex gap-2">
                            <select
                              value={editingSection.icon}
                              onChange={(e) =>
                                setEditingSection({
                                  ...editingSection,
                                  icon: e.target.value,
                                })
                              }
                              className="flex-1 rounded-xl border border-pink-200 bg-surface-900 px-2 py-2 text-xs text-ink-900"
                            >
                              {AVAILABLE_SECTION_ICONS.map((ic) => (
                                <option key={ic} value={ic}>
                                  {ic}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => handleUpdateSection(editingSection)}
                              className="rounded-xl bg-accent px-3 py-2 text-xs font-bold text-white"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSection(null)}
                              className="rounded-xl border border-pink-200 px-2.5 py-2 text-xs text-ink-700"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-3.5">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
                              <SectionIcon name={sec.icon} className="h-5 w-5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-ink-900">
                                  {sec.name}
                                </span>
                                <span className="text-xs text-ink-500">
                                  ({sec.items.length} items)
                                </span>
                                {!sec.isVisible && (
                                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                                    Hidden
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-ink-600">
                                {sec.description}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveSection(idx, -1)}
                              className="rounded-lg border border-pink-200 p-2 text-ink-700 disabled:opacity-30"
                              title="Move up"
                            >
                              <ArrowUp className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === sections.length - 1}
                              onClick={() => handleMoveSection(idx, 1)}
                              className="rounded-lg border border-pink-200 p-2 text-ink-700 disabled:opacity-30"
                              title="Move down"
                            >
                              <ArrowDown className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateSection(sec, {
                                  isVisible: !sec.isVisible,
                                })
                              }
                              className="rounded-lg border border-pink-200 p-2 text-ink-700 hover:text-ink-900"
                              title="Show/Hide section"
                            >
                              {sec.isVisible ? (
                                <Eye className="h-4 w-4" />
                              ) : (
                                <EyeOff className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSection(sec)}
                              className="rounded-lg border border-pink-200 p-2 text-ink-700 hover:text-ink-900"
                              title="Edit section"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteSection(sec.id, sec.name)
                              }
                              className="rounded-lg border border-rose-500/30 p-2 text-rose-600 hover:bg-rose-500/15"
                              title="Delete section"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: STORE ITEMS */}
            {activeTab === "items" && (
              <div className="space-y-8">
                {/* Add Item Form */}
                <form
                  onSubmit={handleCreateItem}
                  className="glass-panel space-y-4 rounded-2xl p-6 sm:p-8"
                >
                  <h2 className="font-display text-2xl font-bold text-ink-900">
                    Add New Store Item
                  </h2>
                  <div className="grid gap-4 md:grid-cols-4">
                    <input
                      type="text"
                      required
                      value={newItem.title}
                      onChange={(e) =>
                        setNewItem({ ...newItem, title: e.target.value })
                      }
                      placeholder="Item Name / Title *"
                      className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                    <select
                      required
                      value={newItem.sectionId}
                      onChange={(e) =>
                        setNewItem({ ...newItem, sectionId: e.target.value })
                      }
                      className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    >
                      {sections.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={newItem.price}
                      onChange={(e) =>
                        setNewItem({ ...newItem, price: e.target.value })
                      }
                      placeholder="Price"
                      className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={newItem.discountPrice}
                      onChange={(e) =>
                        setNewItem({
                          ...newItem,
                          discountPrice: e.target.value,
                        })
                      }
                      placeholder="Discount Price (optional)"
                      className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>

                  <textarea
                    rows={3}
                    value={newItem.description}
                    onChange={(e) =>
                      setNewItem({ ...newItem, description: e.target.value })
                    }
                    placeholder="Item description / perks (one perk per line)..."
                    className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                  />

                  <ImageUploadField
                    label="Item Image"
                    value={newItem.imageUrl}
                    onChange={(url) =>
                      setNewItem({ ...newItem, imageUrl: url })
                    }
                  />

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <div className="flex items-center gap-6">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-700">
                        <input
                          type="checkbox"
                          checked={newItem.isFeatured}
                          onChange={(e) =>
                            setNewItem({
                              ...newItem,
                              isFeatured: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-pink-500"
                        />
                        Featured on Homepage
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-700">
                        <input
                          type="checkbox"
                          checked={newItem.isVisible}
                          onChange={(e) =>
                            setNewItem({
                              ...newItem,
                              isVisible: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-pink-500"
                        />
                        Visible in Store
                      </label>
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-bold text-white transition hover:brightness-110"
                    >
                      <Plus className="h-4 w-4" />
                      Add Store Item
                    </button>
                  </div>
                </form>

                {/* Existing Items List */}
                <div className="glass-panel space-y-4 rounded-2xl p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h3 className="font-display text-xl font-bold text-ink-900">
                      Manage Existing Items ({filteredItems.length})
                    </h3>
                    <select
                      value={itemFilterSection}
                      onChange={(e) => setItemFilterSection(e.target.value)}
                      className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-accent"
                    >
                      <option value="all">All Sections</option>
                      {sections.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-3">
                    {filteredItems.map((it) => (
                      <div
                        key={it.id}
                        className="rounded-2xl border border-pink-200 bg-surface-950/60 p-4"
                      >
                        {editingItem?.id === it.id ? (
                          <form
                            onSubmit={handleSaveEditedItem}
                            className="space-y-4"
                          >
                            <div className="grid gap-3 md:grid-cols-4">
                              <input
                                type="text"
                                required
                                value={editingItem.title}
                                onChange={(e) =>
                                  setEditingItem({
                                    ...editingItem,
                                    title: e.target.value,
                                  })
                                }
                                className="rounded-xl border border-pink-200 bg-surface-900 px-3 py-2 text-sm text-ink-900"
                              />
                              <select
                                value={editingItem.sectionId}
                                onChange={(e) =>
                                  setEditingItem({
                                    ...editingItem,
                                    sectionId: e.target.value,
                                  })
                                }
                                className="rounded-xl border border-pink-200 bg-surface-900 px-3 py-2 text-sm text-ink-900"
                              >
                                {sections.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.name}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="number"
                                step="0.01"
                                required
                                value={editingItem.price}
                                onChange={(e) =>
                                  setEditingItem({
                                    ...editingItem,
                                    price: Number(e.target.value),
                                  })
                                }
                                className="rounded-xl border border-pink-200 bg-surface-900 px-3 py-2 text-sm text-ink-900"
                              />
                              <input
                                type="number"
                                step="0.01"
                                value={editingItem.discountPrice ?? ""}
                                onChange={(e) =>
                                  setEditingItem({
                                    ...editingItem,
                                    discountPrice: e.target.value
                                      ? Number(e.target.value)
                                      : null,
                                  })
                                }
                                placeholder="Discount Price"
                                className="rounded-xl border border-pink-200 bg-surface-900 px-3 py-2 text-sm text-ink-900"
                              />
                            </div>
                            <textarea
                              rows={3}
                              value={editingItem.description}
                              onChange={(e) =>
                                setEditingItem({
                                  ...editingItem,
                                  description: e.target.value,
                                })
                              }
                              className="w-full rounded-xl border border-pink-200 bg-surface-900 px-3 py-2 text-sm text-ink-900"
                            />
                            <ImageUploadField
                              label="Item Image"
                              value={editingItem.imageUrl}
                              onChange={(url) =>
                                setEditingItem({
                                  ...editingItem,
                                  imageUrl: url,
                                })
                              }
                            />
                            <div className="flex flex-wrap items-center justify-between gap-4">
                              <div className="flex items-center gap-5">
                                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-700">
                                  <input
                                    type="checkbox"
                                    checked={editingItem.isFeatured}
                                    onChange={(e) =>
                                      setEditingItem({
                                        ...editingItem,
                                        isFeatured: e.target.checked,
                                      })
                                    }
                                    className="h-4 w-4 accent-pink-500"
                                  />
                                  Featured
                                </label>
                                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-700">
                                  <input
                                    type="checkbox"
                                    checked={editingItem.isVisible}
                                    onChange={(e) =>
                                      setEditingItem({
                                        ...editingItem,
                                        isVisible: e.target.checked,
                                      })
                                    }
                                    className="h-4 w-4 accent-pink-500"
                                  />
                                  Visible
                                </label>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  type="submit"
                                  className="rounded-xl bg-accent px-4 py-2 text-xs font-bold text-white"
                                >
                                  Save Item
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingItem(null)}
                                  className="rounded-xl border border-pink-200 px-4 py-2 text-xs text-ink-700"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          </form>
                        ) : (
                          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-4">
                              <img
                                src={it.imageUrl}
                                alt={it.title}
                                className="h-12 w-12 rounded-xl border border-pink-200 bg-surface-900 object-contain p-1"
                              />
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-ink-900">
                                    {it.title}
                                  </span>
                                  <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-semibold text-ink-700">
                                    {it.section?.name || "Section"}
                                  </span>
                                  {it.isFeatured && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent">
                                      <Sparkles className="h-2.5 w-2.5" />
                                      Featured
                                    </span>
                                  )}
                                  {!it.isVisible && (
                                    <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                                      Hidden
                                    </span>
                                  )}
                                </div>
                                <div className="mt-0.5 text-xs text-ink-600">
                                  <span className="font-bold text-accent">
                                    {formatMoney(
                                      it.discountPrice ?? it.price,
                                      settings?.currencySymbol || "$"
                                    )}
                                  </span>
                                  {it.discountPrice !== null &&
                                    it.discountPrice < it.price && (
                                      <span className="ml-2 line-through">
                                        {formatMoney(
                                          it.price,
                                          settings?.currencySymbol || "$"
                                        )}
                                      </span>
                                    )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingItem(it)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-pink-200 px-3 py-1.5 text-xs font-semibold text-ink-800 hover:bg-pink-50"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(it.id, it.title)}
                                className="rounded-lg border border-rose-500/30 p-2 text-rose-600 hover:bg-rose-500/15"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: PAYMENT & QR SETTINGS */}
            {activeTab === "payment" && settings && (
              <form
                onSubmit={handleSaveSettings}
                className="glass-panel space-y-6 rounded-2xl p-6 sm:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-pink-200 pb-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-ink-900">
                      Payment QR Code &amp; Checkout Instructions
                    </h2>
                    <p className="text-xs text-ink-600">
                      Upload your payment QR image and customize the /checkout
                      instructions and Discord ticket URL.
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-bold text-white transition hover:brightness-110"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? "Saving..." : "Save Payment Settings"}
                  </button>
                </div>

                <ImageUploadField
                  label="Payment QR Code Image"
                  value={settings.qrCodeUrl}
                  onChange={(url) =>
                    setSettings({ ...settings, qrCodeUrl: url })
                  }
                  previewClass="h-24 w-24"
                />

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Payee / Receiver Label
                    </label>
                    <input
                      type="text"
                      value={settings.paymentReceiverLabel}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          paymentReceiverLabel: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Discord Support Ticket URL
                    </label>
                    <input
                      type="url"
                      value={settings.discordTicketUrl}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          discordTicketUrl: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Checkout Title
                    </label>
                    <input
                      type="text"
                      value={settings.checkoutTitle}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          checkoutTitle: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Checkout Subtitle
                    </label>
                    <input
                      type="text"
                      value={settings.checkoutSubtitle}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          checkoutSubtitle: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Instruction 1 (QR &amp; UTR)
                    </label>
                    <input
                      type="text"
                      value={settings.checkoutInstruction1}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          checkoutInstruction1: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Instruction 2 (Mandatory Online &amp; 15-20m Delivery)
                    </label>
                    <textarea
                      rows={2}
                      value={settings.checkoutInstruction2}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          checkoutInstruction2: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                      Instruction 3 (Discord Help)
                    </label>
                    <input
                      type="text"
                      value={settings.checkoutInstruction3}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          checkoutInstruction3: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                    />
                  </div>
                </div>
              </form>
            )}

            {/* TAB 6: NOTIFICATION EMAILS MANAGER */}
            {activeTab === "emails" && (
              <div className="glass-panel space-y-6 rounded-2xl p-6 sm:p-8">
                <div>
                  <h2 className="font-display text-2xl font-bold text-ink-900">
                    Multi-Gmail Order Notification Manager
                  </h2>
                  <p className="text-xs text-ink-600">
                    Every active email below receives instant HTML order alerts
                    via Nodemailer when a player submits an order. Configure
                    SMTP_USER and SMTP_PASS in your <code>.env</code> file.
                  </p>
                </div>

                <form
                  onSubmit={handleAddEmail}
                  className="grid gap-3 rounded-2xl border border-pink-200 bg-surface-950/70 p-4 md:grid-cols-3"
                >
                  <input
                    type="email"
                    required
                    value={newEmail.email}
                    onChange={(e) =>
                      setNewEmail({ ...newEmail, email: e.target.value })
                    }
                    placeholder="owner@gmail.com"
                    className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                  />
                  <input
                    type="text"
                    value={newEmail.label}
                    onChange={(e) =>
                      setNewEmail({ ...newEmail, label: e.target.value })
                    }
                    placeholder="Label (e.g. Owner / Co-Owner)"
                    className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-bold text-white transition hover:brightness-110"
                  >
                    <Plus className="h-4 w-4" />
                    Add Notification Gmail
                  </button>
                </form>

                {emails.length === 0 ? (
                  <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-6 text-center text-xs text-amber-700">
                    No notification emails configured yet. Add one or more Gmail
                    addresses above to receive instant order alerts.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {emails.map((em) => (
                      <div
                        key={em.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-pink-200 bg-surface-950/60 p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-ink-900">
                              {em.email}
                            </span>
                            <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[10px] font-semibold text-ink-700">
                              {em.label}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                em.isActive
                                  ? "bg-emerald-500/20 text-emerald-600"
                                  : "bg-pink-100 text-ink-600"
                              }`}
                            >
                              {em.isActive ? "Active" : "Paused"}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={testingEmailId === em.id}
                            onClick={() => handleTestEmail(em)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-pink-200 px-3 py-1.5 text-xs font-semibold text-ink-800 hover:border-accent/50 hover:text-ink-900 disabled:opacity-50"
                          >
                            <Send className="h-3.5 w-3.5 text-accent" />
                            {testingEmailId === em.id
                              ? "Sending..."
                              : "Send Test"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleEmail(em)}
                            className="rounded-lg border border-pink-200 px-3 py-1.5 text-xs font-semibold text-ink-700 hover:text-ink-900"
                          >
                            {em.isActive ? "Pause" : "Enable"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteEmail(em.id)}
                            className="rounded-lg border border-rose-500/30 p-2 text-rose-600 hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 7: ORDERS MANAGER */}
            {activeTab === "orders" && (
              <div className="glass-panel space-y-6 rounded-2xl p-6 sm:p-8">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-ink-900">
                      Orders Manager
                    </h2>
                    <p className="text-xs text-ink-600">
                      Verify submitted UTR / Transaction IDs, inspect screenshots,
                      and update delivery status.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={loadAllAdminData}
                    className="inline-flex items-center gap-2 rounded-xl border border-pink-200 bg-pink-50 px-4 py-2 text-xs font-semibold text-ink-800 hover:bg-pink-100"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh Orders
                  </button>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search by Order ID, Username, or UTR..."
                      className="w-full rounded-xl border border-pink-200 bg-surface-950 py-2.5 pl-10 pr-4 text-sm text-ink-900 placeholder-ink-400 outline-none focus:border-accent"
                    />
                  </div>
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="rounded-xl border border-pink-200 bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-accent"
                  >
                    <option value="all">All Statuses</option>
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredOrders.length === 0 ? (
                  <div className="rounded-2xl border border-pink-200 bg-surface-950/60 p-10 text-center text-sm text-ink-600">
                    No matching orders found.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="rounded-2xl border border-pink-200 bg-surface-950/75 p-5"
                      >
                        <div className="flex flex-col justify-between gap-4 border-b border-pink-200 pb-4 lg:flex-row lg:items-center">
                          <div className="flex items-center gap-3.5">
                            <PlayerAvatar username={ord.username} size={44} />
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-sm font-bold text-accent">
                                  {ord.orderCode}
                                </span>
                                <span className="font-semibold text-ink-900">
                                  {ord.username}
                                </span>
                                <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-semibold text-ink-700">
                                  {ord.edition}
                                </span>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${statusBadgeClass(
                                    ord.status
                                  )}`}
                                >
                                  {ord.status}
                                </span>
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-600">
                                <span>
                                  UTR:{" "}
                                  <strong className="font-mono text-ink-800">
                                    {ord.transactionId}
                                  </strong>
                                </span>
                                <span>•</span>
                                <span>
                                  {new Date(ord.createdAt).toLocaleString()}
                                </span>
                                <span>•</span>
                                <span
                                  className={
                                    ord.emailSent
                                      ? "text-emerald-600"
                                      : "text-amber-600"
                                  }
                                  title={ord.emailError || undefined}
                                >
                                  {ord.emailSent
                                    ? "Email Alert Sent"
                                    : `Email Pending/Skipped${
                                        ord.emailError
                                          ? ` (${ord.emailError})`
                                          : ""
                                      }`}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            <div className="mr-2 font-display text-2xl font-bold text-emerald-600">
                              {formatMoney(ord.totalAmount, ord.currencySymbol)}
                            </div>
                            {ord.screenshotUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewScreenshot(ord.screenshotUrl)
                                }
                                className="inline-flex items-center gap-1.5 rounded-xl border border-pink-300 bg-pink-50 px-3 py-2 text-xs font-semibold text-ink-800 hover:bg-pink-100"
                              >
                                <Eye className="h-3.5 w-3.5 text-accent" />
                                Receipt
                              </button>
                            )}
                            <select
                              value={ord.status}
                              onChange={(e) =>
                                handleUpdateOrderStatus(ord.id, e.target.value)
                              }
                              className="rounded-xl border border-pink-300 bg-surface-900 px-3 py-2 text-xs font-bold text-ink-900 outline-none focus:border-accent"
                            >
                              {ORDER_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteOrder(ord.id, ord.orderCode)
                              }
                              className="rounded-xl border border-rose-500/30 p-2 text-rose-600 hover:bg-rose-500/15"
                              title="Delete order"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {ord.items.map((line) => (
                            <span
                              key={line.id}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-pink-200 bg-surface-900 px-3 py-1.5 text-xs text-ink-800"
                            >
                              <span className="font-semibold">
                                {line.itemTitle}
                              </span>
                              <span className="text-ink-600">
                                × {line.quantity}
                              </span>
                              <span className="text-accent">
                                (
                                {formatMoney(
                                  line.lineTotal,
                                  ord.currencySymbol
                                )}
                                )
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Screenshot Preview Lightbox */}
      {previewScreenshot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-4 backdrop-blur-sm"
          onClick={() => setPreviewScreenshot(null)}
        >
          <div
            className="glass-panel relative max-h-[90vh] max-w-2xl overflow-hidden rounded-2xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewScreenshot(null)}
              className="absolute right-3 top-3 rounded-lg bg-white/90 p-1.5 text-ink-900 hover:bg-white"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={previewScreenshot}
              alt="Payment Screenshot"
              className="max-h-[80vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
