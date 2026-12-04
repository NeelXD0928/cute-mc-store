import { NextRequest, NextResponse } from "next/server";
import { MAX_IMAGE_BYTES, resolveImageType, storeImage } from "@/lib/image-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Image must be between 1 byte and 4 MB." },
        { status: 400 }
      );
    }

    const type = resolveImageType(file);
    if (!type) {
      return NextResponse.json(
        { error: "Unsupported format. Please upload PNG, JPG, WEBP, GIF, AVIF, SVG, or ICO." },
        { status: 400 }
      );
    }

    const url = await storeImage(file, type.ext, type.mime);
    return NextResponse.json({ url, filename: url.split("/").pop() });
  } catch (error) {
    console.error("File upload error:", error);
    return NextResponse.json({ error: "Failed to upload image." }, { status: 500 });
  }
}
