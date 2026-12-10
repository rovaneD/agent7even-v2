## REPO IDENTITY — READ FIRST
This repo is the LIVE customer-facing product.
GitHub: rovaneD/agent7even-v2
Vercel project: agent7even-v2
Serves: https://www.agent7even.ai (primary) and agent7even-v2.vercel.app
Pushing to `main` deploys to production (`www.agent7even.ai`). Treat it as production.
Legacy portal `rovaneD/agent7even-app` (app.agent7even.com) is frozen — never touch it from this folder.
Before every push: run `git remote -v` and confirm it shows agent7even-v2.

---

<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:agent7even-product-rules -->
# Agent7even — Product & Workspace Rules
<!-- Last reviewed: October 4, 2026 — keep this date current at the end of every session -->

## Properties

| Property | Repo | Status |
|----------|------|--------|
| `www.agent7even.ai` | **this repo** (`rovaneD/agent7even-v2`) | **Live product.** Marketing site and app in one Next.js app. |
| `app.agent7even.com` | `~/agent7even-app/` (`rovaneD/agent7even-app`) | Legacy portal. Frozen. Do not edit or deploy from here. |
| `agent7even.com` | `~/agent7even/` (`master`) | Legacy marketing site. Redirect decision open — see `PRODUCTION_GREENLIGHT.md` §2. |

`.ai` is a replacement for both `.com` properties, not a companion. It is self-contained
and must not link to either of them.

## Ground rules
1. Never revert changes without being told to. If unsure whether a change was intentional, ask before reverting.
2. Do not port CTAs, auth links, or app URLs between repos. `.ai` is self-contained; the legacy `.com` repos are frozen. Pricing and product claims must still stay consistent wherever they appear.
3. Before any significant change, remind the user to commit what's working. After completing a feature, commit and push before moving on.
4. Source of truth: instructions in chat > CONTEXTV32.md > CONTEXTV31.md > CONTEXTV30.md > CONTEXTV29.md > CONTEXTV28.md > CONTEXTV27.md > CONTEXTV26.md > CONTEXTV25.md > CONTEXTV24.md > CONTEXTV23.md > CONTEXTV22.md > MAYA_CONTEXT_V11.md > MAYA_CONTEXT_V10.md > code in this repo.
5. At the end of every session: review and update AGENTS.md if anything changed, and ensure the latest CONTEXT version reflects all work done.

## Current product direction (do not revert)
Agent7even is a SaaS subscription platform — not a one-time project agency.

**3 subscription tiers:**
- Starter — $49/mo ($490/yr)
- Growth — $89/mo ($890/yr)
- ProAgent — $149/mo ($1,490/yr)

**Trial:** 7-day free trial on all paid tiers (`lib/billing/trialPolicy.ts`). Card collected upfront; first charge on day 8. Limits during trial: 5 AI Toolkit runs total, Brand Kit locked. Trial signal is Stripe `subscription.status === 'trialing'` — use `isProfileOnTrial()`, not plan name alone. Post-sign-up gate: `/start-trial` when profile lacks subscription (admin/owner/billing_exempt bypass via `profileBypassesSubscriptionGate()`).

**Team seats:** $15/mo per extra seat beyond plan's included seats (Starter: 1, Growth: 3, ProAgent: 5). `STRIPE_SEAT_PRICE_ID = price_1TbBQ6CjXyyqncdvakHy4jce`

**CTA standard** (this repo — internal routes, never absolute `.com` URLs):
- Nav / footer "Sign up" → `/sign-up`
- Primary marketing CTAs "Start your free trial" → `/pricing`
- Pricing — all three tiers: "Start your free trial" (trial is tier-neutral, see `lib/billing/trialPolicy.ts`)
- No "Book a free call" anywhere
- Never emit `app.agent7even.com` or `agent7even.com` in this codebase. Only exception: `hello@agent7even.com` as the Resend sender until the sending domain moves to `.ai`.

**Add-on services** are available inside the platform. No prices shown on marketing site. Design & Development and Packaging Design require scope — route to inquiry form, not order modal.

## Customer counts (verified Sep 21, 2026)

**0 active external customers.** Two historical external signups, both churned. Exclude these **internal accounts** from all customer/churn/revenue counts:

| Email | profile_id |
|-------|------------|
| `rovane@dursodesign.com` | `bfa73081-3906-4b5b-b24e-d9df3fb07384` |
| `melissa@agent7even.com` | `79a1aae2-de3c-40b1-9f8a-6142895b129b` |
| `rovdurs@gmail.com` | `f5702a77-f81f-48f7-8847-78318e428c52` |

Details: `CONTEXTV32.md` § Customer counts.

**Counting rule:** Verify customer and payment counts against **live Stripe** (subscriptions, invoices). Never infer paying status from `profiles.stripe_subscription_id` alone.

## Stripe API version
Always use `'2026-04-22.dahlia'` cast as `as any`. **Never use `'2025-04-30.basil'`** — causes build failure.

## Middleware filename
Next.js 16 uses `proxy.ts` not `middleware.ts`.
`/api/cron(.*)` and `/api/digest/generate` must stay in `isPublicRoute`. Vercel cron sends `Authorization: Bearer CRON_SECRET`, which is not a Clerk JWT — `auth.protect()` rewrites those requests to 404 (`protect-rewrite`, `token-invalid`). Route handlers still enforce the cron bearer (digest generate also accepts a signed-in workspace session).

## Key third-party notes
- **Social scheduling** — Buffer is OUT for multi-tenant publishing (verified June 4, 2026). Publer is dashboard-first, also not a multi-tenant fit. **Zernio** is the integrated publisher (`lib/social/publisher.ts`). **DPA:** Signed both sides (Trust Center, Jul 2026). **Go-live (Jul 8, 2026):** Zernio cleared for external customers' live social accounts (0 active external customers as of Sep 21, 2026). Runbook: `vendor/zernio/go_live_runbook.md`; readiness: `scripts/verify-zernio-go-live-readiness.ts`. Tenant isolation answers still in chat (non-blocking pilot). Details: `vendor/zernio/`, `zernio_social_evaluation_backlog.md`.
- **Instagram Lucide icon** — does not exist. Use `Hash` icon instead.

## This app (agent7even-v2) — live
Changes are made deliberately and committed before moving on. Pushes to `main`
deploy to production on `www.agent7even.ai` (0 active external customers as of Sep 21, 2026). The legacy portal in
`rovaneD/agent7even-app` is frozen and must not be touched from this folder.


## Atlas signup on shared Clerk (23 Sep 2026)
`user.created` treats `unsafe_metadata.product` / `public_metadata.product === "atlas"` as onboarding intent only. Atlas-only signups skip Maya profile + welcome. A pending Maya team invite still provisions and activates. Deliberate later Maya entry (`/dashboard`) calls `ensureProfileForClerkUser` and then the normal start-trial gate — no subscription is granted.

## Voix — AI receptionist (Nov 2026)
- Marketing page `/voix`; pilot form posts to `/api/voix/pilot`.
- Spa dashboard `/voix/app` (calls inbox, call detail, follow-ups) and `/voix/app/admin` (admins only: create spas, link Retell agent ids, invite staff, sample calls). Separate from the Maya `/dashboard`; no Maya subscription or profile needed.
- Access = `voix_members` rows (matched by Clerk user id, or email on first visit). Agent7even admins (`profiles.role` admin/owner) see every spa.
- Voix sign-up lives at `/voix/sign-up` and stamps `product: "voix"`; `user.created` skips Maya profile + welcome for it (same pattern as Atlas).
- Retell webhook: `POST /api/voix/retell`, verified with `RETELL_API_KEY` (the Retell key with the webhook badge). Every delivery is logged to `voix_webhook_events`. Schema: `46_voix_core.sql`, `47_voix_digest_monitoring.sql` (both applied to production Supabase on 17 Nov 2026).
- Daily digest: hourly cron `/api/cron/voix-digest` sends each spa one email per local day at `digest_hour` (default 8am) to `alert_emails`, else owners. Log in `voix_digest_log`.
- Pilot requests: `/voix` form (incl. Instagram) and calls to Voix's own sales line both land in `voix_pilot_requests` (`48_voix_pilot_requests.sql`, applied) and email the notify address; admins turn them into spas from "Spas & setup". Sales line = Retell agent id(s) in `VOIX_SALES_AGENT_ID`; its button shows when `NEXT_PUBLIC_VOIX_SALES_PHONE` is set. `NEXT_PUBLIC_VOIX_DEMO_PHONE` = the Lumen spa demo line ("Call the spa demo").
- Admin monitor `/voix/app/admin` (default tab): per-spa health, flagged calls, webhook issues. Vercel previews are SSO-protected, so Retell can only reach production.

## Current docs to read first
- `CONTEXTV32.md` — latest handoff: customer count audit, internal account exclusions, marketing copy push, PR #62 prep (September 21, 2026).
- `CONTEXTV31.md` — prior handoff: HeaderBack homepage, Maya Phase 2 (per-member sessions, MayaShell removed), schema snapshot, Vercel cron repair (Clerk + sharp), internal billing guard (September 21, 2026).
- `SESSION_2026-09-21.md` — September 2026 session log (doc audit, commits `704c316` → `b98889c`).
- `CONTEXTV30.md` — prior handoff: website-first onboarding, trial v2 (7-day tier-neutral), admin delete, Maya hub actuation, auth/homepage copy, agent schedule fixes, Agents scroll UX (July 24, 2026).
- `SESSION_2026-07-24.md` — July 20–24 session log (onboarding, trial gate, agents UX, commits through `704c316`).
- `CONTEXTV29.md` — prior handoff: post-audit Phases 1–4, autonomous schedules, billing enforcement, Maya context fixes, scroll-story homepage hero on `/` (old hero at `/lab5`) (July 20, 2026).
- `SESSION_2026-07-20.md` — July 13–20 session log (audit fixes, homepage swap, mobile auto-play hero, commits through `a3e1eca`).
- `CONTEXTV28.md` — prior handoff: full codebase audit — `resolveClerkProfile` enforced at all 45 call sites, 16 dead API routes deleted, proxy/env cleanup, pre-push guard created (July 13, 2026).
- `SESSION_2026-07-13.md` — July 13 session log (audit findings + fixes, commit 8aa8719).
- `CONTEXTV27.md` — prior handoff: production launch audit (Clerk live on `.ai`), mobile modal scroll shell, blog hydration fix, Zernio OAuth request host (July 9, 2026 evening).
- `CONTEXTV26.md` — July 9 morning: Team Phase 5 notes (assignment + approval), Activity feed previews, Foundation classification backfill, Zernio go-live runbook.
- `SESSION_2026-07-09.md` — July 9 session log (launch audit, modal scroll, blog, Zernio OAuth, commit 9791696).
- `CONTEXTV25.md` — July 6 handoff: Foundation knowledge in agent/Maya context, team workspace guards, Memory observations, Guardian theme policy.
- `SESSION_2026-07-06.md` — July 6 session log (knowledge context, Zernio/generation-floor guards, ship validation).
- `CONTEXTV24.md` — July 4 handoff: transactional email complete, Guardian proposal surface, layers v0, profile DB clean.
- `CONTEXTV23.md` — prior handoff: duplicate profile resolution, Agents run sub-pages, Foundation site snapshot, GA OAuth fix (July 3, 2026).
- `SESSION_2026-07-03.md` — July 3 session log (commits 7002bb6 … 5a2a2c1 + doc pass).
- `CONTEXTV22.md` — prior handoff: Thread 3 lifecycle v1, Phase A crop, Zernio DPA/compliance (§8), structured output views, approval count SSOT (July 2, 2026).
- `SESSION_2026-07-01.md` — July 1 session log (commits c949a77 … b889cc6 + doc pass).
- `CONTEXTV21.md` — lab5 marketing homepage hero (approval-first), FAQ/agents channels, mobile mockup fixes (June 25, 2026).
- `SESSION_2026-06-25.md` — June 25 session log (5 commits: hero rebuild, mockups, channels, mobile, approval copy).
- `CONTEXTV20.md` — Content Posting 3-step UX (hub → format picker → setup), platform formats, brand icons, back-nav rules.
- `CONTEXTV19.md` — prior handoff (image gen v1.1, video gen v1 + hardening, creative assets, brief QA).
- `CONTEXTV18.md` — prior handoff (launch prep, auth/billing, lab5 homepage, analytics/GA, Zernio connect).
- `MAYA_CONTEXT_V11.md` — Maya Phase 2 addendum (per-member sessions, MayaShell/orchestration removal, chat_sessions drop).
- `MAYA_CONTEXT_V10.md` — Maya product context (image gen UX, Assets, brief safety).
- `MAYA_CONTEXT_V09.md` — prior Maya snapshot (homepage, inbox, scheduling FAQ).
- `creative_generation_handoff.md` — v1 spec + v1.1 addendum (June 21).
- `SESSION_2026-06-23.md` — June 23 session log (Content Posting workflow UX: hub, format picker, platform previews, nav fixes).
- `SESSION_2026-06-22.md` — June 22 session log (video gen debug: Convoy HMAC, data envelope, unsigned_urls auth, reconcile endpoint, model catalog fix, generating card, pricing analysis).
- `SESSION_2026-06-21-video-generation.md` — June 21 video generation ship (async OpenRouter video, webhook, approval queue).
- `SESSION_2026-06-21.md` — June 21 session log (Assets + generation hardening ship).
- `SESSION_2026-06-20-creative-generation.md` — June 20 v1 generate ship.
- `PRODUCTION_GREENLIGHT.md` — go-live checklist for www.agent7even.ai.
- `zernio_inbox_phase_b_plan.md` — inbox Phase A/B build record (shipped June 14).
- `stage2_idea_analysis_plan.md` — Idea Analysis → Viral Hooks build record (shipped June 14).
- `SESSION_2026-06-18.md` — June 18 session log (homepage, auth, billing, analytics/GA, Zernio connect, docs).
- `SESSION_2026-06-11.md` — Foundation contamination fix, undo, reference-layer roadmap.
- `SESSION_2026-06-12.md` — June 12 session log (merge to main, Zernio/cache notes).
- `SESSION_2026-06-14.md` — June 14 session log (inbox, Stage 2, docs pass).
- `post_media_expansion_handoff.md` — scoped roadmap for crop, carousel, and video (user-supplied media; generation is separate).
- `AUDIT_FIXES_2026-06-02.md` — audit fix ledger plus follow-on testing fixes.
- `11_foundation_answers_snapshot.sql` — applied in prod (Foundation undo verified June 11).
- `12_post_assets_bucket.sql` — applied in prod (post-assets bucket).
- `14_content_posting_agent_skill.sql` — applied in prod (Content Posting agent skill).
- `16_prevent_duplicate_client_emails.sql` — applied in prod (duplicate client email guard).
- `18_idea_analysis_skill.sql` — run in Supabase if not applied (Idea Analysis agent skill).
- `19_creative_assets.sql` — creative asset library base table (**run if not applied**).
- `20_creative_assets_extend.sql` — `brief`, `qa_passed` on creative_assets (**run if not applied**).
- `21_creative_asset_folders.sql` — asset folders (**run if not applied**).
- `22_post_assets_allow_video.sql` — add `video/mp4` to post-assets bucket (**run before enabling video flag**).
- `23_creative_direction_cache.sql` — cache Creative Direction on profiles (**applied in Supabase June 23, 2026**).
- `34_foundation_site_snapshot.sql` — site snapshot columns on `profiles` (**applied**).
- `35_notifications_type_check.sql` — `approval_pending` in notifications CHECK (**applied**).
- `36_foundation_proposal_decisions.sql` — proposal user decisions (**run if not applied**).
- `37_foundation_layers.sql` — approved Foundation evolution layers (**run if not applied**).
- `41_foundation_knowledge_classification.sql` — upload purpose tags on `foundation_knowledge` (**applied Jul 8, 2026**).
- `45_agent_run_failed_notification_type.sql` — `agent_run_failed` in notifications CHECK (**run before deploying the failed-run notification, added Jul 18, 2026**).

## Key implementation notes (July 2026)
- **Canonical profile resolution:** `lib/profiles/resolveClerkProfile.ts` — use for any Clerk-scoped API route or page that reads `profiles`. Billing: `getBillingProfileForClerkUser`. Dashboard: `getDashboardProfileForClerkUser`. Analytics SSR: `getAnalyticsProfileForClerkUser`. GA OAuth: `lib/analytics/gaOAuthProfile.ts` (`saveGaOAuthTokensForClerkUser` saves by profile **id**). Never `.eq('clerk_user_id').single()` when duplicates may exist — enforced repo-wide July 13, 2026 (commit `8aa8719`); the pattern greps to zero, keep it that way.
- **Paid feature access:** API routes must use `hasPlatformAccess(profile.plan, profile.status, profile.billing_exempt)` rather than checking `profile.plan` alone. Failed payments retain the paid plan while setting `status = 'paused'`; plan-only gates let delinquent accounts invoke paid provider work.
- **Trial + subscription gate:** SSOT `lib/billing/trialPolicy.ts` (7-day, tier-neutral, day-8 charge). Gate helpers in `lib/billing/subscriptionGate.ts`; checkout recovery in `activateCheckoutSession.ts`. Every `/dashboard/*` route (layout) and Maya chat, campaign generate, and inbox draft-reply use `loadMayaProductAccess()` — the same decision as the home page (`mayaAccessAfterProfile`). Missing subscription redirects to `/start-trial` or returns 403. Admin/owner/billing_exempt and team members still pass via `profileBypassesSubscriptionGate()` / `isTeamMember`.
- **Website-first onboarding:** `POST /api/foundation/onboard-from-website` → confirm (`FoundationOnboardConfirm`) → `POST /api/foundation/complete-onboarding`. Core: `onboardFromWebsite.ts`, `synthesizeOnboardingAnswers.ts`, `runFoundationGeneration.ts`.
- **Admin delete account:** `lib/admin/deleteClientAccount.ts` + `POST /api/admin/clients/[id]/delete`. Guards: no self-delete, no admin/owner, no owner with team. UI in `ClientHealthView` + `ClientDetail`.
- **Autonomous agent schedules:** `lib/agents/ensureDefaultAgentSchedules.ts` seeds `agent_schedules` when Foundation completes (+ Agents page backfill). Cron always advances `next_run_at` via `advanceAgentScheduleNextRun`; `reconcileStaleAgentSchedules` on Agents page load. Pause/resume: `PATCH /api/agents/schedules/[id]`; UI in `AgentCommandCenter` SchedulesPanel. Cron skips paused/churned users (`run-scheduled-agents`).
- **Auto vs approval outputs:** `autonomyLevel: 'autonomous'` agents save outputs as approved — not in approval queue. Find in scorecard / Recent outputs / `/dashboard/agents/[id]/outputs`. Pending queue SSOT remains `pendingApprovals.ts`.
- **Maya sessions:** `maya_sessions.user_id` = acting profile id (`app/dashboard/layout.tsx` → `p.id`). Teammates see their own sessions only. `chat_sessions` table dropped (Aug 2026). `MayaShell` / `runOrchestration()` removed — see `MAYA_CONTEXT_V11.md`.
- **Maya page context:** `hooks/useMayaContext.ts` snapshots to `window.__MAYA_CANVAS_CONTEXT__` for late listeners. `DashboardShell` clears `canvasData` during render on pathname change (not in an effect). `MayChatPanel` waits for rich `canvasData` before greeting; re-greets on nav if user hasn't typed.
- **Marketing homepage hero:** `/` renders `HomepageLeftHeaderBack` (`app/design-concept/homepage-left-header-back/`) — left-aligned copy, `HeaderBack.jpg` backdrop, static dashboard mockup. Scroll-story variant B preserved at `/design-concept/homepage-site-brand-b`. Legacy hero at `/lab5`.
- **Vercel crons:** `vercel.json` schedules six routes; `proxy.ts` must keep `/api/cron(.*)` and `/api/digest/generate` public (Clerk otherwise 404s cron bearer). Handlers require `CRON_SECRET`. `sharp` is `serverExternalPackages` + lazy-loaded — do not static-import image compress into cron import chains. Verify: `scripts/verify-cron-public-proxy.ts`.
- **Supabase (prod):** project `jianzyolobriaqpttamt`. Free tier auto-pauses after inactivity — upgrade to Pro for production safety. Schema SSOT: `db/schema_live_2026-08-21.sql`; refresh via `scripts/pg-dump-schema.sh`.
- **Analytics / cookie chrome:** `components/analytics/DeferredChrome.tsx` — cookie banner + GA only outside app prefixes (`/dashboard`, `/admin`, `/foundation`, `/maya`, `/sign-in`, `/sign-up`, `/start-trial`). Vercel Analytics sitewide.
- **Agent guided setup:** dedicated run pages at `/dashboard/agents/[agentId]/run` — not modals on Command Center hub (`lib/agents/guidedSetup.ts`).
- **Pending approval count SSOT:** `lib/agents/pendingApprovals.ts` — count/list from `agent_outputs.status = 'pending_approval'`. Used by dashboard brief, lifecycle bar, sidebar badge, Agents Command Center, digest generate, and approvals API. Do not reintroduce `Math.max` with `daily_digests.approvals` or parallel `agent_tasks`-only counts for surfacing.
- **Foundation competitors:** store as `string[]` via `lib/foundation/competitorsArray.ts` — never comma-split prose into slots.
- **Structured approval views:** Campaign Builder, Ad Variations, Email Sequence use dedicated parsers + view components in `lib/agents/*Parse.ts` and `components/agents/*OutputView.tsx`.
- **Foundation site snapshot:** `34_foundation_site_snapshot.sql` + `lib/foundation/siteSnapshot.ts` — separate from guarded Phase 1 answers; enable via `site_snapshot_enabled`.
- **Foundation Intelligence:** Observer changelog (`32_foundation_changelog.sql`) → Guardian proposals (`33_foundation_proposals.sql`) → user proposal surface (`36`/`37` + `FoundationProposalsPanel.tsx`). Thresholds: `lib/foundation/guardian/guardianConfig.ts`. Batch: `scripts/run-foundation-guardian.ts`.
- **Dashboard modals (mobile):** Tall forms use `components/ui/DashboardModal.tsx` (`DashboardModalShell` + `DashboardModalScrollBody`) — `max-h-[90dvh]` with scrollable body. Do not use bare `overflow-hidden` on modal panels without a scroll region.
- **Production readiness:** `npx tsx scripts/verify-production-readiness.ts --production-only` — live `.ai` checks without failing on local test keys. Step-by-step launch: `PRODUCTION_LAUNCH_SESSION.md`.

## Current visual-system rules
- Primary CTAs, links, focus, and selected actions use blue `#3B82F6`.
- Pink `#F5349B` is reserved for the logo and restrained accent moments (e.g. “Maya” in hero).
- Standard dashboard cards use white surfaces, `rounded-2xl`, `border-gray-100`, and no default shadow.
- Marketing homepage cards (`.lcard`, `.use`) use white surfaces, cropped product UI widgets at bottom — see `CONTEXTV18.md`.
- Live homepage hero (`/`) uses HeaderBack left-aligned layout — static dashboard mockup, `HeaderBack.jpg` backdrop. Approval copy: “You approve before anything goes live.” Scroll-story variant B is at `/design-concept/homepage-site-brand-b`. See `CONTEXTV31.md` §1.
- The Dashboard Command Center and Agents Command Center hero cards are intentional soft-shadow exceptions.
- Dashboard pages use a centered constrained canvas with internally left-aligned content.

## Deployment rules — READ BEFORE ANY DEPLOY

**How this project works:**
- The Vercel project `agent7even-v2` serves `www.agent7even.ai` and `agent7even-v2.vercel.app`
- GitHub branch pushes create Vercel deployments; `main` deploys to the live domain
- **`main`** is the active integration branch (merged June 12, 2026)
- There is no separate production repo to deploy. This is it.
- Zernio is live for external customer social publishing (Jul 8, 2026). A bad push can affect connected social accounts (including internal test accounts).

**Never do this:**
- Run `vercel --prod` with uncommitted local changes
- Push without confirming `git remote -v` shows `rovaneD/agent7even-v2`
- Touch or deploy `rovaneD/agent7even-app` from this folder

**Always do this:**
1. Finish a feature
2. Preserve unrelated user changes; do not stage or revert them
3. Run TypeScript, diff, and build verification
4. Commit the intended files
5. Run `git remote -v`
6. `git push origin main` and let the GitHub/Vercel integration deploy (direct to `main` unless a change needs PR review)

**Safeguards in place:**
- `.git/hooks/pre-push` — blocks the push if there are uncommitted changes
- `.github/workflows/ci.yml` — runs TypeScript check + build on pushes
<!-- END:agent7even-product-rules -->
