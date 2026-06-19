import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({ title, body, className }: { title: string; body: string; className?: string }) {
  return (
    <div className={cn("flex min-h-36 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center", className)}>
      <Inbox className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
      <div>
        <p className="font-medium">{title}</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}
