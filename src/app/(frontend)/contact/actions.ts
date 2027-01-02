"use server";

import { appendFile, mkdir } from "node:fs/promises";
import { headers } from "next/headers";
import path from "node:path";
import { createHash } from "node:crypto";
import { getPayload } from "payload";
import config from "@payload-config";

export type EnquiryState = {
  status: "idle" | "success" | "error";
  message: string;
  errors: Record<string, string>;
};

// Validated against the list the dashboard publishes, so a new option added in
// the admin is accepted immediately and an unknown one is still rejected.
import { getEnquiryOptions } from "@/lib/cms/content";

/** Field ceilings. Anything longer is a payload, not an enquiry. */
const MAX = { name: 80, email: 160, organisation: 120, details: 4000 };

/** Five enquiries per ten minutes from one address is generous for a human. */
const RATE = { windowMs: 10 * 60 * 1000, max: 5 };

/**
 * Per-instance counter. It stops one client hammering the form and survives
 * normal traffic; a shared store (Redis, the database) is only needed once this
 * runs on more than one server process.
 */
const recent = new Map<string, number[]>();

function rateLimited(key: string) {
  const now = Date.now();
  const hits = (recent.get(key) ?? []).filter((stamp) => now - stamp < RATE.windowMs);
  hits.push(now);
  recent.set(key, hits);

  // Keep the map from growing without bound on a busy or hostile day.
  if (recent.size > 2000) {
    for (const [address, stamps] of recent) {
      if (!stamps.some((stamp) => now - stamp < RATE.windowMs)) recent.delete(address);
    }
  }

  return hits.length > RATE.max;
}

/** Trim, strip control characters and cap the length. */
const clean = (value: FormDataEntryValue | null, max: number) =>
  (typeof value === "string" ? value : "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim()
    .slice(0, max);

/** Header values cannot carry newlines. */
const headerSafe = (value: string) => value.replace(/[\r\n]+/g, " ").slice(0, 200);

type Enquiry = {
  name: string;
  email: string;
  organisation: string | null;
  service: string;
  details: string;
  receivedAt: string;
  source: string;
};

type Delivery = { channel: "email" | "webhook" | "file" };

function asText(record: Enquiry) {
  return [
    `Name: ${record.name}`,
    `Email: ${record.email}`,
    `Organisation: ${record.organisation ?? "—"}`,
    `Service: ${record.service}`,
    "",
    record.details,
    "",
    `Received: ${record.receivedAt}`,
    `Source: ${record.source}`,
  ].join("\n");
}

/**
 * Send the enquiry somewhere a person will actually read it.
 *
 * Order of preference:
 *   1. RESEND_API_KEY + CONTACT_TO_EMAIL — a real email to the studio inbox.
 *   2. CONTACT_ENDPOINT — any JSON webhook (CRM, form service, Zapier, a
 *      serverless function).
 *   3. Nothing configured — appended to .data/enquiries.jsonl so an enquiry is
 *      never lost, with a warning in the server log. Configure one of the two
 *      above in production.
 */
async function deliver(record: Enquiry): Promise<Delivery> {
  const to = process.env.CONTACT_TO_EMAIL?.trim();
  const from = process.env.CONTACT_FROM_EMAIL?.trim() || "website@stunninginfant.com";
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const endpoint = process.env.CONTACT_ENDPOINT?.trim();

  if (resendKey && to) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${resendKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: headerSafe(from),
        to: [headerSafe(to)],
        reply_to: headerSafe(record.email),
        subject: `New enquiry · ${headerSafe(record.name)} · ${headerSafe(record.service)}`,
        text: asText(record),
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`Resend responded ${response.status} ${detail.slice(0, 200)}`);
    }

    return { channel: "email" };
  }

  if (endpoint) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(record),
    });
    if (!response.ok) throw new Error(`Endpoint responded ${response.status}`);
    return { channel: "webhook" };
  }

  const directory = path.join(process.cwd(), ".data");
  await mkdir(directory, { recursive: true });
  await appendFile(path.join(directory, "enquiries.jsonl"), `${JSON.stringify(record)}\n`, "utf8");
  console.warn(
    "[contact] No RESEND_API_KEY/CONTACT_TO_EMAIL and no CONTACT_ENDPOINT set. " +
      "The enquiry was appended to .data/enquiries.jsonl instead of being emailed.",
  );
  return { channel: "file" };
}


/**
 * Every enquiry is written down before anything is delivered, so a mail outage
 * costs a notification, never the enquiry itself. The record is then marked
 * with what happened to the email.
 */
/** A coarse fingerprint: enough to spot abuse, useless for identifying anyone. */
const fingerprint = (value: string) =>
  createHash("sha256").update(value).digest("hex").slice(0, 12);

async function saveEnquiry(record: Enquiry, address: string): Promise<string | null> {
  try {
    const payload = await getPayload({ config });
    const saved = await payload.create({
      collection: "enquiries",
      data: {
        name: record.name,
        email: record.email,
        organisation: record.organisation ?? undefined,
        service: record.service,
        details: record.details,
        status: "new",
        delivery: "pending",
        source: record.source,
        receivedFrom: fingerprint(address),
      },
    });
    return String(saved.id);
  } catch (error) {
    console.error("Could not save the enquiry", error);
    return null;
  }
}

async function markDelivery(id: string | null, delivery: "emailed" | "failed" | "pending", deliveryError?: string) {
  if (!id) return;
  try {
    const payload = await getPayload({ config });
    await payload.update({
      collection: "enquiries",
      id,
      data: { delivery, ...(deliveryError ? { deliveryError: deliveryError.slice(0, 200) } : {}) },
    });
  } catch (error) {
    console.error("Could not record the delivery result", error);
  }
}

export async function submitEnquiry(
  _previous: EnquiryState,
  formData: FormData,
): Promise<EnquiryState> {
  const name = clean(formData.get("name"), MAX.name);
  const email = clean(formData.get("email"), MAX.email);
  const organisation = clean(formData.get("organisation"), MAX.organisation);
  const service = clean(formData.get("service"), 80);
  const details = clean(formData.get("details"), MAX.details);
  const trap = clean(formData.get("company_url"), 200);

  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = "Please tell me your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errors.email = "A valid email address is needed to reply.";
  }
  const allowed = await getEnquiryOptions();
  if (!allowed.includes(service)) errors.service = "Choose the service that fits best.";
  if (details.length < 10) {
    errors.details = "A sentence or two about the project helps me reply properly.";
  }

  if (Object.keys(errors).length > 0) {
    return { status: "error", message: "Please check the highlighted fields.", errors };
  }

  // A filled honeypot is a bot: accept quietly, store nothing, reply to nobody.
  if (trap !== "") return { status: "success", message: "", errors: {} };

  const requestHeaders = await headers();
  const address =
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    requestHeaders.get("x-real-ip") ||
    "local";

  if (rateLimited(address)) {
    return {
      status: "error",
      message: "That is a lot of enquiries in a short time. Please email me directly, or try again later.",
      errors: {},
    };
  }

  const record: Enquiry = {
    name,
    email,
    organisation: organisation || null,
    service,
    details,
    receivedAt: new Date().toISOString(),
    source: "stunninginfant.contact",
  };

  // Written down first: the enquiry exists even if the email never leaves.
  const enquiryId = await saveEnquiry(record, address);

  try {
    const sent = await deliver(record);
    // Only a real send counts as emailed; a webhook or the local file leaves the
    // record pending, with the reason written beside it.
    await markDelivery(
      enquiryId,
      sent.channel === "email" ? "emailed" : "pending",
      sent.channel === "email" ? undefined : `Delivered by ${sent.channel}, not by email`,
    );
  } catch (error) {
    console.error("Enquiry delivery failed", error);
    await markDelivery(enquiryId, "failed", error instanceof Error ? error.message : "Unknown error");
    if (!enquiryId) {
      return {
        status: "error",
        message: "That did not send. Please email me directly instead, or try again in a moment.",
        errors: {},
      };
    }
  }

  return {
    status: "success",
    message: "Thank you, your enquiry has been received. I will reply within two working days.",
    errors: {},
  };
}
