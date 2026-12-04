import { isAdminAuthenticated } from "@/lib/auth";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { CPanelDashboard } from "@/components/cpanel/CPanelDashboard";

export const dynamic = "force-dynamic";

export default async function CPanelPage() {
  await ensureDatabaseSeeded();
  const authenticated = isAdminAuthenticated();
  return <CPanelDashboard initialAuthenticated={authenticated} />;
}
