import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureDatabaseSeeded } from "@/lib/seed";

const ALLOWED_STRING_FIELDS = [
  "siteName",
  "logoUrl",
  "heroBannerUrl",
  "serverIp",
  "javaPort",
  "bedrockIp",
  "bedrockPort",
  "discordUrl",
  "currencySymbol",
  "accentColor",
  "announcementBadge",
  "announcementText",
  "heroBadge",
  "heroTitle",
  "heroSubtitle",
  "heroCtaText",
  "navStoreLabel",
  "navDiscordLabel",
  "navLoginLabel",
  "navCartLabel",
  "featuredSectionTitle",
  "featuredSectionSubtitle",
  "footerText",
  "footerDisclaimer",
  "qrCodeUrl",
  "paymentReceiverLabel",
  "checkoutTitle",
  "checkoutSubtitle",
  "checkoutInstruction1",
  "checkoutInstruction2",
  "checkoutInstruction3",
  "discordTicketUrl",
] as const;

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await ensureDatabaseSeeded();
  const settings = await prisma.siteSettings.findUnique({
    where: { id: "default" },
  });
  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureDatabaseSeeded();
    const body = await req.json();
    const data: Record<string, string | boolean> = {};

    for (const key of ALLOWED_STRING_FIELDS) {
      if (typeof body?.[key] === "string") {
        data[key] = body[key].trim();
      }
    }

    if (typeof body?.announcementEnabled === "boolean") {
      data.announcementEnabled = body.announcementEnabled;
    }

    if (
      typeof data.accentColor === "string" &&
      !/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(data.accentColor)
    ) {
      return NextResponse.json(
        { error: "Accent color must be a valid hex color (e.g. #ec4899)." },
        { status: 400 }
      );
    }

    const settings = await prisma.siteSettings.update({
      where: { id: "default" },
      data,
    });

    return NextResponse.json({ settings });
  } catch (error) {
    console.error("Failed to update settings:", error);
    return NextResponse.json(
      { error: "Failed to update site settings." },
      { status: 500 }
    );
  }
}
