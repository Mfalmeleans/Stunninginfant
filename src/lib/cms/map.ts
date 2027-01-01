import type { SectionShell, ServiceGroup } from "@/content/site";
import type { Comparison, ComparisonFrame } from "@/content/transformation";
import type {
  AboutContent,
  Certification,
  CredibilityContent,
  LabItem,
  LabStage,
  Milestone,
  Partner,
  ServiceDivision,
  Testimonial,
} from "@/content/sections";
import type { ProjectMedia, ShowcaseProject } from "@/content/projects";

/**
 * Payload documents in, the shapes the existing components already expect out.
 * Nothing here renders: the point is that no component has to learn what a
 * Payload document looks like.
 */

type MediaDoc = {
  url?: string | null;
  alt?: string | null;
  caption?: string | null;
  width?: number | null;
  height?: number | null;
  sizes?: Record<string, { url?: string | null; width?: number | null; height?: number | null }> | null;
};

const ACCENTS: Record<string, string> = {
  violet: "var(--color-violet)",
  cyan: "var(--color-cyan)",
  ink: "var(--color-ink)",
};

export function toMedia(doc: MediaDoc | number | null | undefined): ProjectMedia | null {
  if (!doc || typeof doc !== "object" || !doc.url) return null;
  const width = doc.width ?? undefined;
  const height = doc.height ?? undefined;
  const ratio = width && height ? width / height : 1;
  return {
    src: doc.url,
    alt: doc.alt ?? "",
    orientation: ratio > 1.2 ? "landscape" : ratio < 0.83 ? "portrait" : "full",
    ...(doc.caption ? { caption: doc.caption } : {}),
    ...(width ? { width } : {}),
    ...(height ? { height } : {}),
  };
}

const text = (value: unknown): string | null =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : null;

const list = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.map((item) => (typeof item === "string" ? item : (item as { name?: string })?.name ?? "")).filter(Boolean)
    : [];

export function toProject(doc: Record<string, any>): ShowcaseProject {
  const gallery = Array.isArray(doc.gallery)
    ? doc.gallery.map((row: any) => toMedia(row?.image)).filter((media: ProjectMedia | null): media is ProjectMedia => Boolean(media))
    : [];

  return {
    slug: String(doc.slug ?? ""),
    name: String(doc.name ?? ""),
    category: text(doc.category) ?? "",
    focus: text(doc.focus) ?? "",
    filters: list(doc.filters),
    status: (doc.projectStatus ?? "to confirm") as ShowcaseProject["status"],
    monogram: text(doc.monogram) ?? "",
    accent: ACCENTS[doc.accent as string] ?? ACCENTS.violet,
    year: text(doc.year),
    role: text(doc.role),
    cover: toMedia(doc.cover),
    gallery,
    overview: text(doc.overview),
    challenge: text(doc.challenge),
    strategy: text(doc.strategy),
    solution: text(doc.solution),
    contribution: text(doc.contribution),
    technologies: list(doc.technologies),
    results: Array.isArray(doc.results)
      ? doc.results
          .map((row: any) => ({ label: text(row?.label) ?? "", value: text(row?.value) ?? "" }))
          .filter((row: { label: string; value: string }) => row.label && row.value)
      : [],
    url: text(doc.url),
    urlLabel: text(doc.urlLabel),
  };
}

type SectionRow = { key: string; enabled?: boolean | null };

/** Section order and visibility come from one ordered array in the admin. */
export function orderSections(rows: SectionRow[] | null | undefined): string[] {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  return rows.filter((row) => row?.key && row.enabled !== false).map((row) => row.key);
}

/**
 * One section shell per key. A section with no title and no lede is dropped
 * entirely rather than rendered as an empty band, and the placeholder line is
 * only shown when there is genuinely nothing behind it yet.
 */
export function toSections(
  home: Record<string, any> | null,
  pendingFor: Record<string, string>,
): SectionShell[] {
  if (!home) return [];
  const keys = orderSections(home.sections);

  return keys
    .map((key) => {
      const group = home[key] ?? {};
      const title = text(group.title);
      const lede = text(group.lede);
      if (!title && !lede) return null;
      return {
        id: key,
        label: text(group.label) ?? key,
        title: title ?? "",
        lede: lede ?? "",
        pending: "",
      } satisfies SectionShell;
    })
    .filter((section): section is SectionShell => Boolean(section));
}

export function toServiceGroups(divisions: any[] | null | undefined): ServiceGroup[] {
  if (!Array.isArray(divisions)) return [];
  return divisions
    .map((division) => ({
      title: text(division?.title) ?? "",
      blurb: text(division?.blurb) ?? "",
      items: Array.isArray(division?.items)
        ? division.items.map((item: any) => text(item?.title) ?? "").filter(Boolean)
        : [],
    }))
    .filter((group) => group.title);
}

const frameOf = (row: any, fallback: string): ComparisonFrame | null => {
  const media = toMedia(row?.image);
  if (!media) return null;
  return {
    label: text(row?.label) ?? fallback,
    note: text(row?.note) ?? "",
    src: media.src,
    alt: media.alt || text(row?.label) || fallback,
    ...(media.width ? { width: media.width } : {}),
    ...(media.height ? { height: media.height } : {}),
  };
};

/**
 * Before-and-after pairs for the transformation section. A pair without both
 * images is dropped rather than rendered as a half-empty frame.
 */
export function toComparisons(home: Record<string, any> | null): Comparison[] {
  const group = home?.transformation;
  const rows = Array.isArray(group?.comparisons) ? group.comparisons : [];
  const conceptLabel = text(group?.conceptLabel) ?? "";
  return rows
    .map((row: any) => {
      const before = frameOf(row?.before, "Before");
      const after = frameOf(row?.after, "After");
      if (!before || !after) return null;
      return {
        title: text(row?.title) ?? "",
        summary: text(row?.summary) ?? "",
        conceptLabel,
        before,
        after,
      } satisfies Comparison;
    })
    .filter((row: Comparison | null): row is Comparison => Boolean(row));
}

// ---------------------------------------------------------------- sections

const paragraphs = (value: unknown): string[] =>
  typeof value === "string"
    ? value
        .split(/\n{2,}/)
        .map((block) => block.trim())
        .filter(Boolean)
    : [];

export function toAbout(home: Record<string, any> | null): AboutContent {
  const group = home?.about ?? {};
  return {
    bio: paragraphs(group.bio),
    portrait: toMedia(group.portrait),
    cv: toMedia(group.cv),
  };
}

export function toDivisions(home: Record<string, any> | null): ServiceDivision[] {
  const rows = Array.isArray(home?.services?.divisions) ? home.services.divisions : [];
  return rows
    .map((division: any) => ({
      title: text(division?.title) ?? "",
      blurb: text(division?.blurb) ?? "",
      items: Array.isArray(division?.items)
        ? division.items
            .map((item: any) => ({ title: text(item?.title) ?? "", detail: text(item?.detail) ?? "" }))
            .filter((item: { title: string }) => item.title)
        : [],
    }))
    .filter((division: ServiceDivision) => division.title);
}

export function toMilestones(home: Record<string, any> | null): Milestone[] {
  const rows = Array.isArray(home?.experience?.milestones) ? home.experience.milestones : [];
  return rows
    .map((row: any) => ({
      period: text(row?.period) ?? "",
      title: text(row?.title) ?? "",
      organisation: text(row?.organisation) ?? "",
      detail: text(row?.detail) ?? "",
    }))
    .filter((row: Milestone) => row.title);
}

const STAGES: LabStage[] = ["idea", "prototype", "live"];

export function toLabItems(home: Record<string, any> | null): LabItem[] {
  const rows = Array.isArray(home?.lab?.items) ? home.lab.items : [];
  return rows
    .map((row: any) => ({
      title: text(row?.title) ?? "",
      stage: (STAGES.includes(row?.stage) ? row.stage : "idea") as LabStage,
      detail: text(row?.detail) ?? "",
      link: text(row?.link) ?? "",
    }))
    .filter((row: LabItem) => row.title);
}

export function toCredibility(home: Record<string, any> | null): CredibilityContent {
  const group = home?.credibility ?? {};
  const testimonials: Testimonial[] = (Array.isArray(group.testimonials) ? group.testimonials : [])
    .filter((row: any) => row?.approved === true && text(row?.quote))
    .map((row: any) => ({
      quote: text(row?.quote) ?? "",
      name: text(row?.name) ?? "",
      role: text(row?.role) ?? "",
    }));
  const partners: Partner[] = (Array.isArray(group.partners) ? group.partners : [])
    .map((row: any) => ({ name: text(row?.name) ?? "", logo: toMedia(row?.logo), url: text(row?.url) ?? "" }))
    .filter((row: Partner) => row.name);
  const certifications: Certification[] = (Array.isArray(group.certifications) ? group.certifications : [])
    .map((row: any) => ({
      name: text(row?.name) ?? "",
      issuer: text(row?.issuer) ?? "",
      year: text(row?.year) ?? "",
    }))
    .filter((row: Certification) => row.name);
  return { testimonials, partners, certifications };
}
