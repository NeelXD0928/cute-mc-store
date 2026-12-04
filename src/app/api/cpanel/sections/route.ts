import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { slugify } from "@/lib/validation";

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await ensureDatabaseSeeded();
  const sections = await prisma.storeSection.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      items: { orderBy: { sortOrder: "asc" } },
    },
  });
  return NextResponse.json({ sections });
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!name) {
      return NextResponse.json(
        { error: "Section name is required." },
        { status: 400 }
      );
    }

    const baseSlug = slugify(
      typeof body?.slug === "string" && body.slug.trim() ? body.slug : name
    );
    const existingSlug = await prisma.storeSection.findUnique({
      where: { slug: baseSlug },
    });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const maxOrder = await prisma.storeSection.aggregate({
      _max: { sortOrder: true },
    });

    const section = await prisma.storeSection.create({
      data: {
        name,
        slug,
        description:
          typeof body?.description === "string" ? body.description.trim() : "",
        icon: typeof body?.icon === "string" && body.icon.trim() ? body.icon.trim() : "Package",
        sortOrder:
          typeof body?.sortOrder === "number"
            ? body.sortOrder
            : (maxOrder._max.sortOrder ?? 0) + 1,
        isVisible: typeof body?.isVisible === "boolean" ? body.isVisible : true,
      },
      include: { items: true },
    });

    return NextResponse.json({ section }, { status: 201 });
  } catch (error) {
    console.error("Create section error:", error);
    return NextResponse.json(
      { error: "Failed to create store section." },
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
      return NextResponse.json({ error: "Section ID is required." }, { status: 400 });
    }

    const data: Record<string, string | number | boolean> = {};
    if (typeof body?.name === "string" && body.name.trim()) {
      data.name = body.name.trim();
    }
    if (typeof body?.description === "string") {
      data.description = body.description.trim();
    }
    if (typeof body?.icon === "string" && body.icon.trim()) {
      data.icon = body.icon.trim();
    }
    if (typeof body?.sortOrder === "number" && Number.isFinite(body.sortOrder)) {
      data.sortOrder = Math.trunc(body.sortOrder);
    }
    if (typeof body?.isVisible === "boolean") {
      data.isVisible = body.isVisible;
    }

    const section = await prisma.storeSection.update({
      where: { id },
      data,
      include: { items: { orderBy: { sortOrder: "asc" } } },
    });

    return NextResponse.json({ section });
  } catch (error) {
    console.error("Update section error:", error);
    return NextResponse.json(
      { error: "Failed to update store section." },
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
      return NextResponse.json({ error: "Section ID is required." }, { status: 400 });
    }

    await prisma.storeSection.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Delete section error:", error);
    return NextResponse.json(
      { error: "Failed to delete store section." },
      { status: 500 }
    );
  }
}
