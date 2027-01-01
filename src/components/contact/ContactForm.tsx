"use client";

import { useActionState, useEffect, useRef } from "react";
import { submitEnquiry, type EnquiryState } from "@/app/(frontend)/contact/actions";
import { contactLinks as contactLinksFallback } from "@/content/site";

const DEFAULT_SERVICES = [
  "Website design and development",
  "Software or platform build",
  "Digital strategy",
  "Brand and digital presence",
  "Something else",
];

const initialEnquiryState: EnquiryState = { status: "idle", message: "", errors: {} };

const field =
  "mt-2 w-full rounded-xl border border-hairline bg-surface px-4 py-3 text-[14px] text-ink outline-none transition-colors placeholder:text-ink-soft/70 focus:border-violet/60";

export default function ContactForm({
  services = DEFAULT_SERVICES,
  contactLinks = contactLinksFallback,
}: {
  services?: string[];
  contactLinks?: {
    email: string | null;
    phone?: string | null;
    whatsapp: string | null;
    linkedin: string | null;
    socials?: { label: string; url: string }[];
  };
} = {}) {
  const [state, formAction, pending] = useActionState(submitEnquiry, initialEnquiryState);
  const formRef = useRef<HTMLFormElement>(null);
  const error = (key: string) => state.errors[key];

  // Clear the fields only once the server has confirmed delivery, so a failed
  // send never wipes what the person just typed.
  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state.status]);

  const socials = contactLinks.socials ?? [];
  const hasDirectLine = Boolean(
    contactLinks.email || contactLinks.phone || contactLinks.whatsapp || contactLinks.linkedin || socials.length,
  );

  return (
    <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-20">
      <form ref={formRef} action={formAction} noValidate className="max-w-[640px]">
        <div className="grid gap-6 sm:grid-cols-2">
          <label className="block">
            <span className="text-[10px] uppercase tracking-[0.24em] text-ink-soft">Name</span>
            <input
              name="name"
              type="text"
              autoComplete="name"
              maxLength={80}
              required
              aria-invalid={Boolean(error("name"))}
              aria-describedby={error("name") ? "error-name" : undefined}
              className={field}
            />
            {error("name") && (
              <span id="error-name" className="mt-2 block text-[11px] text-violet">
                {error("name")}
              </span>
            )}
          </label>

          <label className="block">
            <span className="text-[10px] uppercase tracking-[0.24em] text-ink-soft">Email</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              maxLength={160}
              required
              aria-invalid={Boolean(error("email"))}
              aria-describedby={error("email") ? "error-email" : undefined}
              className={field}
            />
            {error("email") && (
              <span id="error-email" className="mt-2 block text-[11px] text-violet">
                {error("email")}
              </span>
            )}
          </label>

          <label className="block">
            <span className="text-[10px] uppercase tracking-[0.24em] text-ink-soft">
              Organisation <span className="normal-case tracking-normal">(optional)</span>
            </span>
            <input
              name="organisation"
              type="text"
              autoComplete="organization"
              maxLength={120}
              className={field}
            />
          </label>

          <label className="block">
            <span className="text-[10px] uppercase tracking-[0.24em] text-ink-soft">Service required</span>
            <select
              name="service"
              required
              defaultValue=""
              aria-invalid={Boolean(error("service"))}
              aria-describedby={error("service") ? "error-service" : undefined}
              className={field}
            >
              <option value="" disabled>
                Choose one
              </option>
              {services.map((service) => (
                <option key={service} value={service}>
                  {service}
                </option>
              ))}
            </select>
            {error("service") && (
              <span id="error-service" className="mt-2 block text-[11px] text-violet">
                {error("service")}
              </span>
            )}
          </label>
        </div>

        <label className="mt-6 block">
          <span className="text-[10px] uppercase tracking-[0.24em] text-ink-soft">Project details</span>
          <textarea
            name="details"
            rows={5}
            maxLength={4000}
            required
            aria-invalid={Boolean(error("details"))}
            aria-describedby={error("details") ? "error-details" : undefined}
            placeholder="What are you building, who is it for, and when would you like it live?"
            className={`${field} resize-y`}
          />
          {error("details") && (
            <span id="error-details" className="mt-2 block text-[11px] text-violet">
              {error("details")}
            </span>
          )}
        </label>

        {/* Honeypot: hidden from people, filled by bots. */}
        <div aria-hidden className="absolute h-0 w-0 overflow-hidden">
          <label>
            Company website
            <input name="company_url" type="text" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-60">
            {pending ? "Sending" : "Send enquiry"}
          </button>
          <p
            role="status"
            aria-live="polite"
            className={`text-[12.5px] ${
              state.status === "error"
                ? "text-violet"
                : state.status === "success"
                  ? "text-cyan"
                  : "text-ink-dim"
            }`}
          >
            {state.message}
          </p>
        </div>
      </form>

      <aside className="space-y-6 border-t border-hairline pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
        {hasDirectLine ? (
          <p className="text-[13.5px] leading-relaxed text-ink/85">
            Prefer a direct line? Use whichever suits you. Every enquiry is read personally.
          </p>
        ) : null}
        {contactLinks.email && (
          <a
            href={`mailto:${contactLinks.email}`}
            className="block text-[13px] text-ink transition-colors hover:text-violet"
          >
            {contactLinks.email}
          </a>
        )}
        {contactLinks.whatsapp && (
          <a
            href={`https://wa.me/${contactLinks.whatsapp}`}
            target="_blank"
            rel="noreferrer noopener"
            className="block text-[13px] text-ink transition-colors hover:text-violet"
          >
            WhatsApp
          </a>
        )}
        {contactLinks.phone && (
          <a
            href={`tel:${contactLinks.phone.replace(/\s+/g, "")}`}
            className="block text-[13px] text-ink transition-colors hover:text-violet"
          >
            {contactLinks.phone}
          </a>
        )}
        {contactLinks.linkedin && (
          <a
            href={contactLinks.linkedin}
            target="_blank"
            rel="noreferrer noopener"
            className="block text-[13px] text-ink transition-colors hover:text-violet"
          >
            LinkedIn
          </a>
        )}
        {socials.length > 0 && (
          <ul className="flex flex-wrap gap-x-5 gap-y-2 border-t border-hairline pt-5">
            {socials.map((social) => (
              <li key={`${social.label}-${social.url}`}>
                <a
                  href={social.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-[13px] text-ink/85 transition-colors hover:text-violet"
                >
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
