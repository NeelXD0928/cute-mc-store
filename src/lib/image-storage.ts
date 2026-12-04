import crypto from "crypto";
import { put } from "@vercel/blob";
import { prisma } from "./prisma";

// Image storage for every upload (logos, banners, item images, icons, QR codes,
// payment screenshots).
//
// - If a Vercel Blob store is connected (BLOB_READ_WRITE_TOKEN is set), files go there.
// - Otherwise they are saved in the database (StoredImage table) and served from
//   /api/uploads/<file>. This works on Vercel with no extra setup, because the
//   database is already connected. A normal folder would not work there: Vercel's
//   filesystem is read-only and reset between requests.

export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/svg+xml": "svg",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
};

export const EXTENSION_MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  svg: "image/svg+xml",
  ico: "image/x-icon",
};

// Vercel Functions reject request bodies larger than 4.5 MB.
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export const STORED_FILENAME_PATTERN = /^[a-f0-9-]+\.(png|jpe?g|webp|gif|avif|svg|ico)$/i;

/** Work out the file type from the browser's MIME type, falling back to the file extension. */
export function resolveImageType(file: File): { ext: string; mime: string } | null {
  const fromMime = ALLOWED_IMAGE_TYPES[file.type.toLowerCase()];
  if (fromMime) return { ext: fromMime, mime: EXTENSION_MIME[fromMime] };
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (EXTENSION_MIME[ext]) return { ext: ext === "jpeg" ? "jpg" : ext, mime: EXTENSION_MIME[ext] };
  return null;
}

export async function storeImage(file: File, ext: string, mime: string): Promise<string> {
  const filename = `${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const blob = await put(`uploads/${filename}`, buffer, {
        access: "public",
        contentType: mime,
        addRandomSuffix: false,
      });
      return blob.url;
    } catch (error) {
      console.error("Vercel Blob upload failed, saving to database instead:", error);
    }
  }

  await prisma.storedImage.create({
    data: { id: filename, contentType: mime, size: buffer.length, data: buffer },
  });
  return `/api/uploads/${filename}`;
}

export async function loadStoredImage(filename: string) {
  return prisma.storedImage.findUnique({ where: { id: filename } });
}
