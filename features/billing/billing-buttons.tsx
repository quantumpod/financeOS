"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";

async function redirectFrom(endpoint: string, body?: object) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const payload = await response.json() as { url?: string; error?: string };
  if (!response.ok || !payload.url) throw new Error(payload.error ?? "Billing request failed.");
  window.location.assign(payload.url);
}

export function CheckoutButton({ planCode, disabled }: { planCode: string; disabled?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="grid gap-2">
      <Button disabled={disabled || pending} onClick={() => startTransition(async () => {
        setError(null);
        try { await redirectFrom("/api/billing/checkout", { planCode }); } catch (cause) { setError(cause instanceof Error ? cause.message : "Billing request failed."); }
      })}>{pending ? "Opening…" : "Choose plan"}</Button>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

export function PortalButton() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="grid gap-2">
      <Button variant="outline" disabled={pending} onClick={() => startTransition(async () => {
        setError(null);
        try { await redirectFrom("/api/billing/portal"); } catch (cause) { setError(cause instanceof Error ? cause.message : "Billing portal failed."); }
      })}>{pending ? "Opening…" : "Manage in Stripe"}</Button>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
