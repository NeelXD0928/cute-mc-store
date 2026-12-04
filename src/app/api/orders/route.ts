import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { sendOrderNotificationEmails } from "@/lib/mailer";
import { validateMinecraftUsername } from "@/lib/validation";

function isVercelBlobUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname.endsWith(".public.blob.vercel-storage.com") &&
      url.pathname.startsWith("/uploads/")
    );
  } catch {
    return false;
  }
}

interface IncomingCartLine {
  itemId: string;
  quantity: number;
}

export async function POST(req: NextRequest) {
  try {
    await ensureDatabaseSeeded();
    const body = await req.json();

    const usernameCheck = validateMinecraftUsername(
      typeof body?.username === "string" ? body.username : ""
    );
    if (!usernameCheck.valid) {
      return NextResponse.json(
        { error: usernameCheck.error || "Invalid Minecraft username." },
        { status: 400 }
      );
    }

    const edition = body?.edition === "Bedrock" ? "Bedrock" : "Java";
    const transactionId =
      typeof body?.transactionId === "string" ? body.transactionId.trim() : "";

    if (transactionId.length < 4 || transactionId.length > 100) {
      return NextResponse.json(
        { error: "Please enter a valid Transaction ID / UTR Number (4-100 characters)." },
        { status: 400 }
      );
    }

    const screenshotUrl =
      typeof body?.screenshotUrl === "string" && body.screenshotUrl.trim().length > 0
        ? body.screenshotUrl.trim()
        : null;

    if (
      screenshotUrl &&
      !screenshotUrl.startsWith("/api/uploads/") &&
      !screenshotUrl.startsWith("/uploads/") &&
      !isVercelBlobUrl(screenshotUrl)
    ) {
      return NextResponse.json(
        { error: "Invalid screenshot attachment reference." },
        { status: 400 }
      );
    }

    const rawItems: unknown[] = Array.isArray(body?.items) ? body.items : [];
    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty." },
        { status: 400 }
      );
    }

    const normalizedLines: IncomingCartLine[] = [];
    for (const entry of rawItems) {
      const obj = entry as Record<string, unknown>;
      const itemId = typeof obj?.itemId === "string" ? obj.itemId.trim() : "";
      const quantity = Number(obj?.quantity);
      if (!itemId || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        return NextResponse.json(
          { error: "Invalid item or quantity in cart." },
          { status: 400 }
        );
      }
      normalizedLines.push({ itemId, quantity });
    }

    const itemIds = Array.from(new Set(normalizedLines.map((l) => l.itemId)));
    const dbItems = await prisma.storeItem.findMany({
      where: {
        id: { in: itemIds },
        isVisible: true,
      },
    });

    const dbItemMap = new Map(dbItems.map((it) => [it.id, it]));
    const orderItemsData: Array<{
      itemId: string;
      itemTitle: string;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
    }> = [];

    let totalAmount = 0;

    for (const line of normalizedLines) {
      const item = dbItemMap.get(line.itemId);
      if (!item) {
        return NextResponse.json(
          { error: "One or more items in your cart are no longer available." },
          { status: 400 }
        );
      }
      const effectivePrice =
        item.discountPrice !== null && item.discountPrice >= 0
          ? item.discountPrice
          : item.price;
      const lineTotal = Number((effectivePrice * line.quantity).toFixed(2));
      totalAmount = Number((totalAmount + lineTotal).toFixed(2));

      orderItemsData.push({
        itemId: item.id,
        itemTitle: item.title,
        unitPrice: effectivePrice,
        quantity: line.quantity,
        lineTotal,
      });
    }

    const settings = await prisma.siteSettings.findUnique({
      where: { id: "default" },
    });
    if (!settings) {
      return NextResponse.json(
        { error: "Store settings unavailable." },
        { status: 500 }
      );
    }

    const orderCode = `ORD-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    const createdOrder = await prisma.order.create({
      data: {
        orderCode,
        username: usernameCheck.username,
        edition,
        totalAmount,
        currencySymbol: settings.currencySymbol,
        transactionId,
        screenshotUrl,
        status: "Pending Verification",
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: true,
      },
    });

    const activeEmails = await prisma.notificationEmail.findMany({
      where: { isActive: true },
      select: { email: true },
    });

    // Recipients: active emails from CPanel, plus ORDER_NOTIFY_EMAIL if set (never duplicated).
    const recipients = Array.from(
      new Set(
        [...activeEmails.map((e) => e.email), process.env.ORDER_NOTIFY_EMAIL || ""]
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean)
      )
    );

    const emailResult = await sendOrderNotificationEmails(
      createdOrder,
      settings,
      recipients,
      req.nextUrl.origin
    );
    if (!emailResult.sent) {
      console.error(`Order ${orderCode} email not sent:`, emailResult.error);
    }

    const updatedOrder = await prisma.order.update({
      where: { id: createdOrder.id },
      data: {
        emailSent: emailResult.sent,
        emailError: emailResult.error || null,
      },
      include: {
        items: true,
      },
    });

    return NextResponse.json({ order: updatedOrder }, { status: 201 });
  } catch (error) {
    console.error("Order submission error:", error);
    return NextResponse.json(
      { error: "Failed to process order. Please try again." },
      { status: 500 }
    );
  }
}
