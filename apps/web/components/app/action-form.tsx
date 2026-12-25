"use client";

import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type State = { ok?: boolean; error?: string; message?: string; fieldErrors?: Record<string, string> };

/**
 * Form wrapper for server actions returning { ok, error }:
 * a toast on success, an inline alert on error. Usable from server pages
 * (the action is passed as a prop; children are plain elements).
 */
export function ActionForm({
  action,
  successMessage = "Saved",
  className,
  children,
}: {
  action: (prev: State, formData: FormData) => Promise<State>;
  successMessage?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [state, formAction] = useActionState(action, {});

  useEffect(() => {
    if (state.ok) toast.success(state.message ?? successMessage);
  }, [state, successMessage]);

  return (
    <form action={formAction} className={className}>
      {children}
      {state.error && (
        <p className="mt-2 basis-full text-sm text-critical" role="alert">
          {state.error}
        </p>
      )}
      {!state.error && state.fieldErrors && (
        <p className="mt-2 basis-full text-sm text-critical" role="alert">
          {Object.values(state.fieldErrors)[0]}
        </p>
      )}
    </form>
  );
}

/** Submit button that disables itself and shows a spinner while its form is pending. */
export function SubmitButton({ children, ...props }: React.ComponentProps<typeof Button>) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || props.disabled} {...props}>
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}
