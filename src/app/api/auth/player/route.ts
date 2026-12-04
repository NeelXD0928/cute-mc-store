import { NextRequest, NextResponse } from "next/server";
import {
  getPlayerSessionFromCookie,
  PLAYER_COOKIE_NAME,
} from "@/lib/auth";
import { validateMinecraftUsername } from "@/lib/validation";
import type { MinecraftEdition } from "@/lib/types";

export async function GET() {
  const player = getPlayerSessionFromCookie();
  return NextResponse.json({ player });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawUsername = typeof body?.username === "string" ? body.username : "";
    const validation = validateMinecraftUsername(rawUsername);

    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error || "Invalid Minecraft username." },
        { status: 400 }
      );
    }

    const edition: MinecraftEdition =
      body?.edition === "Bedrock" ? "Bedrock" : "Java";

    const player = {
      username: validation.username,
      edition,
    };

    const res = NextResponse.json({ player });
    res.cookies.set(PLAYER_COOKIE_NAME, JSON.stringify(player), {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ player: null });
  res.cookies.set(PLAYER_COOKIE_NAME, "", {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
