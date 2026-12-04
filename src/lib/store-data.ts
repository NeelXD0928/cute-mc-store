import { prisma } from "./prisma";
import { ensureDatabaseSeeded } from "./seed";

export async function getPublicStoreData() {
  await ensureDatabaseSeeded();

  const [settings, sections, customSections] = await Promise.all([
    prisma.siteSettings.findUnique({ where: { id: "default" } }),
    prisma.storeSection.findMany({
      where: { isVisible: true },
      orderBy: { sortOrder: "asc" },
      include: {
        items: {
          where: { isVisible: true },
          orderBy: { sortOrder: "asc" },
        },
      },
    }),
    prisma.customSection.findMany({
      where: { isVisible: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  if (!settings) {
    throw new Error("Site settings not initialized.");
  }

  return {
    settings,
    sections,
    customSections,
  };
}
