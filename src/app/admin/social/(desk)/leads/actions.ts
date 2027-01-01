"use server";

import { revalidatePath } from "next/cache";
import { LEAD_STATUSES, updateLeadStatus, type LeadStatus } from "@/lib/infant/store";

/** Move a lead between new, contacted, won and lost from the detail page. */
export async function setLeadStatus(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  if (!LEAD_STATUSES.includes(status as LeadStatus)) return;

  await updateLeadStatus(id, status as LeadStatus);
  revalidatePath("/admin/social/leads");
  revalidatePath(`/admin/social/leads/${id}`);
}
