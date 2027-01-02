# Infant: the AI project assistant

Infant is the studio's intake assistant. Every "Start a project" button on the site opens a chat with it; a
conversation turns an idea into a structured brief that lands in the desk at `/admin/social/leads`, ready for
Macleans to follow up.

## What it can do

Infant runs on Claude (Anthropic Messages API, streaming, tool use) and has four tools. Each returns a plain
result the model must report honestly, so it can never claim something happened when it did not.

| Tool | What it does | Guard rail |
| --- | --- | --- |
| `save_lead` | Upserts the brief in `infant_leads`: name, email, phone, project type, summary, requirements, budget range, timeline. | Only after the visitor confirms the summary. First save also emails the studio inbox when Resend is configured. |
| `email_brief` | Emails the visitor a copy of their saved brief through Resend. | Returns `sent: true` only when Resend accepted it; on any failure Infant tells the visitor the copy could not be sent and that Macleans will send it directly. |
| `request_call` | Records the day and time the visitor suggested in `call_slot` / `call_note`. | It is a request, not a booking: Infant says Macleans will confirm the time. |
| `draft_proposal` | Saves a structured proposal outline (`proposal` jsonb): scope, deliverables, phases, assumptions, pricing note. | Internal draft for Macleans to review and finalise, never presented as a quote. Pricing is "to be confirmed by Macleans"; Infant never invents amounts. |

Infant answers questions only from the site's own content (`src/content/site.ts` and `projects.ts`), rebuilt
into its system prompt by `src/lib/infant/knowledge.ts`. It never invents prices, timelines, testimonials,
certifications or results; unknown questions are answered with "Macleans can answer that directly".

## Where things live

- `src/lib/infant/anthropic.ts`: minimal streaming client, model lookup (`INFANT_MODEL` or newest Sonnet the key can use).
- `src/lib/infant/prompt.ts`: persona, conversation rules, honesty rules, studio facts, saved-lead state.
- `src/lib/infant/tools.ts`: tool schemas and execution.
- `src/lib/infant/chat.ts`: one turn: rate limit, history, tool loop, transcript persistence.
- `src/lib/infant/store.ts`: Postgres access (`infant_leads`, `infant_messages`, same `DATABASE_URL` as the social layer).
- `src/lib/infant/notify.ts`: Resend emails (studio alert and visitor copy).
- `src/app/api/infant/chat/route.ts`: POST endpoint, newline-delimited JSON events (`delta`, `status`, `error`, `done`).
- `src/components/infant/`: `InfantProvider` (overlay + `useInfant().open()`), `InfantChat`, `useInfantChat`.
- `src/app/start/page.tsx`: full-page version of the chat, shareable at `/start`.
- `src/app/admin/social/(desk)/leads/`: leads list, lead detail (brief, proposal, transcript, status), status action.
- `src/app/api/social/leads/export/route.ts`: CSV export, behind the desk cookie.
- `db/schema.sql`: `infant_leads` and `infant_messages` tables.

## Behaviour and limits

- "Start a project" (desktop nav and mobile menu) opens the overlay. Without `ANTHROPIC_API_KEY` at build time
  the button keeps its old job and scrolls to the contact form; `/start` shows an honest "not switched on yet" panel.
- Rate limit: 30 messages per IP per 10 minutes. Session cap: 60 stored messages. Message cap: 2,000 characters.
- Tool loop: up to 6 model calls per turn, 900 output tokens per call.
- If Claude errors, the visitor sees a plain message pointing at the contact form. The user message stays in the
  transcript and consecutive user turns are merged before the next request, so the conversation recovers.
- The visitor's session id lives in `sessionStorage`; "New chat" mints a fresh one.

## Environment

| Key | Needed for |
| --- | --- |
| `ANTHROPIC_API_KEY` | Turning Infant on. Unset means the chat is off and the CTA falls back to the contact form. |
| `INFANT_MODEL` | Optional. Pins a Claude model id; otherwise the newest Sonnet available to the key is used. |
| `RESEND_API_KEY` | Emailing the visitor a copy of the brief and alerting the studio inbox. |
| `CONTACT_TO_EMAIL` | Studio inbox for new-brief alerts (and reply-to for visitor copies). |
| `CONTACT_FROM_EMAIL` | Verified sender, e.g. `Stunning Infant <hello@yourdomain>`. |
| `DATABASE_URL` | Already set for the social desk; run `db/schema.sql` to add the two Infant tables. |

## Local verification (no real Claude key needed)

`ANTHROPIC_BASE_URL` and `RESEND_API_URL` can point at local mocks. With a local Postgres carrying
`db/schema.sql`, start the app with `ANTHROPIC_API_KEY=test-key ANTHROPIC_BASE_URL=http://127.0.0.1:8787`
and drive `/api/infant/chat` or the UI. Verified flows: streamed replies, save_lead with every field,
email_brief success and honest failure, request_call, draft_proposal, draft-before-save refusal, upstream error
recovery, rate limit and validation, admin list/search/status/CSV, overlay and mobile layout.
