import { cn } from "@/lib/utils";

/**
 * Page sections. `tone="dark"` gives the navy canvas; `tone="panel"` gives a light
 * rounded sheet that sits on a dark page (audit §8.1 pattern, our colours).
 */
export function Section({
  tone = "light",
  className,
  innerClassName,
  children,
  ...props
}: React.ComponentProps<"section"> & { tone?: "light" | "dark" | "panel"; innerClassName?: string }) {
  return (
    <section
      className={cn(
        tone === "dark" && "dark bg-background text-foreground",
        tone === "panel" && "light panel mx-2 sm:mx-3",
        tone === "light" && "bg-background text-foreground",
        "py-[clamp(3.5rem,6vw,5.5rem)]",
        className,
      )}
      {...props}
    >
      <div className={cn("container-page", innerClassName)}>{children}</div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  className,
  as: Tag = "h2",
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  lead?: React.ReactNode;
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn("max-w-2xl", className)}>
      {eyebrow}
      <Tag className={cn(Tag === "h1" ? "text-h1" : "text-h2", "mt-3 font-semibold")}>{title}</Tag>
      {lead ? <p className="mt-4 text-lead text-muted-foreground">{lead}</p> : null}
    </div>
  );
}
