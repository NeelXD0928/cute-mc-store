import { readFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { EXTENSION_MIME, STORED_FILENAME_PATTERN, loadStoredImage } from "@/lib/image-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function imageResponse(data: Uint8Array, contentType: string) {
  // Copy into a plain ArrayBuffer, which is always a valid response body type.
  const body = new ArrayBuffer(data.byteLength);
  new Uint8Array(body).set(data);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      // Uploaded SVGs could contain scripts; this stops them from running.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { filename: string } }
) {
  const filename = path.basename(params.filename || "");
  if (!STORED_FILENAME_PATTERN.test(filename)) {
    return NextResponse.json({ error: "Invalid file name." }, { status: 400 });
  }

  const ext = filename.split(".").pop()?.toLowerCase() || "png";
  const fallbackType = EXTENSION_MIME[ext] || "application/octet-stream";

  try {
    const stored = await loadStoredImage(filename);
    if (stored) {
      return imageResponse(Buffer.from(stored.data), stored.contentType || fallbackType);
    }
  } catch (error) {
    console.error("Failed to read image from database:", error);
  }

  // Older local uploads saved in public/uploads before database storage existed.
  try {
    const data = await readFile(path.join(process.cwd(), "public", "uploads", filename));
    return imageResponse(data, fallbackType);
  } catch {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }
}
