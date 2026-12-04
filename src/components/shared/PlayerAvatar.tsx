"use client";

import { useState } from "react";
import { getMcAvatarUrl } from "@/lib/validation";

export function PlayerAvatar({
  username,
  size = 36,
  className = "",
}: {
  username: string;
  size?: number;
  className?: string;
}) {
  const [errored, setErrored] = useState(false);

  if (errored || !username.trim()) {
    const initial = (username.trim()[0] || "M").toUpperCase();
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex shrink-0 items-center justify-center rounded-lg bg-accent/20 font-display text-sm font-bold text-accent ring-1 ring-accent/40 ${className}`}
      >
        {initial}
      </div>
    );
  }

  return (
    <img
      src={getMcAvatarUrl(username)}
      alt={`${username} skin head`}
      width={size}
      height={size}
      onError={() => setErrored(true)}
      style={{ width: size, height: size }}
      className={`pixelated shrink-0 rounded-lg bg-surface-800 object-cover ring-1 ring-pink-200 ${className}`}
    />
  );
}
