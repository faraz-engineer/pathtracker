"use server";

import { revalidatePath } from "next/cache";
import { getAuthenticatedUser, createSupabaseServerClient } from "@/lib/supabase/server";
import { careersMonitorSchema, validateServerInput } from "@/lib/validations/entities";
import { uuidSchema } from "@/lib/validations/common";
import { assertSafeExternalUrl } from "@/features/monitors/ssrf";
import type { CareersMonitorItem } from "@/features/monitors/types";

export interface MonitorActionResult {
  ok: boolean;
  error?: string;
  monitor?: CareersMonitorItem;
}

export async function createCareersMonitorAction(input: unknown): Promise<MonitorActionResult> {
  const user = await getAuthenticatedUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  const validation = validateServerInput(careersMonitorSchema, input);
  if (!validation.ok) return { ok: false, error: validation.error };

  const ssrfCheck = await assertSafeExternalUrl(validation.data.careersUrl);
  if (!ssrfCheck.ok) {
    return { ok: false, error: ssrfCheck.error };
  }

  const normalizedUrl = ssrfCheck.url.toString();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("careers_page_monitors")
    .insert({
      user_id: user.id,
      company_name: validation.data.companyName,
      careers_url: normalizedUrl,
      check_interval_hours: validation.data.checkIntervalHours,
      enabled: validation.data.enabled,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "You are already monitoring this careers URL." };
    }
    return { ok: false, error: "Unable to create careers monitor." };
  }

  revalidatePath("/companies");
  return { ok: true, monitor: data as CareersMonitorItem };
}

export async function toggleCareersMonitorAction(
  id: string,
  enabled: boolean
): Promise<MonitorActionResult> {
  const user = await getAuthenticatedUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) return { ok: false, error: "Invalid monitor ID." };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("careers_page_monitors")
    .update({ enabled: Boolean(enabled) })
    .eq("id", idCheck.data)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) return { ok: false, error: "Unable to update monitor status." };

  revalidatePath("/companies");
  return { ok: true, monitor: data as CareersMonitorItem };
}

export async function deleteCareersMonitorAction(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  const user = await getAuthenticatedUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) return { ok: false, error: "Invalid monitor ID." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("careers_page_monitors")
    .delete()
    .eq("id", idCheck.data)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: "Unable to delete careers monitor." };

  revalidatePath("/companies");
  return { ok: true };
}
