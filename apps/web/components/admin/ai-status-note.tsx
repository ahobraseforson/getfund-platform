import type { AiStatus } from "@/features/data-ops";
import { cn } from "@/lib/utils";

const money = (n: number) => `$${n.toFixed(2)}`;

export function AiStatusNote({ status }: { status: AiStatus }) {
  if (!status.configured) {
    return (
      <p className="rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning" role="status">
        AI isn&apos;t switched on yet. When the Claude API key is added to the server settings, this button starts working.
        Until then, add listings by hand.
      </p>
    );
  }
  return (
    <p className={cn("text-xs", status.blockedReason ? "text-critical" : "text-muted-foreground")}>
      {status.blockedReason ??
        `AI spend today: ${money(status.spentToday)} of ${money(status.dailyCap)} for everyone · yours ${money(status.spentTodayMine)} of ${money(status.perUserCap)}. One page costs roughly $0.05–$0.30.`}
    </p>
  );
}
