import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureDatabaseSeeded } from "@/lib/seed";

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await ensureDatabaseSeeded();
  const items = await prisma.storeItem.findMany({
    orderBy: [{ sectionId: "asc" }, { sortOrder: "asc" }],
    include: { section: { select: { id: true, name: true } } },
  });
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const description =
      typeof body?.description === "string" ? body.description.trim() : "";
    const sectionId =
      typeof body?.sectionId === "string" ? body.sectionId.trim() : "";
    const price = Number(body?.price);

    if (!title || !sectionId || !Number.isFinite(price) || price < 0) {
      return NextResponse.json(
        { error: "Title, section, and valid price are required." },
        { status: 400 }
      );
    }

    let discountPrice: number | null = null;
    if (
      body?.discountPrice !== null &&
      body?.discountPrice !== undefined &&
      body?.discountPrice !== ""
    ) {
      const parsedDiscount = Number(body.discountPrice);
      if (!Number.isFinite(parsedDiscount) || parsedDiscount < 0) {
        return NextResponse.json(
          { error: "Discount price must be a valid non-negative number." },
          { status: 400 }
        );
      }
      discountPrice = parsedDiscount;
    }

    const imageUrl =
      typeof body?.imageUrl === "string" && body.imageUrl.trim()
        ? body.imageUrl.trim()
        : "/defaults/rank-vip.svg";

    const maxOrder = await prisma.storeItem.aggregate({
      where: { sectionId },
      _max: { sortOrder: true },
    });

    const item = await prisma.storeItem.create({
      data: {
        title,
        description: description || "In-game store package.",
        imageUrl,
        price,
        discountPrice,
        sectionId,
        isFeatured: Boolean(body?.isFeatured),
        isVisible: typeof body?.isVisible === "boolean" ? body.isVisible : true,
        sortOrder:
          typeof body?.sortOrder === "number"
            ? body.sortOrder
            : (maxOrder._max.sortOrder ?? 0) + 1,
      },
      include: { section: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error("Create item error:", error);
    return NextResponse.json(
      { error: "Failed to create store item." },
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
      return NextResponse.json({ error: "Item ID is required." }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (typeof body?.title === "string" && body.title.trim()) {
      data.title = body.title.trim();
    }
    if (typeof body?.description === "string") {
      data.description = body.description.trim();
    }
    if (typeof body?.imageUrl === "string" && body.imageUrl.trim()) {
      data.imageUrl = body.imageUrl.trim();
    }
    if (typeof body?.sectionId === "string" && body.sectionId.trim()) {
      data.sectionId = body.sectionId.trim();
    }
    if (body?.price !== undefined) {
      const p = Number(body.price);
      if (!Number.isFinite(p) || p < 0) {
        return NextResponse.json({ error: "Invalid price." }, { status: 400 });
      }
      data.price = p;
    }
    if (body?.discountPrice !== undefined) {
      if (body.discountPrice === null || body.discountPrice === "") {
        data.discountPrice = null;
      } else {
        const dp = Number(body.discountPrice);
        if (!Number.isFinite(dp) || dp < 0) {
          return NextResponse.json(
            { error: "Invalid discount price." },
            { status: 400 }
          );
        }
        data.discountPrice = dp;
      }
    }
    if (typeof body?.isFeatured === "boolean") {
      data.isFeatured = body.isFeatured;
    }
    if (typeof body?.isVisible === "boolean") {
      data.isVisible = body.isVisible;
    }
    if (typeof body?.sortOrder === "number" && Number.isFinite(body.sortOrder)) {
      data.sortOrder = Math.trunc(body.sortOrder);
    }

    const item = await prisma.storeItem.update({
      where: { id },
      data,
      include: { section: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ item });
  } catch (error) {
    console.error("Update item error:", error);
    return NextResponse.json(
      { error: "Failed to update store item." },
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
      return NextResponse.json({ error: "Item ID is required." }, { status: 400 });
    }
    await prisma.storeItem.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Delete item error:", error);
    return NextResponse.json(
      { error: "Failed to delete store item." },
      { status: 500 }
    );
  }
}
