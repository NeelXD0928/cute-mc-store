import { prisma } from "../src/lib/prisma";
import { ensureDatabaseSeeded } from "../src/lib/seed";

async function main() {
  await ensureDatabaseSeeded();
  console.log("Database seeded successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
