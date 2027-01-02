# Social publishing: scope and requirements

Networks in scope: Facebook Pages, Instagram and Threads through one Meta app, LinkedIn, and X.
The code in `src/lib/social/` is the transport layer. It is inert until credentials exist.

## What each network actually requires

| Network | App | Scopes | Review | Token |
|---|---|---|---|---|
| Facebook Page | Meta app | `pages_manage_posts`, `pages_read_engagement` | App review + business verification | Page token, long lived |
| Instagram | same Meta app, IG Business/Creator linked to the Page | `instagram_content_publish`, `instagram_basic` | App review | 60 day long-lived user token |
| Threads | same Meta app | `threads_basic`, `threads_content_publish` | App review | 60 day, refreshable |
| LinkedIn | LinkedIn developer app | `w_organization_social` (page) or `w_member_social` | Standard access, page admin must grant | 60 day, refreshable |
| X | X developer account | `tweet.write`, `users.read`, `offline.access` | Tier with write access | OAuth2 refresh token |

## What the APIs will and will not do

- **Facebook** can schedule itself: `published=false` plus `scheduled_publish_time`, ten minutes to seventy five days ahead. Our worker can also just post at the time.
- **Instagram and Threads have no scheduling API.** They publish when called, so the schedule lives entirely in our database and the worker makes the call at the right minute. Two steps each: create a container, then publish the container id.
- **Instagram needs media.** There is no text-only post.
- **Music is not available through any publishing API.** "Adding sound" means muxing a track you hold rights to into the video with ffmpeg before upload. Platform music libraries are app-only.
- **LinkedIn media** needs the `registerUpload` handshake, and **X media** needs the v1.1 upload endpoint. Both adapters currently refuse media rather than posting a caption that refers to an image nobody can see. That is deliberate.
- **X** posting requires a paid tier; check the current write limits before planning volume.

## Shape of the build

1. **Content store.** Payload CMS with Postgres in production, SQLite for local work. Collections: `Users` (roles: admin, editor, social manager), `Media` (with renditions), `Channels` (tokens, encrypted), `SocialPosts` (caption, per-network overrides, media, `scheduledAt`, per-network status), `Runs` (attempts, responses).
2. **Composer.** One caption, per-network overrides, per-network preview showing exactly where the caption truncates (280 on X, 500 on Threads, 2200 on Instagram).
3. **Worker.** A cron route claiming due posts with a lease, publishing each network independently, recording each result, retrying 429 and 5xx on the backoff in `schedule.ts` and never retrying a refused payload.
4. **Audio.** A licensed track library plus ffmpeg muxing on a host with binaries. Serverless functions cannot run ffmpeg reliably, so this needs a small worker host.
5. **Later.** Insights per network, a shared calendar, drafts and approvals.

## What I need from you

1. A Meta app, with business verification started (this is the long pole).
2. A LinkedIn developer app, plus admin rights on the company page.
3. An X developer account on a tier that allows posting.
4. A domain for the admin, and a decision on where the worker and Postgres live.

## Order I would build it

Transport is done. Next is the content store with roles, then the composer and previews, then the worker against Facebook and LinkedIn (least friction), then Instagram and Threads once Meta review clears, then X, then audio muxing.

## The desk as built

- **Locked by one password.** `ADMIN_PASSWORD` guards `/admin/social`, the login page at `/admin/social/login` and the connect routes under `/api/social/meta/*` and `/api/social/threads/*`. A correct password sets an httpOnly, SameSite=Lax cookie (`si_admin`, 12 hours) whose value is an expiry signed with HMAC-SHA256 keyed by the password itself, so changing the password ends every session. With no `ADMIN_PASSWORD` set the desk stays shut and says so. `/api/social/run` keeps its own `CRON_SECRET`; `/api/social/media/*` is public because the networks fetch from it without a cookie.
- **Composer.** Caption, networks, optional per-network captions (each checked against its own limit), a Nairobi-time schedule field, and media either by upload or by URL. The shared caption only has to fit the networks that did not write their own.
- **Media uploads.** Stored in `social_media` (bytea) and served from `/api/social/media/<uuid>/<name>.<ext>` with an immutable cache header. Images up to 8 MB (JPEG, PNG, WebP, GIF), MP4 up to 25 MB. The extension is kept because some networks look at it. Uploads need `DATABASE_URL`; set `NEXT_PUBLIC_SITE_URL` so the URL the networks fetch is the public origin.
- **Queue.** Each row shows its state (Scheduled, Retrying, Partly sent, Sent, Failed), the time in EAT, the networks and any per-network errors. A row that has not sent anything can be edited (same rules as a new post, which also clears previous failures) or cancelled. The edit and cancel statements re-check the lease and the sent status in SQL, so a race with the worker loses rather than half-applying.

## The dashboard

`/admin/social` is the overview and its own layout: a rail (Overview, Queue, Channels, Insights, Setup) with a bar carrying search, a 7/30/90 day range, CSV export and New post.

- **Counted, not estimated.** Published, delivery rate, scheduled and failed come from `social_posts` over the chosen period; the activity chart, the funnel (queued → attempted → published somewhere → published everywhere) and the share-by-network donut are all drawn from the same rows.
- **Audience numbers** come from `social_insights`: one row per network per day written by `GET /api/social/insights/run` (daily 02:00 UTC, `CRON_SECRET`) or the Collect now button. Each network's read API needs more than the publishing scope (page insights, `instagram_manage_insights`, `threads_manage_insights`, `r_organization_admin`, a paid X tier). A refusal is shown with the network's own message and the row keeps its nulls; nothing is filled in with a guess.
- **Insights panel** is derived from real state only: token expiry, failed deliveries, an empty queue, no connected accounts, the busiest weekday in your own history, and a note when audience snapshots have not been collected yet.
- **Search** on the queue matches captions, per-network overrides, network names, states and the networks' error text. **Export** (`/api/social/export?days=`) is a CSV behind the desk cookie.

## Analytics pages

A second rail group, **Analytics**, holds four pages, each honest about its source:

- **Audience** (`/admin/social/audience`): followers, net growth, reach and a followers-over-time line per network, all from `social_insights`. A missing number stays a dash; a network that reports no reach is named, not estimated.
- **Engagement** (`/admin/social/engagement`): engagements, engagement rate (engagements ÷ reach), the most engaged network and a per-day line per network. Per-post engagement is not pulled yet and the page says so.
- **Best Times** (`/admin/social/best-times`): a weekday × hour heatmap (Nairobi time) of when sent posts actually went out, plus busiest day and hour. It is publishing rhythm, not audience activity; the page states that.
- **Hashtags** (`/admin/social/hashtags`): tags parsed from sent captions and per-network overrides (case-insensitive), with counts, networks and last use. Performance per tag needs per-hashtag metrics the networks no longer expose.

All four respect the top bar's 7/30/90 day range and share the desk's empty states: no database, table missing, or no snapshots collected yet.

## Connecting LinkedIn

`/api/social/linkedin/start` and `/api/social/linkedin/callback` are the connect flow, built the same way as Meta and Threads (state in an httpOnly cookie, checked at callback). It needs `LINKEDIN_CLIENT_ID` and `LINKEDIN_CLIENT_SECRET` from the LinkedIn app that owns **Share on LinkedIn**; the redirect URL registered in that app's Auth tab must match `<site>/api/social/linkedin/callback` (pin it with `LINKEDIN_REDIRECT_URI` if the origin varies).

- Default scopes: `openid profile w_member_social`, which posts to the personal profile.
- Set `LINKEDIN_SCOPES` to add `w_organization_social r_organization_admin r_organization_social` once the **Community Management API** is approved on the app. With that, the callback finds the company pages the member administers and stores the page (first organisation) instead of the personal profile; the same scopes feed the LinkedIn insights collector.
- One LinkedIn channel is kept at a time (`keepOnlyChannel`), because the desk targets one channel per network. Reconnecting replaces it.
- Tokens last 60 days; the Channels page shows the countdown. A refresh token is stored only if LinkedIn returns one (not used yet).
- Text and link posts go straight to `/rest/posts`. An image is three steps: `initializeUpload`, PUT the bytes (fetched from the post's public media URL), then the post with `content.media.id`. Video is refused rather than half-published. The post urn is read from the `x-restli-id` response header.

### Two LinkedIn apps, because LinkedIn insists

LinkedIn only grants the **Community Management API** to an application that carries no other product ("This API product requires that it be the only product on the application"). Requesting it on the app that already has Share on LinkedIn is refused with exactly that message. So the full setup is two apps:

1. **Share on LinkedIn app** (already created): personal profile posting. Default scopes `openid profile w_member_social`.
2. **Community Management API app** (new, nothing else on it): company page posting and the LinkedIn insights. Point `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` at this app and set `LINKEDIN_SCOPES="r_basicprofile r_organization_followers r_organization_social rw_organization_admin w_member_social w_organization_social"`.

What each permission does for the desk: `rw_organization_admin` finds the pages the member administers (organizationalEntityAcls) and reads followers; `w_organization_social` creates posts as the page; `r_organization_social` reads share statistics; `r_organization_followers` reads follower counts; `r_basicprofile` gives the member profile through /v2/me (this app has no OpenID product, so /v2/userinfo is refused); `w_member_social` posts to the personal profile. The `*_feed` permissions (w_organization_social_feed, r_organization_social_feed, w_member_social_feed) only cover comments, reactions and likes on /socialActions and socialMetadata. They cannot create a post and do not replace the six above.

For the second app: create it under the same company (Stunning Infant), verify it against the Stunning Infant LinkedIn Page (you must be a page admin), request only Community Management API, and add `<site>/api/social/linkedin/callback` to its Auth tab. While it is on Development Tier it works for the app's admins and the page's admins; LinkedIn's review unlocks it for everyone.

The callback does not depend on `userinfo`: a Community-only token refuses it, so the profile is read from `/v2/me` with `r_basicprofile` instead, and the organisation is found from the token's own role ACLs (`organizationalEntityAcls?q=roleAssignee&role=ADMINISTRATOR`). With no page and no profile the callback says so instead of storing a broken channel.

- **Triggering the publisher on Vercel Hobby.** Hobby teams may only schedule crons that run once a day, so `vercel.json` keeps just the daily insights job. The five-minute tick for `/api/social/run` is the GitHub Actions workflow `.github/workflows/social-publish.yml`; add `CRON_SECRET` (the same value as the Vercel env var) under the repository's Settings -> Secrets and variables -> Actions. Any other scheduler that sends `Authorization: Bearer <CRON_SECRET>` every five minutes works too.
