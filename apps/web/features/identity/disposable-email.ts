/**
 * Disposable-email check for sign-up abuse protection (technical-architecture.md §11.4).
 * A short built-in list of the most common throwaway domains; extend via a maintained
 * list later if abuse shows up. Subdomains of listed domains are also blocked.
 */
const DISPOSABLE_DOMAINS = new Set([
  "10minutemail.com", "20minutemail.com", "33mail.com", "discard.email", "dispostable.com",
  "emailondeck.com", "fakeinbox.com", "getairmail.com", "getnada.com", "guerrillamail.com",
  "guerrillamail.net", "guerrillamail.org", "guerrillamailblock.com", "grr.la", "inboxkitten.com",
  "maildrop.cc", "mailinator.com", "mailinator.net", "mailnesia.com", "mailpoof.com",
  "mintemail.com", "moakt.com", "mohmal.com", "mytemp.email", "nada.email", "sharklasers.com",
  "spamgourmet.com", "temp-mail.io", "temp-mail.org", "tempmail.com", "tempmail.dev",
  "tempmailo.com", "tempr.email", "throwawaymail.com", "trashmail.com", "trashmail.de",
  "yopmail.com", "yopmail.fr", "yopmail.net",
]);

export function emailDomain(email: string): string | null {
  const at = email.lastIndexOf("@");
  if (at < 1 || at === email.length - 1) return null;
  return email.slice(at + 1).trim().toLowerCase().replace(/\.$/, "");
}

export function isDisposableEmail(email: string): boolean {
  const domain = emailDomain(email);
  if (!domain) return false;
  const parts = domain.split(".");
  for (let i = 0; i < parts.length - 1; i++) {
    if (DISPOSABLE_DOMAINS.has(parts.slice(i).join("."))) return true;
  }
  return false;
}
