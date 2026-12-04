import { prisma } from "./prisma";

let seedPromise: Promise<void> | null = null;

async function runSeed() {
  const existingSettings = await prisma.siteSettings.findUnique({
    where: { id: "default" },
  });

  if (!existingSettings) {
    await prisma.siteSettings.create({
      data: {
        id: "default",
      },
    });
  }

  const sectionCount = await prisma.storeSection.count();
  if (sectionCount === 0) {
    const ranks = await prisma.storeSection.create({
      data: {
        name: "Ranks",
        slug: "ranks",
        description: "Permanent server-wide ranks with exclusive prefixes, commands, and perks.",
        icon: "Crown",
        sortOrder: 1,
        isVisible: true,
      },
    });

    const keys = await prisma.storeSection.create({
      data: {
        name: "Crate Keys",
        slug: "crate-keys",
        description: "Unlock rare loot, custom enchantments, and seasonal cosmetics at spawn.",
        icon: "KeyRound",
        sortOrder: 2,
        isVisible: true,
      },
    });

    const coins = await prisma.storeSection.create({
      data: {
        name: "Coins",
        slug: "coins",
        description: "In-game store coins for cosmetics, boosters, and auction house upgrades.",
        icon: "Coins",
        sortOrder: 3,
        isVisible: true,
      },
    });

    const bundles = await prisma.storeSection.create({
      data: {
        name: "Bundles",
        slug: "bundles",
        description: "High-value seasonal starter packs and mega combo deals.",
        icon: "Package",
        sortOrder: 4,
        isVisible: true,
      },
    });

    await prisma.storeItem.createMany({
      data: [
        {
          title: "Knight Rank",
          description:
            "• Custom [Knight] chat & tab prefix\n• Access to /hat, /craft, and /echest\n• 3 extra /sethome slots\n• Priority queue access\n• Weekly Knight supply kit",
          imageUrl: "/defaults/rank-vip.svg",
          price: 9.99,
          discountPrice: 7.49,
          isFeatured: true,
          isVisible: true,
          sortOrder: 1,
          sectionId: ranks.id,
        },
        {
          title: "Overlord Rank",
          description:
            "• Glowing [Overlord] gradient prefix\n• Full access to /fly in lobby & claims\n• /repair, /feed, and /nick commands\n• 10 /sethome slots + 2x Auction listings\n• Monthly Mythic Crate Key bonus",
          imageUrl: "/defaults/rank-mvp.svg",
          price: 24.99,
          discountPrice: 18.99,
          isFeatured: true,
          isVisible: true,
          sortOrder: 2,
          sectionId: ranks.id,
        },
        {
          title: "Celestial Rank",
          description:
            "• Animated [Celestial] prestige tag\n• All Overlord perks included\n• Custom particle wings & kill effects\n• 20 /sethome slots + /repair all\n• Exclusive Celestial Lounge Discord role",
          imageUrl: "/defaults/rank-mvp.svg",
          price: 49.99,
          discountPrice: null,
          isFeatured: false,
          isVisible: true,
          sortOrder: 3,
          sectionId: ranks.id,
        },
        {
          title: "5x Mythic Crate Keys",
          description:
            "• Opens the Mythic Crate at /warp crates\n• Guaranteed Epic or Mythic tier reward\n• Chance to win custom-enchanted armor & tools\n• Tradeable in-game before opening",
          imageUrl: "/defaults/crate-key.svg",
          price: 12.0,
          discountPrice: 9.5,
          isFeatured: true,
          isVisible: true,
          sortOrder: 1,
          sectionId: keys.id,
        },
        {
          title: "15x Astral Key Pack",
          description:
            "• 15 Astral Crate Keys delivered to your inventory\n• Includes 2 bonus vote keys\n• High drop rate for spawners and seasonal pets",
          imageUrl: "/defaults/crate-key.svg",
          price: 29.99,
          discountPrice: 22.99,
          isFeatured: false,
          isVisible: true,
          sortOrder: 2,
          sectionId: keys.id,
        },
        {
          title: "1,000 Server Coins",
          description:
            "• Instant 1,000 Coins credited to your /coins balance\n• Spend in /coinshop on pets, trails, and boosters\n• Never expires across seasons",
          imageUrl: "/defaults/coins.svg",
          price: 9.99,
          discountPrice: null,
          isFeatured: false,
          isVisible: true,
          sortOrder: 1,
          sectionId: coins.id,
        },
        {
          title: "5,500 Server Coins (+500 Bonus)",
          description:
            "• 5,000 base Coins + 500 free bonus Coins\n• Best value for guild boosters and cosmetics\n• Works across all realms on the network",
          imageUrl: "/defaults/coins.svg",
          price: 44.99,
          discountPrice: 36.99,
          isFeatured: false,
          isVisible: true,
          sortOrder: 2,
          sectionId: coins.id,
        },
        {
          title: "Season 4 Conqueror Bundle",
          description:
            "• Knight Rank (Permanent)\n• 5x Mythic Crate Keys\n• 1,500 Server Coins\n• Exclusive Season 4 Conqueror Cape Particle\n• Save over 30% compared to individual items",
          imageUrl: "/defaults/bundle.svg",
          price: 34.99,
          discountPrice: 24.99,
          isFeatured: true,
          isVisible: true,
          sortOrder: 1,
          sectionId: bundles.id,
        },
      ],
    });
  }

  const customCount = await prisma.customSection.count();
  if (customCount === 0) {
    await prisma.customSection.create({
      data: {
        title: "Need Assistance Before Purchasing?",
        subtitle: "24/7 Community & Staff Support",
        body: "All purchases help fund server hosting, custom plugin development, and weekly community events. Remember to stay online on the Minecraft server after submitting your Transaction ID so our staff can verify and deliver your package within 15 to 20 minutes.",
        badgeText: "SUPPORT & DELIVERY",
        buttonText: "Join Discord Support",
        buttonUrl: "https://discord.gg/cutemc",
        placement: "after_store",
        sortOrder: 1,
        isVisible: true,
      },
    });
  }
}

export async function ensureDatabaseSeeded() {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

export async function resetSeedMemo() {
  seedPromise = null;
}
