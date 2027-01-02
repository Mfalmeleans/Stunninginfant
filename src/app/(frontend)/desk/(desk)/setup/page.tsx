import { Card } from "../_components/ui";

const GROUPS: Array<{
  title: string;
  note?: string;
  items: Array<{ key: string; why: string }>;
}> = [
  {
    title: "Core",
    items: [
      { key: "DATABASE_URL", why: "Channels, the queue, uploaded media and daily insights all live in Postgres. Run db/schema.sql once." },
      { key: "ADMIN_PASSWORD", why: "Unlocks this desk and the connect routes. Leave it empty and the desk stays shut." },
      { key: "SOCIAL_TOKEN_KEY", why: "32 byte base64 key. Encrypts access tokens at rest; without it tokens are stored in clear." },
      { key: "CRON_SECRET", why: "Bearer secret for /api/social/run (every 5 minutes) and /api/social/insights/run (daily 02:00 UTC)." },
      { key: "NEXT_PUBLIC_SITE_URL", why: "Public origin for uploaded media URLs and OAuth callbacks." },
    ],
  },
  {
    title: "Infant — AI project assistant",
    note: "Powers the chat behind Start a project. Without the Claude key the button falls back to the contact form.",
    items: [
      { key: "ANTHROPIC_API_KEY", why: "Claude API key for Infant. Unset means the chat stays off and the CTA scrolls to the contact form." },
      { key: "INFANT_MODEL", why: "Optional. Pins a Claude model id; otherwise Infant picks the newest Sonnet the key can use." },
      { key: "RESEND_API_KEY", why: "Sends the visitor a copy of their brief and alerts the studio inbox when a brief is saved." },
      { key: "CONTACT_TO_EMAIL", why: "Studio inbox that receives new-brief alerts and replies to visitors." },
      { key: "CONTACT_FROM_EMAIL", why: "Verified sender for Infant's emails, e.g. Stunning Infant <hello@yourdomain>." },
    ],
  },
  {
    title: "Meta — Facebook Pages, Instagram, Threads",
    note: "One Meta app covers all three. App review and business verification gate the publishing scopes.",
    items: [
      { key: "META_APP_ID", why: "Meta app id used by both the Page/Instagram and Threads handshakes." },
      { key: "META_APP_SECRET", why: "Meta app secret, exchanged for tokens at callback time." },
      { key: "META_REDIRECT_URI", why: "Defaults to <site>/api/social/meta/callback. Must match the Meta app settings exactly." },
      { key: "THREADS_REDIRECT_URI", why: "Defaults to <site>/api/social/threads/callback. Must match the Threads app settings exactly." },
    ],
  },
  {
    title: "LinkedIn",
    note: "Share on LinkedIn covers a personal profile. A company page and the audience numbers need the Community Management API, which LinkedIn grants only to an app that carries no other product: create a second app for it, put its client id and secret here, and set LINKEDIN_SCOPES.",
    items: [
      { key: "LINKEDIN_CLIENT_ID", why: "Client id of the LinkedIn app that owns Share on LinkedIn." },
      { key: "LINKEDIN_CLIENT_SECRET", why: "Client secret, exchanged for the 60 day token at callback time." },
      { key: "LINKEDIN_REDIRECT_URI", why: "Defaults to <site>/api/social/linkedin/callback. Must match the app's Auth tab exactly." },
      { key: "LINKEDIN_SCOPES", why: "Optional. Defaults to openid profile w_member_social (Share app). For the Community Management app set r_basicprofile r_organization_followers r_organization_social rw_organization_admin w_member_social w_organization_social. The *_feed permissions only cover comments and reactions, not posting." },
    ],
  },
  {
    title: "X",
    note: "The publishing adapter exists; there is no connect flow yet.",
    items: [{ key: "X_CLIENT_ID", why: "Needed for the OAuth flow that has not been built." }],
  },
];

export default function SetupPage() {
  return (
    <>
      <div>
        <p className="eyebrow">Setup</p>
        <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] tracking-[-0.02em]">What the desk is running on.</h1>
        <p className="mt-1 max-w-2xl text-[14px] text-ink-dim">
          Presence only. Values are never shown here, and nothing on this page can change them.
        </p>
      </div>

      <div className="mt-6 grid gap-4">
        {GROUPS.map((group) => (
          <Card key={group.title} eyebrow="Environment" title={group.title}>
            {group.note ? <p className="mt-2 text-[13px] leading-relaxed text-ink-dim">{group.note}</p> : null}
            <ul className="mt-4 grid gap-3">
              {group.items.map((item) => {
                const set = Boolean(process.env[item.key]?.trim());
                return (
                  <li key={item.key} className="flex gap-3 rounded-xl border border-hairline bg-surface-2 p-3.5">
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${set ? "bg-[#63d68f]" : "bg-ink-dim/50"}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-[13px]">
                        <code className="text-ink">{item.key}</code>
                        <span className={`text-[11px] uppercase tracking-[0.16em] ${set ? "text-[#63d68f]" : "text-ink-dim"}`}>
                          {set ? "set" : "missing"}
                        </span>
                      </p>
                      <p className="mt-1 text-[12px] leading-relaxed text-ink-dim">{item.why}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}

        <Card eyebrow="Once" title="Database and schedule">
          <ul className="mt-3 grid gap-2 text-[13px] leading-relaxed text-ink-dim">
            <li>
              <code className="text-ink">db/schema.sql</code> creates social_channels, social_posts, social_media and social_insights.
            </li>
            <li>
              <code className="text-ink">vercel.json</code> runs <code className="text-ink">/api/social/insights/run</code> once a day.
              Vercel Hobby only allows daily crons, so <code className="text-ink">/api/social/run</code> is ticked every five minutes by the
              GitHub Actions workflow <code className="text-ink">.github/workflows/social-publish.yml</code>, which needs the same{" "}
              <code className="text-ink">CRON_SECRET</code> saved as a repository secret.
            </li>
          </ul>
        </Card>
      </div>
    </>
  );
}
