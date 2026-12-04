"use client";

import { useState } from "react";
import { Upload, Loader2 } from "lucide-react";

export function ImageUploadField({
  label,
  value,
  onChange,
  placeholder = "/defaults/logo.svg or https://...",
  previewClass = "h-14 w-14",
}: {
  label: string;
  value: string;
  onChange: (newUrl: string) => void;
  placeholder?: string;
  previewClass?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setUploadError(
          data?.error ||
            (res.status === 413 ? "Image is too large (max 4 MB)." : "Upload failed.")
        );
      } else {
        onChange(data.url);
      }
    } catch {
      setUploadError("Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700">
        {label}
      </label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {value && (
          <img
            src={value}
            alt={label}
            className={`${previewClass} shrink-0 rounded-xl border border-line bg-surface-950 object-contain p-1`}
          />
        )}
        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full flex-1 rounded-xl border border-line bg-surface-950 px-3.5 py-2.5 text-sm text-ink-900 placeholder-ink-400 outline-none focus:border-accent"
          />
          <label className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line-strong bg-tint-50 px-4 py-2.5 text-xs font-semibold text-ink-800 transition hover:border-accent/50 hover:text-ink-900">
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-accent" />
                Uploading
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 text-accent" />
                Upload
              </>
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml,image/x-icon,.ico,.svg"
              onChange={handleFile}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
      </div>
      {uploadError && (
        <p className="mt-1 text-xs text-rose-400">{uploadError}</p>
      )}
    </div>
  );
}
