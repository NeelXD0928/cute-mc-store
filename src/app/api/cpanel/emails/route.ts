import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendTestNotificationEmail } from "@/lib/mailer";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { isValidEmail } from "@/lib/validation";

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const emails = await prisma.notificationEmail.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ emails });
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await ensureDatabaseSeeded();
    const body = await req.json();

    if (body?.action === "test") {
      const target = typeof body?.email === "string" ? body.email.trim() : "";
      if (!isValidEmail(target)) {
        return NextResponse.json(
          { error: "Enter a valid email address to test." },
          { status: 400 }
        );
      }
      const settings = await prisma.siteSettings.findUnique({
        where: { id: "default" },
      });
      if (!settings) {
        return NextResponse.json(
          { error: "Site settings missing." },
          { status: 500 }
        );
      }
      const result = await sendTestNotificationEmail(target, settings);
      if (!result.sent) {
        return NextResponse.json(
          { error: result.error || "Test email failed." },
          { status: 500 }
        );
      }
      return NextResponse.json({ sent: true });
    }

    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const label =
      typeof body?.label === "string" && body.label.trim()
        ? body.label.trim()
        : "Admin Alert";

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Please enter a valid Gmail/email address." },
        { status: 400 }
      );
    }

    const existing = await prisma.notificationEmail.findUnique({
      where: { email },
    });
    if (existing) {
      return NextResponse.json(
        { error: "This email address is already added." },
        { status: 409 }
      );
    }

    const created = await prisma.notificationEmail.create({
      data: {
        email,
        label,
        isActive: true,
      },
    });
    return NextResponse.json({ email: created }, { status: 201 });
  } catch (error) {
    console.error("Notification email POST error:", error);
    return NextResponse.json(
      { error: "Failed to save notification email." },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const id = typeof body?.id === "string" ? body.id : "";
    if (!id) {
      return NextResponse.json({ error: "ID is required." }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (typeof body?.isActive === "boolean") {
      data.isActive = body.isActive;
    }
    if (typeof body?.label === "string" && body.label.trim()) {
      data.label = body.label.trim();
    }

    const updated = await prisma.notificationEmail.update({
      where: { id },
      data,
    });
    return NextResponse.json({ email: updated });
  } catch (error) {
    console.error("Notification email PUT error:", error);
    return NextResponse.json(
      { error: "Failed to update notification email." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const id = req.nextUrl.searchParams.get("id") || "";
    if (!id) {
      return NextResponse.json({ error: "ID is required." }, { status: 400 });
    }
    await prisma.notificationEmail.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Notification email DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to remove notification email." },
      { status: 500 }
    );
  }
}
