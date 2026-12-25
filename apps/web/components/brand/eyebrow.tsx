import { cn } from "@/lib/utils";

/** Small mono label above headings, with a green dot. */
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("eyebrow inline-flex items-center gap-2", className)}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
      {children}
    </p>
  );
}
