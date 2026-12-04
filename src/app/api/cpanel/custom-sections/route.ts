import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureDatabaseSeeded } from "@/lib/seed";

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await ensureDatabaseSeeded();
  const customSections = await prisma.customSection.findMany({
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json({ customSections });
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    if (!title) {
      return NextResponse.json(
        { error: "Section title is required." },
        { status: 400 }
      );
    }

    const maxOrder = await prisma.customSection.aggregate({
      _max: { sortOrder: true },
    });

    const section = await prisma.customSection.create({
      data: {
        title,
        subtitle: typeof body?.subtitle === "string" ? body.subtitle.trim() : "",
        body: typeof body?.body === "string" ? body.body.trim() : "",
        badgeText: typeof body?.badgeText === "string" ? body.badgeText.trim() : "",
        buttonText: typeof body?.buttonText === "string" ? body.buttonText.trim() : "",
        buttonUrl: typeof body?.buttonUrl === "string" ? body.buttonUrl.trim() : "",
        imageUrl: typeof body?.imageUrl === "string" ? body.imageUrl.trim() : "",
        placement: body?.placement === "before_store" ? "before_store" : "after_store",
        sortOrder:
          typeof body?.sortOrder === "number"
            ? body.sortOrder
            : (maxOrder._max.sortOrder ?? 0) + 1,
        isVisible: typeof body?.isVisible === "boolean" ? body.isVisible : true,
      },
    });

    return NextResponse.json({ customSection: section }, { status: 201 });
  } catch (error) {
    console.error("Create custom section error:", error);
    return NextResponse.json(
      { error: "Failed to create custom section." },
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
    for (const key of [
      "title",
      "subtitle",
      "body",
      "badgeText",
      "buttonText",
      "buttonUrl",
      "imageUrl",
    ] as const) {
      if (typeof body?.[key] === "string") {
        data[key] = body[key].trim();
      }
    }
    if (body?.placement === "before_store" || body?.placement === "after_store") {
      data.placement = body.placement;
    }
    if (typeof body?.sortOrder === "number") {
      data.sortOrder = Math.trunc(body.sortOrder);
    }
    if (typeof body?.isVisible === "boolean") {
      data.isVisible = body.isVisible;
    }

    const customSection = await prisma.customSection.update({
      where: { id },
      data,
    });
    return NextResponse.json({ customSection });
  } catch (error) {
    console.error("Update custom section error:", error);
    return NextResponse.json(
      { error: "Failed to update custom section." },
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
    await prisma.customSection.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Delete custom section error:", error);
    return NextResponse.json(
      { error: "Failed to delete custom section." },
      { status: 500 }
    );
  }
}
