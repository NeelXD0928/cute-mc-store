import { getPublicStoreData } from "@/lib/store-data";
import { StorefrontClient } from "@/components/store/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { settings, sections, customSections } = await getPublicStoreData();

  return (
    <StorefrontClient
      settings={settings}
      sections={sections}
      customSections={customSections}
    />
  );
}
