"use client";

import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ActionFlash } from "@/lib/action-flash";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const tones = {
  created: "border-emerald-500/40 bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100",
  updated: "border-cyan-500/40 bg-cyan-50 text-cyan-900 dark:bg-cyan-950 dark:text-cyan-100",
  deleted: "border-amber-500/50 bg-amber-50 text-amber-950 dark:bg-amber-950 dark:text-amber-100"
};

export function ActionAlertCenter() {
  const [flash, setFlash] = useState<ActionFlash | null>(null);
  const dismissTimer = useRef<number | null>(null);

  const showFlash = useCallback((next: ActionFlash) => {
    setFlash(next);
    if (dismissTimer.current) window.clearTimeout(dismissTimer.current);
    dismissTimer.current = window.setTimeout(() => setFlash(null), 5000);
  }, []);

  const readFlash = useCallback(async () => {
    try {
      const response = await fetch("/api/action-flash", { cache: "no-store" });
      if (!response.ok) return false;
      const data = await response.json() as { flash: ActionFlash | null };
      if (!data.flash) return false;
      showFlash(data.flash);
      return true;
    } catch {
      return false;
    }
  }, [showFlash]);

  useEffect(() => {
    let active = true;
    void readFlash();

    const pollAfterSubmit = async () => {
      for (let attempt = 0; attempt < 20 && active; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 250));
        if (await readFlash()) break;
      }
    };
    const onSubmit = () => void pollAfterSubmit();
    document.addEventListener("submit", onSubmit, true);
    return () => {
      active = false;
      document.removeEventListener("submit", onSubmit, true);
      if (dismissTimer.current) window.clearTimeout(dismissTimer.current);
    };
  }, [readFlash]);

  if (!flash) return null;
  const Icon = flash.kind === "deleted" ? TriangleAlert : flash.kind === "updated" ? Info : CheckCircle2;

  return (
    <div className="fixed right-4 top-20 z-50 w-[min(24rem,calc(100vw-2rem))]" aria-live="polite">
      <div role="status" className={cn("flex items-center gap-3 rounded-md border px-4 py-3 shadow-lg", tones[flash.kind])}>
        <Icon className="h-5 w-5 shrink-0" />
        <p className="min-w-0 flex-1 text-sm font-medium">{flash.message}</p>
        <Button type="button" variant="ghost" size="icon" aria-label="Dismiss action alert" onClick={() => setFlash(null)}>
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
