import { cacheTag } from "next/cache";
import { getPayload } from "payload";
import config from "@payload-config";

import {
  hero as heroFallback,
  nav as navFallback,
  sections as sectionsFallback,
  services as servicesFallback,
  site as siteFallback,
  type NavItem,
  type SectionShell,
  type ServiceGroup,
} from "@/content/site";
import {
  bySlug as projectBySlugFallback,
  nextProject as nextProjectFallback,
  showcase as showcaseFallback,
  type ShowcaseProject,
} from "@/content/projects";
import {
  toAbout,
  toComparisons,
  toCredibility,
  toDivisions,
  toLabItems,
  toMilestones,
  toProject,
  toSections,
  toServiceGroups,
} from "./map";
import type { Comparison } from "@/content/transformation";
import type {
  AboutContent,
  CredibilityContent,
  LabItem,
  Milestone,
  ServiceDivision,
} from "@/content/sections";
import { emptyAbout, emptyCredibility } from "@/content/sections";

/**
 * The one place the public site reads content.
 *
 * Each reader is a "use cache" function tagged "content", which the Payload
 * afterChange hooks invalidate, so publishing shows up without a redeploy and
 * the pages stay prerendered. If the database has no home page yet (a fresh
 * checkout before seeding), the static modules render the site rather than an
 * empty page.
 */

export type SiteIdentity = {
  name: string;
  owner: string;
  role: string;
  tagline: string;
  positioning: string;
  location: string;
};

export type HeroContent = {
  heading: string[];
  support: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
};

export type SiteContent = {
  site: SiteIdentity;
  nav: NavItem[];
  hero: HeroContent;
  services: ServiceGroup[];
  sections: SectionShell[];
  comparisons: Comparison[];
  about: AboutContent;
  divisions: ServiceDivision[];
  milestones: Milestone[];
  labItems: LabItem[];
  credibility: CredibilityContent;
};

export type ContactDestinations = {
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  linkedin: string | null;
  socials: { label: string; url: string }[];
};

const ENQUIRY_OPTIONS_FALLBACK = [
  "Website design and development",
  "Software or platform build",
  "Digital strategy",
  "Brand and digital presence",
  "Something else",
];

/**
 * The CMS is optional at build time. Without a reachable database the site
 * falls back to the bundled copy instead of failing the build, which is what
 * lets a preview deploy without a database attached.
 */
async function payloadClient() {
  try {
    return await getPayload({ config });
  } catch (error) {
    console.error("[cms] unavailable, using the bundled content", error);
    return null;
  }
}

export async function getSiteContent(): Promise<SiteContent> {
  "use cache";
  cacheTag("content");

  const payload = await payloadClient();
  if (!payload) {
    return {
      site: { ...siteFallback },
      nav: navFallback,
      hero: { ...heroFallback, heading: [...heroFallback.heading] },
      services: servicesFallback,
      sections: sectionsFallback,
      comparisons: [],
      about: emptyAbout,
      divisions: [],
      milestones: [],
      labItems: [],
      credibility: emptyCredibility,
    };
  }
  const [settings, home] = await Promise.all([
    payload.findGlobal({ slug: "site-settings", depth: 1 }).catch(() => null),
    payload.findGlobal({ slug: "home-page", depth: 1 }).catch(() => null),
  ]);

  const site: SiteIdentity = settings
    ? {
        name: settings.siteName || siteFallback.name,
        owner: settings.ownerName || siteFallback.owner,
        role: settings.role || siteFallback.role,
        tagline: settings.tagline || siteFallback.tagline,
        positioning: settings.positioning || siteFallback.positioning,
        location: settings.location || siteFallback.location,
      }
    : { ...siteFallback };

  const navRows = (settings as any)?.nav;
  const nav: NavItem[] =
    Array.isArray(navRows) && navRows.length > 0
      ? navRows
          .map((item: any) => ({ label: String(item?.label ?? ""), href: String(item?.href ?? "") }))
          .filter((item: NavItem) => item.label && item.href)
      : navFallback;

  const heroGroup = (home as any)?.hero;
  const hero: HeroContent =
    Array.isArray(heroGroup?.heading) && heroGroup.heading.length > 0
      ? {
          heading: heroGroup.heading.map((row: any) => String(row?.line ?? "")).filter(Boolean),
          support: heroGroup.support || heroFallback.support,
          primary: {
            label: heroGroup.primary?.label || heroFallback.primary.label,
            href: heroGroup.primary?.href || heroFallback.primary.href,
          },
          secondary: {
            label: heroGroup.secondary?.label || heroFallback.secondary.label,
            href: heroGroup.secondary?.href || heroFallback.secondary.href,
          },
        }
      : { ...heroFallback, heading: [...heroFallback.heading] };

  const sections = home ? toSections(home as any, {}) : [];
  const comparisons = home ? toComparisons(home as any) : [];
  const about = home ? toAbout(home as any) : emptyAbout;
  const divisions = home ? toDivisions(home as any) : [];
  const milestones = home ? toMilestones(home as any) : [];
  const labItems = home ? toLabItems(home as any) : [];
  const credibility = home ? toCredibility(home as any) : emptyCredibility;
  const services = home ? toServiceGroups((home as any)?.services?.divisions) : [];

  return {
    site,
    nav,
    hero,
    services: services.length > 0 ? services : servicesFallback,
    sections: sections.length > 0 ? sections : sectionsFallback,
    comparisons,
    about,
    divisions,
    milestones,
    labItems,
    credibility,
  };
}

export async function getShowcase(): Promise<ShowcaseProject[]> {
  "use cache";
  cacheTag("content");

  try {
    const payload = await payloadClient();
    if (!payload) return [];
    const result = await payload.find({
      collection: "projects",
      depth: 2,
      limit: 50,
      sort: "order",
      where: { _status: { equals: "published" } },
    });
    if (result.docs.length === 0) return showcaseFallback;
    return result.docs.map((doc) => toProject(doc as any));
  } catch {
    return showcaseFallback;
  }
}

export async function getProject(slug: string): Promise<ShowcaseProject | null> {
  "use cache";
  cacheTag("content");

  const all = await getShowcase();
  return all.find((project) => project.slug === slug) ?? projectBySlugFallback(slug) ?? null;
}

export async function getNextProject(slug: string): Promise<ShowcaseProject | null> {
  "use cache";
  cacheTag("content");

  const all = await getShowcase();
  const index = all.findIndex((project) => project.slug === slug);
  if (index === -1) return nextProjectFallback(slug) ?? null;
  return all[(index + 1) % all.length] ?? null;
}

export async function getContactDestinations(): Promise<ContactDestinations> {
  "use cache";
  cacheTag("content");

  const payload = await payloadClient();
  const settings: any = payload
    ? await payload.findGlobal({ slug: "site-settings", depth: 0 }).catch(() => null)
    : null;
  const socials = Array.isArray(settings?.socials)
    ? settings.socials
        .map((row: any) => ({ label: String(row?.label ?? "").trim(), url: String(row?.url ?? "").trim() }))
        .filter((row: { label: string; url: string }) => row.label && row.url)
    : [];
  return {
    email: settings?.email ?? process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? null,
    phone: settings?.phone ?? null,
    whatsapp: settings?.whatsapp ?? process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? null,
    linkedin: settings?.linkedin ?? process.env.NEXT_PUBLIC_LINKEDIN_URL ?? null,
    socials,
  };
}

export async function getEnquiryOptions(): Promise<string[]> {
  "use cache";
  cacheTag("content");

  try {
    const payload = await payloadClient();
    if (!payload) return ENQUIRY_OPTIONS_FALLBACK;
    const settings: any = await payload.findGlobal({ slug: "site-settings", depth: 0 });
    const rows = Array.isArray(settings?.contactServices) ? settings.contactServices : [];
    const options = rows.map((row: any) => String(row?.option ?? "").trim()).filter(Boolean);
    return options.length > 0 ? options : ENQUIRY_OPTIONS_FALLBACK;
  } catch {
    return ENQUIRY_OPTIONS_FALLBACK;
  }
}
