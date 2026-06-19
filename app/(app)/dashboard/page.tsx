import { getDashboardData } from "@/actions/dashboard";
import { DashboardView } from "@/features/dashboard/dashboard-view";

export default async function DashboardPage() {
  const data = await getDashboardData();
  return <DashboardView data={data} />;
}
