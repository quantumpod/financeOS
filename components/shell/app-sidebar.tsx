"use client";

import {
  Banknote,
  Bot,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CreditCard,
  FileText,
  Gauge,
  Landmark,
  ReceiptText,
  ShieldCheck,
  Target,
  WalletCards
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: Gauge },
  { href: "/income", label: "Employment", icon: BriefcaseBusiness },
  { href: "/cleaning", label: "Cleaning Ops", icon: Building2 },
  { href: "/expenses", label: "Expenses", icon: ReceiptText },
  { href: "/debt", label: "Debt", icon: CreditCard },
  { href: "/banking", label: "Banking", icon: Landmark },
  { href: "/taxes", label: "Taxes", icon: ShieldCheck },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/advisor", label: "AI Advisor", icon: Bot },
  { href: "/freedom", label: "Freedom Engine", icon: Target },
  { href: "/billing", label: "Billing", icon: WalletCards }
];

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden min-h-screen w-64 shrink-0 border-r bg-card/85 p-4 backdrop-blur md:block">
      <Link href="/dashboard" className="mb-8 flex items-center gap-3 px-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Banknote className="h-5 w-5" />
        </span>
        <span className="text-lg font-semibold tracking-normal">FinanceOS AI</span>
      </Link>
      <nav className="grid gap-1">
        {nav.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "focus-ring flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                active && "bg-primary/10 text-primary"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card/95 p-2 backdrop-blur md:hidden">
      {nav.slice(0, 5).map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            className={cn("flex h-11 items-center justify-center rounded-md text-muted-foreground", active && "bg-primary/10 text-primary")}
          >
            <Icon className="h-5 w-5" />
          </Link>
        );
      })}
    </nav>
  );
}
