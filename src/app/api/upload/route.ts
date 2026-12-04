import crypto from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

// Vercel Functions reject request bodies larger than 4.5 MB.
const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4 MB

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Image must be between 1 byte and 4 MB." },
        { status: 400 }
      );
    }

    const extFromMime = ALLOWED_TYPES[file.type.toLowerCase()];
    if (!extFromMime) {
      return NextResponse.json(
        { error: "Unsupported format. Please upload PNG, JPG, WEBP, or GIF." },
        { status: 400 }
      );
    }

    const filename = `${crypto.randomUUID()}.${extFromMime}`;

    // Production (Vercel): store in Vercel Blob. The token is added
    // automatically when a Blob store is connected to the project.
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`uploads/${filename}`, file, {
        access: "public",
        contentType: file.type,
        addRandomSuffix: false,
      });
      return NextResponse.json({ url: blob.url, filename });
    }

    if (process.env.VERCEL) {
      console.error("BLOB_READ_WRITE_TOKEN is not set; uploads are disabled.");
      return NextResponse.json(
        { error: "Image storage is not configured on the server." },
        { status: 500 }
      );
    }

    // Local development: write to public/uploads.
    const buffer = Buffer.from(await file.arrayBuffer());
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), buffer);

    return NextResponse.json({
      url: `/api/uploads/${filename}`,
      filename,
    });
  } catch (error) {
    console.error("File upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload image." },
      { status: 500 }
    );
  }
}
