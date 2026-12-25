import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Hero "enter your website" form: a pill input with an inset primary button.
 * Plain GET form to /start (works without JavaScript); onboarding validates the URL.
 */
export function UrlStartForm({
  className,
  action = "/start",
  buttonLabel = "Get matched",
  placeholder = "yourstartup.com",
  id = "start-url",
}: {
  className?: string;
  action?: string;
  buttonLabel?: string;
  placeholder?: string;
  /** Unique per page when the form appears more than once. */
  id?: string;
}) {
  return (
    <form action={action} method="get" className={cn("w-full max-w-xl", className)}>
      <label htmlFor={id} className="sr-only">
        Your startup&apos;s website
      </label>
      <div className="flex h-15 items-center gap-2 rounded-full bg-white p-1.5 pl-5 shadow-float ring-1 ring-black/5 focus-within:ring-3 focus-within:ring-primary/50">
        <input
          id={id}
          name="url"
          type="text"
          inputMode="url"
          autoComplete="url"
          spellCheck={false}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-base text-navy placeholder:text-[#6b7891] focus:outline-none sm:text-lg"
        />
        <button
          type="submit"
          className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-primary px-5 text-[0.9375rem] font-semibold text-primary-foreground transition-[background-color,box-shadow] duration-150 hover:bg-[color-mix(in_oklch,var(--primary),black_8%)] hover:shadow-glow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {buttonLabel}
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
