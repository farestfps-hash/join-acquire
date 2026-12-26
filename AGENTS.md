<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Use the typed dictionary in src/lib/i18n.ts and useLanguage in React components for interface localization; keep stored country/status values and user/catalogue content separate so language changes never alter data or business logic.
- Render English in SSR and restore app_language after hydration to keep first-visit content stable without network translation.
- Resolve static language path aliases (such as /universities/kz and /kz) through src/routes/$.tsx into ?lang= query parameters and apply ?lang= inside LanguageProvider after hydration, why: instant static language links work across SSR and SPA navigation without duplicating route trees or triggering AI translation.
- Keep AI portfolio context behind an explicit field allowlist; exclude account identifiers and metadata to minimize unnecessary disclosure (free text is not anonymous).
- Create evaluations only within the authenticated server handler with context-derived ownership and a handler-local privileged client; clients have owner-only SELECT access to prevent score tampering.
- Catalogue reliability flags distinguish imported unverified values from confirmed sources; never invent missing rankings, official deadlines or campus images.
- Keep the portfolio award editor in HonorsSection and normalize award months through lib/honors; this preserves legacy year-only and MM/YYYY records alongside month inputs.
- Keep source-verified campus assets and license credits in university-media and render them through UniversityVisual; monograms are placeholders, not official university crests.
- Keep /leaderboard as a localized temporary-unavailable page without redirects or data fetching, and get_leaderboard as a no-data compatibility function; this preserves disabled rankings and real user records.
- Show university QS ranks only from the official QS table in src/lib/qs-rankings.ts with the edition and check date; universities QS does not rank keep qs = null, why: never present invented rankings as facts.

- Store EN/RU/KZ AI roadmap text inside each step and localized matching/chat text alongside canonical values; language switches select saved text locally, so they never repeat inference or change admissions data.
- All new interface text must use the typed three-language dictionary; catalogue localization must cover every display field while preserving canonical names, countries and numeric inputs.
- Invoke the AI gateway SDK only inside server-only execution; its native transport keeps credentials out of the browser bundle.
- Keep the CV editor and PDF rendering browser-only with a single validated local draft and shared PDF fonts/styles; this prevents server persistence and keeps preview/download identical. The CV feature is English-only for this request, an explicit exception to interface localization.
- Keep optional CV AI unavailable until AI app context is confirmed off; the gateway may otherwise retain bullet payloads, violating this feature's privacy requirements.
- Render PDF previews from the generated download Blob through dynamically loaded PDF.js with its package-matched worker; native PDF frames are blank or incomplete in Safari.

- Keep Kazakhstan historical comparisons in scoring-kz, with secondary-source provenance distinct from verified admission minimums; this prevents past grant ranges or unsourced paid defaults from becoming admission guarantees.
