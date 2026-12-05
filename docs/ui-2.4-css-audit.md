# UI 2.4 — CSS Architecture Audit

Branch: `ui-2.0-industrial-orange`  
Scope: `css/style.css`  
Baseline: 857 parsed rule blocks, 685 unique selector strings, 122 selector strings defined more than once.

## Phase 2 policy

Repeated selectors are not automatically duplicates. This stylesheet contains multiple generations of the interface, and later declarations often intentionally override earlier declarations. Removing a block based only on selector repetition can change cascade order, specificity, responsive behavior, or state styling.

## Completed safe cleanup

- Removed one later duplicate `#toast.on` rule. The two blocks had byte-for-byte equivalent declaration bodies (`transform: translate(-50%, 0);`), so the later copy added no behavior.
- Kept the original rule in place.
- Did not change HTML, JavaScript, curriculum data, learning state, or service-worker assets.

## High-risk repeated selectors retained

The following are intentional cascade candidates and were not merged blindly:

- Global shell: `html`, `body`, `#app`, `#app::before`
- Navigation: `#nav`, `#nav button`, `#nav button.on`, `#nav::before`
- Controls: `.btn`, `.btn::before`, `.btn:hover`, `.btn:active`, `button.opt`
- Japanese reading: `.jp`, `.jp.big`, `.kana`, `.zh`, `.ro`
- Course interaction: `.ef-course-group summary`, `.ef-course-group-no`, `.ef-course-item`, `.ef-course-group-content`
- Screen-specific components: `.ef-hero`, `.ef-course-overview`, `.ef-stat`, `.ef-review-stat`, `.ef-challenge-card`
- Accessibility and state: `:focus-visible`, `::selection`, disabled controls, active navigation and selected options.

## Next consolidation sequence

1. Map each repeated selector to its owning component and state.
2. Replace literal palette values in component rules with semantic tokens where the value is genuinely shared.
3. Consolidate shared button, panel, badge/status, and progress primitives while preserving component modifiers.
4. Reduce historical override layers only after checking selector specificity and responsive/state interactions.
5. Run curriculum-integrity checks and verify iPhone/desktop rendering before calling the visual phase complete.

## Verification limits

This is a source-level audit and safe cleanup. No browser-rendered screenshot or interactive device test was available during this pass; visual QA remains pending. The existing curriculum-integrity workflow is separate and must not be represented as passed unless GitHub Actions reports success.


## Phase 2 shared component layer

Added a shared primitive layer at the end of `css/style.css`:

- Panels share semantic foreground and border tokens while retaining their individual layouts and decorative treatments.
- Compact metadata labels share mono typography, sizing, and tracking.
- Status surfaces share geometry and numeric alignment, but their semantic colors remain owned by the existing status rules.
- Progress components share a track/fill contract using canonical surface and accent tokens.
- Buttons, options, ghost controls, and icon controls share minimum touch-target sizing and focus-visible treatment.
- Mobile controls receive a 44px minimum height.

This layer intentionally does not rename selectors, alter DOM structure, change state classes, or remove historical rules. It centralizes shared contracts without flattening page-specific visual identities.


## Phase 2.3 — Semantic color migration (first batch)

Migrated the shared yellow metadata/answer label surfaces to canonical design tokens:

- `.tag, .qtype`: dark foreground, accent fill, and border now use `--na-ink`, `--na-color-accent`, and `--na-color-border-strong`.
- `.ef-assessment .qtype`: same semantic token contract; retains its assessment-specific typography and sizing.
- `.ef-learning .chip` and its small annotation: now use the canonical ink/accent/border tokens.

Only exact, uniquely matched declarations were changed. No status indicator colors, progress values, disabled states, or page-specific semantic states were remapped.


## Phase 2.3 — Legacy theme alias bridge

The canonical token root now also owns the legacy industrial theme aliases:

- Accent, accent-hover, and accent-pressed aliases resolve to the canonical accent tokens.
- Legacy yellow foreground ink resolves to the canonical dark ink token.
- Legacy primary, secondary, and muted text aliases resolve to canonical text tokens.

This avoids a risky mass replacement across older page rules: existing selectors keep their names and cascade order, while their shared palette values now inherit from one source of truth.


## Phase 2.3 — Cascade redundancy cleanup

Removed three obsolete declarations after confirming that later rules in the same stylesheet supersede every property they set:

- Removed the early compact progress-track geometry rule; the later shared structural rule retains positioning/isolation/overflow, and the final design-system layer owns the track radius.
- Removed two intermediate ghost/option-control radius overrides; the later canonical control-radius rule with equal-or-higher cascade priority remains authoritative.

No functional state selectors, page-specific dimensions, progress fill behavior, or status colors were removed. This was a cascade-aware cleanup, not a global duplicate-selector deletion.


## Phase 2.4 — Six-screen consistency refinement

Applied a scoped refinement layer for the six primary screens: Home, Curriculum, Grammar, Review, Challenge, and Profile.

- Standardized header spacing, kicker line-height, subtitle measure, and section rhythm using the canonical spacing tokens.
- Added a consistent focus-visible treatment for in-screen links.
- Normalized shared panel border semantics while leaving each component's own background, dimensions, and content layout intact.
- Preserved screen identity through restrained signal placement: Home/accent, Curriculum/info, Grammar/accent, Review/success, Challenge/warning, Profile/info.
- Added compact-screen spacing adjustments and reduced-motion-safe behavior.

The refinement is CSS-only. It does not change HTML templates, JavaScript, curriculum records, quiz data, XP, unlock rules, learning history, storage schema, or PWA assets. This pass is source-level; visual screenshot/device verification remains pending.


## Phase 2.5 — Responsive and interaction hardening

Added a CSS-only responsive pass across the six primary screens:

- Protected flex/grid children and text blocks from forcing horizontal overflow.
- Kept the six-item bottom navigation evenly distributed at compact widths, with constrained labels and consistent tap height.
- Allowed course rows and challenge-card metadata/actions to wrap instead of compressing or overflowing.
- Standardized keyboard focus visibility for buttons and disclosure summaries.
- Added compact-width refinements at 420px, 360px, and 320px, including two-column metric layouts on the narrowest screens.
- Preserved safe-area padding already used by the app shell and navigation; no markup or navigation behavior was changed.

Source-level checks confirm balanced CSS braces and the presence of the new responsive rules. Actual viewport rendering, touch interaction, and iPhone Safari testing are still required before declaring device QA complete.


## Phase 2.6 — Accessibility and state consistency

Added a CSS-only state and accessibility refinement:

- Selected quiz options now use dark foreground on signal yellow and a visible check mark, so selection is not conveyed by color alone.
- Correct/incorrect feedback receives stronger typographic emphasis and a structural cue.
- Disabled controls use a consistent non-interactive treatment while remaining more legible than the former low-opacity treatment.
- Completed, available, locked, and planned curriculum rows have clearer visual differentiation; locked rows no longer rely on opacity alone.
- Active grammar filters and unlocked achievements use consistent semantic state cues.
- Added styling hooks for `aria-invalid`, `aria-pressed`, `prefers-contrast: more`, and `forced-colors: active`.
- Preserved all existing state generation and validation logic; no JavaScript, lesson content, quiz answers, XP, unlock calculations, or stored data was changed.

Validation is source-level only: CSS structure and selector presence were checked after re-fetching the branch. This stylesheet pass does not add missing ARIA attributes to existing markup, and screen-reader/manual keyboard/device testing remains outstanding.


## Phase 2.7 — CSS cleanup and regression review

Reviewed the consolidated stylesheet and its integration points in `index.html` and `js/app.js`.

- Recounted repeated selector blocks and inspected high-frequency cascade targets such as `#app`, `#nav`, `:root`, `.card`, `.btn`, `.ef-course-item`, and the six primary screen families. These are retained where they represent responsive, page-specific, or later design-system overrides; selector repetition alone is not evidence of dead code.
- Found two byte-identical rule bodies. Removed only the later duplicate global `prefers-reduced-motion` rule; retained the repeated `.na-page-index b` declaration because it belongs to distinct media-query contexts.
- Rechecked the Phase 2.6 state layer against the app's actual quiz and course state classes. No JavaScript or markup behavior was modified.
- Kept the original single stylesheet entry in `index.html`; no asset or service-worker cache change was required.
- Source validation after re-fetch: balanced CSS braces and phase blocks present. One identical `.na-page-index b` declaration remains in two distinct media-query contexts; both are retained because each is part of a separate responsive rule set.

Regression limitation: this was a source-level cascade and integration review. No rendered browser screenshots, real keyboard-only session, screen-reader pass, or physical iPhone/desktop visual test was performed. GitHub Actions results are reported separately and are not treated as passed until completed.


## Phase 2.8 — Final integration and release audit

Final source-level integration review on the `ui-2.0-industrial-orange` branch:

- Confirmed the six primary screen families have matching CSS and application-code hooks: Home, Curriculum, Grammar, Review, Challenge, and Profile.
- Confirmed `index.html` remains Traditional Chinese (`zh-Hant`) and references exactly one primary stylesheet, `css/style.css`.
- Confirmed the Service Worker precache list includes the same stylesheet path and the active cache namespace is `nihongo-v126`. No new static asset or URL was introduced in UI 2.4, so no additional cache-version bump was necessary for this consolidation pass.
- Re-fetched the complete stylesheet and verified balanced braces (0 net difference). The only CSS variable reference without a local declaration is `--ef-font-jp`, which has an explicit font-family fallback in the consuming declaration; it is not a runtime-breaking missing token.
- Reconfirmed that page/state styling remains CSS-only. No curriculum records, lesson text, assessment answers, scoring, XP, unlock rules, storage schema, or application state logic were changed during UI 2.4.
- GitHub Actions curriculum-integrity runs associated with the latest CSS and documentation commits were still queued at the time of this audit; they are not recorded as passed.

Release boundary: UI 2.4 is source-level complete. Browser-rendered screenshots, actual iPhone Safari and desktop visual review, touch/keyboard interaction checks, and screen-reader testing remain acceptance tasks. This audit does not certify those unperformed checks.
