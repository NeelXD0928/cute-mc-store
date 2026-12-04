"use client";

import {
  Crown,
  KeyRound,
  Coins,
  Package,
  Swords,
  Shield,
  Sparkles,
  Gem,
  Gift,
  Star,
} from "lucide-react";

export const AVAILABLE_SECTION_ICONS = [
  "Crown",
  "KeyRound",
  "Coins",
  "Package",
  "Swords",
  "Shield",
  "Sparkles",
  "Gem",
  "Gift",
  "Star",
] as const;

export function SectionIcon({
  name,
  className = "h-4 w-4",
}: {
  name: string;
  className?: string;
}) {
  switch (name) {
    case "Crown":
      return <Crown className={className} />;
    case "KeyRound":
      return <KeyRound className={className} />;
    case "Coins":
      return <Coins className={className} />;
    case "Swords":
      return <Swords className={className} />;
    case "Shield":
      return <Shield className={className} />;
    case "Sparkles":
      return <Sparkles className={className} />;
    case "Gem":
      return <Gem className={className} />;
    case "Gift":
      return <Gift className={className} />;
    case "Star":
      return <Star className={className} />;
    case "Package":
    default:
      return <Package className={className} />;
  }
}
