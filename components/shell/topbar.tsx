import { OrganizationSwitcher, UserButton } from "@clerk/nextjs";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { isLocalAuthMode } from "@/lib/auth-mode";

export function Topbar() {
  const localAuth = isLocalAuthMode();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-background/82 px-4 backdrop-blur md:px-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">Financial operating system</p>
        <h1 className="text-lg font-semibold tracking-normal">FinanceOS AI</h1>
      </div>
      <div className="flex items-center gap-2">
        {localAuth ? <Badge tone="info">Local mode</Badge> : <OrganizationSwitcher hidePersonal afterCreateOrganizationUrl="/dashboard" afterSelectOrganizationUrl="/dashboard" />}
        <ThemeToggle />
        {localAuth ? null : <UserButton afterSignOutUrl="/sign-in" />}
      </div>
    </header>
  );
}
