export type NavItem = { label: string; href: string };

export type ServiceGroup = {
  title: string;
  blurb: string;
  items: string[];
};

export type Project = {
  name: string;
  focus: string;
  filters: string[];
  status: "live" | "in development" | "concept" | "to confirm";
  href?: string;
};

export const site = {
  name: "Stunning Infant",
  owner: "Macleans Serede",
  role: "Digital innovation studio",
  tagline: "Building Digital Experiences. Empowering Businesses. Creating Impact.",
  positioning: "Technology meets business. Ideas become experiences. Innovation creates impact.",
  location: "Nairobi, Kenya",
} as const;

export const nav: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/#about" },
  { label: "Services", href: "/#services" },
  { label: "Portfolio", href: "/#work" },
  { label: "Experience", href: "/#experience" },
  { label: "Contact", href: "/#contact" },
];

export const hero = {
  heading: ["Ideas.", "Technology.", "Impact."],
  support:
    "I build digital solutions, develop business opportunities and transform ambitious ideas into practical, scalable experiences.",
  primary: { label: "Explore my work", href: "/#work" },
  secondary: { label: "Let's collaborate", href: "/#contact" },
} as const;

export const services: ServiceGroup[] = [
  {
    title: "Technology and digital",
    blurb:
      "The build side: sites, products and systems that hold up in daily use.",
    items: [
      "Website design and development, including e-commerce",
      "Custom software, dashboards and portals",
      "Digital transformation and system integration",
      "AI and business automation, including CRM and ERP",
      "IT infrastructure, support and security",
    ],
  },
  {
    title: "Business and strategy",
    blurb:
      "The usefulness side: making what we build pay for itself.",
    items: [
      "Business development and consultancy",
      "Digital marketing and brand strategy",
      "Business process optimisation",
      "Project and programme management",
      "Entrepreneurship and innovation consultancy",
      "Digital skills training",
      "Partnerships and growth planning",
    ],
  },
];

export const projects: Project[] = [
  {
    name: "Edulink360",
    focus:
      "School management SaaS: administration, term billing, fee management, payment tracking and receipts",
    filters: ["Software and Web", "Digital Transformation"],
    status: "live",
  },
  {
    name: "Mackeldi Corporation",
    focus:
      "Digital innovation and business venture building technology-enabled opportunity for smallholder agricultural communities",
    filters: ["Business and Entrepreneurship", "Marketing and Branding"],
    status: "live",
  },
  {
    name: "Hospitality Loop",
    focus: "Website design and development for a hospitality-focused business",
    filters: ["Software and Web", "Marketing and Branding"],
    status: "live",
  },
  {
    name: "Serenity Beacon Trust",
    focus:
      "Community organisation: gender-based violence prevention, child education and mentorship, climate action, community health",
    filters: ["Social Impact", "Marketing and Branding"],
    status: "live",
  },
  {
    name: "Tana River Excellence Awards",
    focus:
      "Event and recognition initiative with online voting, nominee presentation, ticketing and event branding",
    filters: ["Software and Web", "Social Impact"],
    status: "live",
  },
];

export const workFilters = [
  "All",
  "Software and Web",
  "Business and Entrepreneurship",
  "Digital Transformation",
  "Marketing and Branding",
  "Social Impact",
];

export const sectionOrder = [
  "Hero",
  "Transformation",
  "About",
  "Services",
  "Selected Work",
  "Experience",
  "Innovation Lab",
  "Credibility",
  "Contact",
];

export type SectionShell = {
  id: string;
  label: string;
  title: string;
  lede: string;
  pending: string;
};

/**
 * Section shells for Phase 2. Copy here is the brief's own language, kept
 * short on purpose: Phase 4 replaces `lede` with the real content and drops
 * `pending` once the material exists.
 */
export const sections: SectionShell[] = [
  {
    id: "transformation",
    label: "Transformation",
    title: "The same business, before and after.",
    lede: "Paper processes turned into a management system. A basic website turned into a refined digital experience. Manual operations turned into an automated workflow.",
    pending: "",
  },
  {
    id: "about",
    label: "About",
    title: "A builder who understands the business behind the build.",
    lede: "Software, digital products, business strategy, marketing, digital transformation, youth technology training, programme leadership and community development. One practice, not a list of jobs.",
    pending: "",
  },
  {
    id: "services",
    label: "Services",
    title: "Two divisions, one outcome.",
    lede: "Technology and digital builds the thing. Business and strategy makes it worth building. Every service below opens into a line of detail, and each one can carry an enquiry.",
    pending: "",
  },
  {
    id: "work",
    label: "Selected work",
    title: "Five projects, told properly.",
    lede: "Edulink360, Mackeldi Corporation, Hospitality Loop, Serenity Beacon Trust and the Tana River Excellence Awards. Each case study covers the introduction, the challenge, the approach and the solution delivered.",
    pending: "",
  },
  {
    id: "experience",
    label: "Experience",
    title: "A timeline of building, training and programmes.",
    lede: "Technology work, programme management, training, business development, entrepreneurship and community impact, in the order it happened.",
    pending: "",
  },
  {
    id: "lab",
    label: "Innovation Lab",
    title: "Where the experiments live.",
    lede: "AI, automation and emerging technology, each marked honestly as an idea, a prototype or live.",
    pending: "Which experiments are public, and their status",
  },
  {
    id: "credibility",
    label: "Credibility",
    title: "Work that speaks for itself.",
    lede: "The organisations I have worked with, the certifications behind the work, and what clients say when they are happy to be quoted.",
    pending: "",
  },
  {
    id: "contact",
    label: "Contact",
    title: "Have an idea? Let's make it happen.",
    lede: "Whether you're building a business, developing a digital product, transforming an organisation or exploring a new opportunity, the first step is a conversation.",
    pending: "Phase 4 builds the form, Phase 5 wires delivery and spam protection",
  },
];

/**
 * Contact destinations, kept configurable from the environment so no component
 * has to change: NEXT_PUBLIC_CONTACT_EMAIL, NEXT_PUBLIC_WHATSAPP_NUMBER
 * (digits only, international), NEXT_PUBLIC_LINKEDIN_URL. Anything unset is
 * simply not rendered.
 */
export const contactLinks = {
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? null,
  phone: null,
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? null,
  linkedin: process.env.NEXT_PUBLIC_LINKEDIN_URL ?? null,
  socials: [] as { label: string; url: string }[],
} as const;
