import { getPublicStoreData } from "@/lib/store-data";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const { settings } = await getPublicStoreData();
  return <CheckoutClient settings={settings} />;
}
