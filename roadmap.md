# Month-aware activity periods
- [x] Accept numeric and EN/RU/KZ named month ranges, preserve legacy year-only dates and use fractional years in scoring.
- [ ] Verify month boundaries, saved rows and localized form hints without real account writes or publishing.

# Blank activity period monitoring fix
- [x] Exclude missing-period drafts from scoring, support legacy year durations and retain invalid-period warnings.
- [x] Verified 54 scoring/localization tests and 15 CV/download tests; browser checked new drafts, clearing saved periods, invalid warnings, legacy durations, EN/RU/KZ hints and university cards with mocked records. Build OK; real AI inference and real account writes were not exercised. Not published.

# Kazakhstan route-specific comparisons
- [x] Integrate historical grant ranges with provenance, separate paid/grant/NU results and preserve KIMEP eligibility.
- [x] Localize cards, details, AI matches and regional summaries in EN/RU/KZ.
- [x] Test boundaries, missing data, budget flags, NU eligibility and browser display without publishing. 86 rule tests passed; browser checked cards, details, AI matching and EN/RU/KZ regional summaries with mocked sessions/responses. Paid defaults were deliberately not imported without official program-specific sources.

# Three scoring/chat fixes
- [x] Keep Kazakhstan estimates uncalculated; add verified test minimums, official sources, years and program scopes for NU/KIMEP, plus the missing-data list.
- [x] Retain uncalculated universities in AI recommendations and separate total-score threshold checks from admission probability.
- [x] Parse saved activity periods and show invalid/reversed periods in the portfolio instead of assuming zero years.
- [x] Bound chat context to 20 user-led messages while retaining the full visible transcript and allowing recovery after errors.
- [x] Verified 63 Bun rule tests plus 4 Vitest download tests, build OK, EN/RU/KZ labels, sourced NU threshold, 28-item missing-data list, invalid portfolio period and 24 chat sends with recovery. Browser profile/matching/chat responses were mocked to preserve user data and avoid inference; real inference was not re-run. Package update applied; not published.

# Safe obsolete-data cleanup
- [x] Clear retired bio texts without changing other profile data.
- [x] Stop sending portfolio_public, retaining the database column and empty leaderboard RPC for compatibility.
- [x] Remove the empty report route and unused EN/RU/KZ leaderboard labels; keep the unavailable leaderboard page.
- [x] Verified 40 profiles unchanged except cleared bio (matching fingerprint), EN/RU/KZ portfolio requests with mocked success to preserve real records, unavailable leaderboard, report not-found page, 28 focused tests and build OK; no publishing.

# Disable leaderboard
- [x] Replace the redirect with an EN/RU/KZ temporary-unavailable page; verified HTTP 200 without redirects, both navigation buttons, mobile layout, and eight focused tests without restoring rankings.
- [x] Remove navigation and public-portfolio leaderboard controls; redirect old links to portfolio.
- [x] Replace leaderboard RPC with an empty compatibility response without touching real records.
- [x] Delete synthetic leaderboard profiles and obsolete display helpers/tests.
- [x] Verify desktop/mobile navigation, permanent redirects, authenticated empty RPC results for all regions, unchanged fingerprints for all saved tables/accounts, and build checks.

# CV builder
- [x] Verify Chromium, Firefox and WebKit CV downloads, Safari preview, long-document pagination and cancelled mobile sharing; report export remains unimplemented by its original scope. Physical iOS share-sheet saving is not verified in the sandbox.
- [x] Add English-only authenticated CV editor, profile prefill, on-device drafts and 24-hour expiry.
- [x] Add impact checks, metric templates, award formatting, reorder controls and fictional example.
- [x] Add shared embedded-font PDF preview/download, clearing dialog and reserved report route.
- [x] Verify real downloads, privacy, mobile layout and rule tests without publishing.
- [ ] Enable one-bullet AI suggestions only after AI app context is confirmed off (waiting on privacy confirmation).

# Complete three-language site
- [ ] Fix roadmap generation and instant EN/RU/KZ display, including saved plans.
- [x] Audit and complete static interface and catalogue translations across all pages (all 172 universities in EN/RU/KZ + `/universities/kz` and `?lang=kz` routing).
- [ ] Localize university recommendations and assistant replies.
- [ ] Verify signed-in generation, persistence, language switches, and tests without publishing.

# Multilingual AI evaluation
- [x] Generate and save EN/RU/KZ evaluation text in one authenticated AI request.
- [x] Switch saved evaluation text and labels immediately when the interface language changes.
- [x] Test localized output selection, legacy fallback, and the signed-in evaluation flow without publishing.

# Complete EN / RU localization and branding
- [x] Replace AI translation with a static dictionary and language provider.
- [ ] Complete interface translation and rename the platform Join&Acquire, preserving Studymax AI.
- [x] Translate all university catalogue details without changing admissions data.
- [ ] Verify language persistence, university details, and build signals.

# EdUHK-style honors
- [x] Add compatible organization, award date, country/region and role storage.
- [x] Build collapsible EN/RU award cards with bottom-right add control.
- [x] Include full award context in AI guidance and test validation/legacy support.
- [x] Verify authenticated create/edit/collapse/reload/delete and mobile appearance without publishing.

# Prioritized security and integrity fixes
- [x] Restrict evaluation writes to trusted server execution; verify owner reads and denied client writes.
- [x] Minimize AI context and document stored personal data and infrastructure limitations.
- [x] Label all 70 demo profiles, retain top-50 ranking and country filters.
- [x] Retain 172 universities and label unverified rankings, imagery and deadlines.
- [x] Preserve and correctly label the deterministic 620-point benchmark.
- [x] Run focused tests, inspect build signals and verify signed-in flows; record results and blockers.

# Presentation catalogue and leaderboard
- [x] Temporarily open the 70 example profiles and show school/major without city; keep a concise source disclosure and real-account privacy unchanged.
- [x] Simplify demo labels without presenting demonstration rows as registered students.
- [x] Hide closed-profile cities and show only existing school/major values; preserve database privacy restrictions.
- [x] Add source-verified campus photos and academic monograms with country flags.
- [ ] Verify EN/RU, filters, images, mobile layout and tests without publishing.