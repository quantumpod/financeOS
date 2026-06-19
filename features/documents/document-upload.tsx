"use client";

import { UploadCloud } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export function DocumentUpload() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      ref={formRef}
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        const formData = new FormData(event.currentTarget);
        startTransition(async () => {
          const response = await fetch("/api/uploads", {
            method: "POST",
            body: formData
          });
          if (!response.ok) {
            const body = await response.json().catch(() => ({ error: "Upload failed" }));
            setError(body.error ?? "Upload failed");
            return;
          }
          formRef.current?.reset();
          router.refresh();
        });
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor="kind">Document type</Label>
        <Select id="kind" name="kind" defaultValue="STATEMENT">
          <option value="PDF">PDF</option>
          <option value="IMAGE">Image</option>
          <option value="STATEMENT">Statement</option>
          <option value="PAYSTUB">Paystub</option>
          <option value="RECEIPT">Receipt</option>
          <option value="OTHER">Other</option>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="file">File</Label>
        <input
          id="file"
          name="file"
          type="file"
          required
          accept="application/pdf,image/png,image/jpeg,image/webp"
          className="focus-ring rounded-md border bg-background p-2 text-sm"
        />
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Button type="submit" disabled={isPending}>
        <UploadCloud className="h-4 w-4" />
        {isPending ? "Uploading" : "Upload document"}
      </Button>
    </form>
  );
}
