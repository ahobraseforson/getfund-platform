"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ToastDemo() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => toast.success("Saved to your list")}>Success toast</Button>
      <Button variant="outline" onClick={() => toast.warning("You have 1 AI match left this month")}>Warning toast</Button>
      <Button variant="outline" onClick={() => toast.error("Could not reach the website")}>Error toast</Button>
    </div>
  );
}
