import Link from "next/link";
import SiteNav from "@/components/nav/SiteNav";
import InfantChat from "@/components/infant/InfantChat";

export const metadata = {
  title: "Start a project",
  description:
    "Talk to Infant, Stunning Infant's AI project assistant, and turn your idea into a project brief in a few minutes.",
};

const STEPS = [
  "Describe what you want to build: a website, a SaaS product, an online store, a mobile app or something else.",
  "Answer a few short questions about features, budget range and timeline.",
  "Confirm the brief. Infant saves it for Macleans and can email you a copy.",
  "Ask for a call at a time that suits you, and Infant drafts a proposal outline for Macleans to review.",
];

export default function StartPage() {
  const enabled = Boolean(process.env.ANTHROPIC_API_KEY?.trim());

  return (
    <>
      <SiteNav />
      <main className="relative z-10 min-h-[100svh] pb-16 pt-28 md:pt-32">
        <div className="shell grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-12">
          <div className="max-w-xl">
            <p className="eyebrow flex items-center gap-3">
              <span aria-hidden className="h-px w-8 bg-hairline" />
              Start a project
            </p>
            <h1 className="mt-6 text-[clamp(2.2rem,5vw,3.4rem)] leading-[0.98] tracking-[-0.03em]">
              Tell Infant what you&apos;re building.
            </h1>
            <p className="mt-5 text-[15px] leading-relaxed text-ink-dim">
              Infant is the studio&apos;s AI project assistant. A short conversation is enough to turn an idea
              into a clear brief that lands with Macleans, ready for a proposal.
            </p>

            <ol className="mt-8 grid gap-3">
              {STEPS.map((step, index) => (
                <li key={step} className="flex gap-3 rounded-2xl border border-hairline bg-surface/70 p-3.5">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-violet/20 text-[11px] font-semibold text-violet">
                    {index + 1}
                  </span>
                  <span className="text-[13.5px] leading-relaxed text-ink-dim">{step}</span>
                </li>
              ))}
            </ol>

            <p className="mt-6 text-[12.5px] leading-relaxed text-ink-dim">
              Prefer to write it yourself?{" "}
              <Link href="/#contact" className="text-violet hover:underline">
                Use the contact form
              </Link>{" "}
              and Macleans will reply directly.
            </p>
          </div>

          <div className="h-[min(72svh,720px)] min-h-[540px] overflow-hidden rounded-3xl border border-hairline bg-surface shadow-2xl">
            {enabled ? (
              <InfantChat variant="page" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
                <p className="font-display text-[19px]">Infant isn&apos;t switched on yet.</p>
                <p className="text-[13.5px] leading-relaxed text-ink-dim">
                  The assistant goes live as soon as the studio adds its Claude key. In the meantime the contact
                  form reaches Macleans directly.
                </p>
                <Link href="/#contact" className="btn btn-primary mt-2">
                  Go to the contact form
                </Link>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
