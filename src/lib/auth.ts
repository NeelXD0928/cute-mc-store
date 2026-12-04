import crypto from "crypto";
import { cookies } from "next/headers";
import type { MinecraftEdition, PlayerSession } from "./types";

export const ADMIN_COOKIE_NAME = "mcstore_admin_session";
export const PLAYER_COOKIE_NAME = "mcstore_player_session";

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET must be set to a random string of at least 32 characters in production."
    );
  }
  return "mcstore-local-dev-secret-change-in-production-9f8e7d6c";
}

export function getExpectedAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "hackerkimkb";
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = getExpectedAdminPassword();
  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function createAdminSessionToken(): string {
  const payload = JSON.stringify({
    role: "admin",
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  });
  const encoded = Buffer.from(payload, "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    return parsed?.role === "admin" && typeof parsed?.exp === "number" && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function isAdminAuthenticated(): boolean {
  const cookieStore = cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export function getPlayerSessionFromCookie(): PlayerSession | null {
  const cookieStore = cookies();
  const raw = cookieStore.get(PLAYER_COOKIE_NAME)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed?.username === "string" && parsed.username.trim().length >= 3) {
      const edition: MinecraftEdition =
        parsed.edition === "Bedrock" ? "Bedrock" : "Java";
      return {
        username: parsed.username.trim(),
        edition,
      };
    }
    return null;
  } catch {
    return null;
  }
}
