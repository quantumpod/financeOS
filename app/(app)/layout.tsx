import { AppSidebar, MobileNav } from "@/components/shell/app-sidebar";
import { ActionAlertCenter } from "@/components/shell/action-alert-center";
import { Topbar } from "@/components/shell/topbar";

export const dynamic = "force-dynamic";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen md:flex">
      <ActionAlertCenter />
      <AppSidebar />
      <div className="min-w-0 flex-1 pb-20 md:pb-0">
        <Topbar />
        <main className="container py-6">{children}</main>
      </div>
      <MobileNav />
    </div>
  );
}
