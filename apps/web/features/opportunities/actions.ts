"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ReportState = { ok?: boolean; error?: string };

const reportSchema = z.object({
  opportunity_id: z.uuid(),
  message: z.string().trim().min(5, { error: "Tell us a little more (at least 5 characters)." }).max(2000, { error: "Please keep it under 2,000 characters." }),
});

/** "Report wrong info" on a listing. Anyone can report; staff see it in Admin → Reports. */
export async function reportOpportunity(_prev: ReportState, formData: FormData): Promise<ReportState> {
  // Honeypot: people never fill this hidden field; simple bots do.
  if (formData.get("company_website")) return { ok: true };
  const parsed = reportSchema.safeParse({ opportunity_id: formData.get("opportunity_id"), message: formData.get("message") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check your message." };

  const sb = await createSupabaseServerClient();
  if (!sb) return { error: "Reporting isn't available right now." };
  const { error } = await sb.from("opportunity_reports").insert(parsed.data);
  if (error) return { error: "We couldn't send that. Please try again." };
  return { ok: true };
}
