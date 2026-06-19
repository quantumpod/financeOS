"use client";

import { useEffect, useState, useTransition } from "react";
import { usePlaidLink } from "react-plaid-link";
import { createPlaidLinkToken, exchangePlaidPublicToken } from "@/actions/banking";
import { Button } from "@/components/ui/button";

export function PlaidConnectButton({ enabled = true }: { enabled?: boolean }) {
  const [token, setToken] = useState<string | null>(null);
  const [shouldOpen, setShouldOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const { open, ready } = usePlaidLink({
    token,
    onSuccess: (publicToken, metadata) => {
      startTransition(async () => {
        await exchangePlaidPublicToken(publicToken, {
          institution: metadata.institution ?? undefined
        });
      });
    }
  });

  useEffect(() => {
    if (shouldOpen && ready) {
      open();
      setShouldOpen(false);
    }
  }, [open, ready, shouldOpen]);

  return (
    <Button
      type="button"
      variant="outline"
      disabled={isPending || !enabled}
      onClick={() => {
        startTransition(async () => {
          if (!token) {
            setToken(await createPlaidLinkToken());
            setShouldOpen(true);
            return;
          }
          open();
        });
      }}
    >
      {enabled ? "Connect Plaid" : "Plaid not configured"}
    </Button>
  );
}
