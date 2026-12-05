# Nihongo Academy — UI 2.4 Design System

Status: UI 2.4 source-level implementation and integration audit complete; browser/device visual regression and accessibility acceptance remain pending.

## Product visual direction
Original industrial learning terminal inspired by the broad visual language of tactical science-fiction interfaces. Do not copy game assets, logos, or proprietary UI.

## Canonical palette
| Token | Value | Semantic use |
|---|---|---|
| Canvas | `#171B1D` | App background |
| Surface | `#242B2D` | Primary information panel |
| Surface raised / Steel | `#30383A` | Secondary panels and controls |
| Text / Mist | `#D5D9D5` | Secondary readable text |
| Main text | `#F2F4F1` | Primary content |
| Signal Yellow | `#F5DF00` | Primary action, active state, progress, critical emphasis |
| Muted text | `#AEB8B5` | Supporting labels |
| Border | `rgba(213,217,213,.18)` | Panel separation |

Yellow is a semantic signal, not a decorative fill. Avoid using it as a background for every heading or card.

## Typography hierarchy
1. Page title: 24–30px, high contrast, one restrained yellow marker.
2. Module heading: 17–18px, medium-bold, consistent left marker.
3. Body / Japanese learning text: 16–22px depending on role; Japanese is the primary reading layer.
4. Kana hint: 13px, yellow accent, visually subordinate to Japanese.
5. Chinese translation: 14–16px, Mist / secondary text.
6. Romaji and metadata: 11–12px, muted; never compete with the Japanese source.

## Geometry
- Panels: 3px radius, 1px border, restrained shadow.
- Controls: 2px radius; primary action is Signal Yellow with dark text.
- Pills are reserved for compact status metadata only.
- Spacing scale: 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40px.
- Decorative linework stays at panel edges or in negative space. Never crosses reading content.

## Iconography
- Original inline SVG only; consistent 1.8–2px stroke, square geometry, consistent viewBox and optical size.
- No emoji as functional icons.
- Keep icon labels accessible; icon-only controls require an accessible name.

## Six primary-screen personalities
- Home: command overview; next action and daily status lead.
- Curriculum: archive / route map; hierarchy and lock / progress state lead.
- Grammar: reference laboratory; search and grammatical distinctions lead.
- Review: spaced-repetition queue; due state and next review action lead.
- Challenge: field simulation; scenario state and assessment lead.
- Profile: operator record; long-term progress and settings lead.

All six share tokens, controls, type scale, and state semantics. Their layout and information priority remain distinct.

## Responsive rules
- Mobile-first; preserve safe-area padding and 44px minimum touch targets.
- On narrow screens, hide secondary metadata before shrinking primary Japanese text.
- Desktop may expand content width and use multi-column layouts only where the information architecture benefits.
- Never rely on hover for essential actions.

## CSS migration policy
- Do not append page-specific one-off patches when a shared token or component rule is appropriate.
- Migrate legacy aliases in bounded groups; remove old overrides only after confirming no consumers remain.
- Keep application logic, curriculum data, LocalStorage key/schema, scoring, unlocks, XP, and offline behavior unchanged during visual consolidation.
- Every static asset change must update the Service Worker cache version and file list as needed.

## Phase 1 implementation
- Added canonical `--na-color-*`, geometry, typography, spacing, motion, and elevation tokens.
- Rebound legacy palette aliases to canonical tokens for incremental migration.
- Consolidated baseline canvas, panel, control, Japanese text, heading, navigation, and responsive rules.
- Updated PWA cache version to `nihongo-v126`.
- No JavaScript or curriculum logic changed.

## Verification status
- Static source inspection: completed.
- Automated curriculum integrity: not rerun in this phase.
- Browser smoke / visual screenshot review: pending.
- Real iPhone Safari verification: pending.
