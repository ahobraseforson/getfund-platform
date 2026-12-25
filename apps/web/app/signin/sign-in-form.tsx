"use client";

import { useActionState, useEffect, useRef } from "react";
import Script from "next/script";
import { ArrowRight, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
// Type-only import: erased at build time, so no server code reaches the client.
import type { SignInState } from "@/features/identity";

type Props = {
  next: string;
  action: (prev: SignInState, formData: FormData) => Promise<SignInState>;
  googleAction: (formData: FormData) => Promise<void>;
  turnstileSiteKey?: string;
  initialError?: string;
};

export function SignInForm({ next, action, googleAction, turnstileSiteKey, initialError }: Props) {
  const [state, formAction, pending] = useActionState(action, { step: "email", error: initialError });
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.step === "code") codeRef.current?.focus();
  }, [state]);

  if (state.step === "code") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-h3 font-semibold">Check your email</h1>
          <p className="mt-2 text-sm text-muted-foreground" role="status">
            {state.notice ?? <>Enter the code we sent to <strong className="text-foreground">{state.email}</strong>.</>}
            {" "}You can also click the link in the email.
          </p>
        </div>
        <form action={formAction} className="space-y-4" noValidate>
          <input type="hidden" name="intent" value="verify" />
          <div className="space-y-2">
            <Label htmlFor="code">Sign-in code</Label>
            <Input
              ref={codeRef}
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={10}
              placeholder="123456"
              required
              aria-invalid={Boolean(state.error) || undefined}
              aria-describedby={state.error ? "code-error" : undefined}
              className="h-12 rounded-xl text-center font-mono text-lg tracking-[0.4em]"
            />
            {state.error && <p id="code-error" className="text-sm text-critical" role="alert">{state.error}</p>}
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
            Sign in
          </Button>
        </form>
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <form action={formAction}>
            <input type="hidden" name="intent" value="restart" />
            <button type="submit" className="underline underline-offset-4 hover:text-success">Use a different email</button>
          </form>
          <form action={formAction}>
            <input type="hidden" name="intent" value="resend" />
            <input type="hidden" name="next" value={state.next} />
            <button type="submit" className="underline underline-offset-4 hover:text-success" disabled={pending}>Send a new code</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-h3 font-semibold">Sign in or create an account</h1>
        <p className="mt-2 text-sm text-muted-foreground">We&apos;ll email you a one-time code. No password needed.</p>
      </div>

      <form action={googleAction}>
        <input type="hidden" name="next" value={next} />
        <Button type="submit" variant="outline" size="lg" className="w-full">
          <GoogleIcon /> Continue with Google
        </Button>
      </form>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <Separator className="flex-1" /> or <Separator className="flex-1" />
      </div>

      <form action={formAction} className="space-y-4" noValidate>
        <input type="hidden" name="intent" value="send" />
        <input type="hidden" name="next" value={next} />
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@startup.com"
            defaultValue={state.email}
            required
            aria-invalid={Boolean(state.error) || undefined}
            aria-describedby={state.error ? "email-error" : undefined}
            className="h-12 rounded-xl"
          />
          {state.error && <p id="email-error" className="text-sm text-critical" role="alert">{state.error}</p>}
        </div>
        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <input type="checkbox" name="marketing" className="mt-0.5 size-4 accent-green-ink" />
          Send me new funding opportunities and tips (optional)
        </label>
        {turnstileSiteKey && (
          <>
            <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
            <div className="cf-turnstile" data-sitekey={turnstileSiteKey} data-theme="light" />
          </>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Mail aria-hidden />}
          Email me a code
          <ArrowRight data-icon="inline-end" aria-hidden />
        </Button>
      </form>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}
