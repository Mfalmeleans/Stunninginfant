import { projects, services, site } from "@/content/site";
import { showcase } from "@/content/projects";

/**
 * The facts Infant is allowed to speak from, built from the same content
 * files that render the public site. If a fact is not here, Infant says it
 * doesn't know instead of guessing.
 */
export function studioKnowledge(): string {
  const lines: string[] = [];

  lines.push(
    `Studio: ${site.name}. Founder: ${site.owner}. What it is: ${site.role}, based in ${site.location}.`,
  );
  lines.push(`Tagline: "${site.tagline}"`);
  lines.push(`Positioning: "${site.positioning}"`);
  lines.push("");
  lines.push("Services, in two divisions:");
  for (const group of services) {
    lines.push(`- ${group.title}: ${group.blurb}`);
    for (const item of group.items) lines.push(`  - ${item}`);
  }
  lines.push("");
  lines.push("Selected projects published on the site:");
  for (const project of showcase) {
    lines.push(`- ${project.name} (${project.category}; status: ${project.status})`);
    lines.push(`  Focus: ${project.focus}`);
    if (project.overview) lines.push(`  Overview: ${project.overview}`);
    if (project.technologies.length) lines.push(`  Technologies: ${project.technologies.join(", ")}`);
    if (project.url) lines.push(`  Link: ${project.url}`);
  }
  const listed = new Set(showcase.map((project) => project.name));
  for (const project of projects) {
    if (!listed.has(project.name)) {
      lines.push(`- ${project.name} (${project.status}): ${project.focus}`);
    }
  }
  lines.push("");
  lines.push(
    "Not published anywhere on the site: prices, price lists, delivery guarantees, client testimonials, certifications, awards, team size, or results figures. Never state or imply any of these.",
  );

  return lines.join("\n");
}
