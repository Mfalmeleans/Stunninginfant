import type { ProjectMedia } from "@/content/projects";

/** The shapes the section components read. Nothing here knows about Payload. */

export type AboutContent = {
  bio: string[];
  portrait: ProjectMedia | null;
  cv: ProjectMedia | null;
};

export type ServiceDivision = {
  title: string;
  blurb: string;
  items: { title: string; detail: string }[];
};

export type Milestone = {
  period: string;
  title: string;
  organisation: string;
  detail: string;
};

export type LabStage = "idea" | "prototype" | "live";

export type LabItem = {
  title: string;
  stage: LabStage;
  detail: string;
  link: string;
};

export type Testimonial = {
  quote: string;
  name: string;
  role: string;
};

export type Partner = {
  name: string;
  logo: ProjectMedia | null;
  url: string;
};

export type Certification = {
  name: string;
  issuer: string;
  year: string;
};

export type CredibilityContent = {
  testimonials: Testimonial[];
  partners: Partner[];
  certifications: Certification[];
};

export const emptyAbout: AboutContent = { bio: [], portrait: null, cv: null };
export const emptyCredibility: CredibilityContent = { testimonials: [], partners: [], certifications: [] };
