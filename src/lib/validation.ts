export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function validateMinecraftUsername(raw: string): {
  valid: boolean;
  username: string;
  error?: string;
} {
  const trimmed = raw.trim();
  if (trimmed.length < 3 || trimmed.length > 20) {
    return {
      valid: false,
      username: trimmed,
      error: "Username must be between 3 and 20 characters.",
    };
  }
  if (!/^\.?[a-zA-Z0-9_ ]+$/.test(trimmed)) {
    return {
      valid: false,
      username: trimmed,
      error: "Only letters, numbers, underscores, and spaces are allowed.",
    };
  }
  return { valid: true, username: trimmed };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `section-${Date.now()}`;
}

export function hexToRgbTriplet(hex: string): string {
  const clean = hex.trim().replace("#", "");
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `${r} ${g} ${b}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `${r} ${g} ${b}`;
  }
  return "34 211 238";
}

export function formatMoney(amount: number, currencySymbol = "$"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currencySymbol}${safe.toFixed(2)}`;
}

export function getMcAvatarUrl(username: string): string {
  const clean = encodeURIComponent(username.replace(/^\./, "").trim() || "Steve");
  return `https://mc-heads.net/avatar/${clean}/128`;
}
