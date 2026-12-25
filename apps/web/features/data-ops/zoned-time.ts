/**
 * Convert between a wall-clock time in a named time zone ("2027-01-31T23:59" in
 * Africa/Lagos) and a UTC instant, without a date library. Handles DST zones.
 */

function offsetMs(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(instant));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(instant / 1000) * 1000;
}

const LOCAL_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** "2027-01-31T23:59" in `timeZone` → ISO UTC string, or null if malformed. */
export function zonedLocalToUtc(local: string, timeZone: string): string | null {
  const m = LOCAL_RE.exec(local);
  if (!m || !isValidTimeZone(timeZone)) return null;
  const [, y, mo, d, h, mi] = m.map(Number) as [number, number, number, number, number, number];
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  if (Number.isNaN(guess)) return null;
  let utc = guess - offsetMs(guess, timeZone);
  // Second pass corrects for an offset change between the guess and the result (DST).
  utc = guess - offsetMs(utc, timeZone);
  return new Date(utc).toISOString();
}

/** ISO UTC → "2027-01-31T23:59" wall-clock in `timeZone` (for <input type="datetime-local">). */
export function utcToZonedLocal(iso: string | null | undefined, timeZone: string): string {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t) || !isValidTimeZone(timeZone)) return "";
  return new Date(t + offsetMs(t, timeZone)).toISOString().slice(0, 16);
}

/** Time zones offered in the editor, Africa first. Any IANA zone is accepted. */
export const COMMON_TIME_ZONES = [
  "Africa/Accra", "Africa/Lagos", "Africa/Nairobi", "Africa/Johannesburg", "Africa/Cairo",
  "Africa/Casablanca", "Africa/Kigali", "Africa/Dakar", "Africa/Abidjan",
  "UTC", "Europe/London", "Europe/Paris", "America/New_York", "America/Los_Angeles", "Asia/Dubai",
] as const;
