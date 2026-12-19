---
version: alpha
name: Repo Radar
description: >-
  Desktop dashboard (Tauri 2 + Vue 3) to see at a glance the state of all my
  GitHub repositories: open PRs, review requests, failing Actions and open
  issues. "Appliance" language: a calm, matte, softly rounded instrument with
  lamps, dials and one physical signal key.
colors:
  dark:
    primary: "#ECE9E2"
    on-primary: "#1A1A19"
    signal: "#E86A2C"
    on-signal: "#1A1A19"
    background: "#1A1A19"
    surface: "#222221"
    surface-raised: "#2A2A28"
    surface-sunken: "#151514"
    border: "#30302D"
    border-strong: "#42423E"
    border-control: "#7A776F"
    text: "#ECE9E2"
    text-muted: "#A09D95"
    text-subtle: "#94918A"
    focus: "#ECE9E2"
    tooltip: "#ECE9E2"
    on-tooltip: "#1A1A19"
    state-alert: "#F7816E"
    state-alert-container: "#F7816E24"
    state-caution: "#E8A93B"
    state-caution-container: "#E8A93B21"
    state-ok: "#86C065"
    state-ok-container: "#86C0651F"
    state-done: "#A3AEBA"
    state-done-container: "#A3AEBA1F"
    state-idle: "#A09E97"
    state-idle-container: "#A09E971A"
  light:
    primary: "#1E1E1C"
    on-primary: "#F7F6F3"
    signal: "#DB5F22"
    on-signal: "#1A1A19"
    background: "#ECEAE5"
    surface: "#F7F6F3"
    surface-raised: "#FFFFFF"
    surface-sunken: "#E2E0DA"
    border: "#DAD7D0"
    border-strong: "#C6C2BA"
    border-control: "#85827A"
    text: "#1E1E1C"
    text-muted: "#625F58"
    text-subtle: "#64615B"
    focus: "#1E1E1C"
    tooltip: "#1E1E1C"
    on-tooltip: "#F7F6F3"
    state-alert: "#A92A21"
    state-alert-container: "#A92A211A"
    state-caution: "#7D5100"
    state-caution-container: "#7D51001A"
    state-ok: "#346621"
    state-ok-container: "#3466211A"
    state-done: "#4C5D6E"
    state-done-container: "#4C5D6E1A"
    state-idle: "#5D5B55"
    state-idle-container: "#5D5B551A"
typography:
  display:
    fontFamily: Hanken Grotesk
    fontSize: 24px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: -0.02em
    fontFeature: '"tnum" 1'
  headline-lg:
    fontFamily: Hanken Grotesk
    fontSize: 26px
    fontWeight: 300
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Hanken Grotesk
    fontSize: 18px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: -0.01em
  title:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  title-light:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: 300
    lineHeight: 20px
  body:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-medium:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  body-sm:
    fontFamily: Hanken Grotesk
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
  caption:
    fontFamily: Hanken Grotesk
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  mono:
    fontFamily: Geist Mono
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    fontFeature: '"tnum" 1'
  mono-sm:
    fontFamily: Geist Mono
    fontSize: 10px
    fontWeight: 400
    lineHeight: 14px
    fontFeature: '"tnum" 1'
rounded:
  sm: 6px
  md: 10px
  lg: 14px
  xl: 22px
  full: 9999px
spacing:
  "1": 4px
  "2": 8px
  "3": 12px
  "4": 16px
  "5": 20px
  "6": 24px
  "8": 32px
  "10": 40px
  "12": 48px
  titlebar: 44px
  rail: 76px
  rail-button: 44px
  row: 50px
  workflow-row: 56px
  content-max: 1200px
motion:
  fast:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  base:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  slow:
    duration: 260ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  exit:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  pulse:
    duration: 1200ms
    delay: 0ms
    timingFunction: ease-in-out
  tooltip:
    duration: 120ms
    delay: 400ms
    timingFunction: ease-out
  flash:
    duration: 600ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  ping:
    duration: 900ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  spin:
    duration: 900ms
    delay: 0ms
    timingFunction: linear
  shimmer:
    duration: 1400ms
    delay: 0ms
    timingFunction: linear
  shimmer-stagger:
    duration: 60ms
    delay: 0ms
    timingFunction: linear
components:
  titlebar:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.dark.text-muted}"
    height: "{spacing.titlebar}"
  rail:
    backgroundColor: "{colors.dark.background}"
    width: "{spacing.rail}"
  rail-button:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.text-muted}"
    rounded: "{rounded.full}"
    size: "{spacing.rail-button}"
  rail-button-active:
    backgroundColor: "{colors.dark.primary}"
    textColor: "{colors.dark.on-primary}"
  button-signal:
    backgroundColor: "{colors.dark.signal}"
    textColor: "{colors.dark.on-signal}"
    rounded: "{rounded.full}"
    size: "{spacing.rail-button}"
  button-primary:
    backgroundColor: "{colors.dark.primary}"
    textColor: "{colors.dark.on-primary}"
    typography: "{typography.body-medium}"
    rounded: "{rounded.full}"
    height: 32px
    padding: 16px
  button-secondary:
    backgroundColor: "{colors.dark.surface-raised}"
    textColor: "{colors.dark.text}"
    typography: "{typography.body-medium}"
    rounded: "{rounded.full}"
    height: 32px
    padding: 16px
  button-ghost:
    textColor: "{colors.dark.text-muted}"
    rounded: "{rounded.full}"
    height: 32px
    padding: 12px
  button-ghost-hover:
    backgroundColor: "{colors.dark.surface-raised}"
    textColor: "{colors.dark.text}"
  input:
    backgroundColor: "{colors.dark.surface-sunken}"
    textColor: "{colors.dark.text}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: 34px
    padding: 12px
  segmented:
    backgroundColor: "{colors.dark.surface-sunken}"
    textColor: "{colors.dark.text-muted}"
    typography: "{typography.body-medium}"
    rounded: "{rounded.full}"
    height: 34px
    padding: 4px
  segmented-checked:
    backgroundColor: "{colors.dark.surface-raised}"
    textColor: "{colors.dark.text}"
  panel:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.text}"
    rounded: "{rounded.xl}"
    padding: 8px
  dial:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.text}"
    typography: "{typography.headline-md}"
    rounded: "{rounded.lg}"
    size: "{spacing.rail-button}"
    padding: 8px
  dial-lead:
    backgroundColor: "{colors.dark.surface-raised}"
  list-row:
    textColor: "{colors.dark.text}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    height: "{spacing.row}"
    padding: 14px
  list-row-hover:
    backgroundColor: "{colors.dark.surface-raised}"
  list-row-selected:
    backgroundColor: "{colors.dark.surface-raised}"
  counter:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.dark.text-muted}"
    typography: "{typography.mono-sm}"
    rounded: "{rounded.full}"
    height: 16px
    padding: 4px
  status-lamp:
    size: 10px
    rounded: "{rounded.full}"
  status-badge-alert:
    backgroundColor: "{colors.dark.state-alert-container}"
    textColor: "{colors.dark.state-alert}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    height: 22px
    padding: 10px
  status-badge-caution:
    backgroundColor: "{colors.dark.state-caution-container}"
    textColor: "{colors.dark.state-caution}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    height: 22px
    padding: 10px
  status-badge-ok:
    backgroundColor: "{colors.dark.state-ok-container}"
    textColor: "{colors.dark.state-ok}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    height: 22px
    padding: 10px
  status-badge-done:
    backgroundColor: "{colors.dark.state-done-container}"
    textColor: "{colors.dark.state-done}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    height: 22px
    padding: 10px
  status-badge-idle:
    backgroundColor: "{colors.dark.state-idle-container}"
    textColor: "{colors.dark.state-idle}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    height: 22px
    padding: 10px
  kbd:
    backgroundColor: "{colors.dark.surface-raised}"
    textColor: "{colors.dark.text-muted}"
    typography: "{typography.mono-sm}"
    rounded: "{rounded.sm}"
    padding: 5px
  tooltip:
    backgroundColor: "{colors.dark.tooltip}"
    textColor: "{colors.dark.on-tooltip}"
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
    padding: 8px
  command-palette:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.text}"
    rounded: "{rounded.xl}"
    width: 640px
  avatar:
    size: 20px
    rounded: "{rounded.full}"
---

# Repo Radar

## Overview

Repo Radar is a developer's control tower for GitHub. People open it for about five seconds to answer one question: *is anything on fire, and is anyone waiting on me?* Everything in the system serves that glance.

The visual language is **Appliance**: the dashboard behaves like a well-made household instrument rather than a web page. Matte warm-charcoal housing, softly rounded panels, round buttons, a sliding switch, dials that show proportion and small lamps that light only when something is happening. Nothing in it imitates GitHub's chrome; GitHub contributes data, not looks.

**Golden rule:** color exists only to communicate state, with one exception: the orange **signal key** (Sync), the single physical control that is always lit. Everything else is warm grayscale.

Principles:

1. **Glanceable first.** The most urgent item (failing CI on a default branch, a review requested from me) is visible without scrolling or hovering.
2. **Calm instrument.** Hierarchy comes from tone (sunken, surface, raised) and weight, not from lines, boxes or color. A healthy dashboard looks almost switched off.
3. **State is never color-only.** Every state is shown as lamp or icon + color + text (visible or `aria-label`).
4. **Keyboard-native.** Everything is reachable through `⌘K` / `Ctrl+K` and single-key shortcuts.
5. **Honest freshness.** The last sync time is always visible. Stale data is never presented as live.

Dark is the default theme because this is a desktop developer tool. Light ("white appliance") is a first-class equal. The theme follows the OS (`prefers-color-scheme`) unless the user overrides it manually.

## Colors

Tokens are grouped as `colors.dark.*` and `colors.light.*` with identical keys. Components reference the `dark` group in the front matter; at runtime both groups are exposed as the same CSS custom properties under `:root[data-theme="dark"]` and `:root[data-theme="light"]`, so components never know which theme is active.

**Housing.** `background` is the chassis (window, titlebar, rail). `surface` is a panel or dial set into it. `surface-raised` is anything lifted toward the hand: hovered and selected rows, the lead total, secondary buttons, the checked switch position. `surface-sunken` is a well pressed into the housing: inputs and switch tracks. `border` separates rows inside a panel; panels themselves have no outline. Text uses three levels: `text`, `text-muted` (metadata, inactive controls) and `text-subtle` (timestamps, placeholders).

**Controls.** `primary` is the inverted control (the active rail button, the main action in a dialog). `signal` is reserved for the Sync key; it never marks state, links or selection.

**States.** Each state has a foreground color (lamp, icon, text) and a `-container` fill for badges. States are named by what they ask of the user, not by GitHub's vocabulary.

| State | Meaning | Used for |
|---|---|---|
| `state-alert` | Broken | CI failure, error or timed out |
| `state-caution` | Waiting on me or in motion | Review requested from me, changes requested on my PR, CI queued or running |
| `state-ok` | Healthy or open | CI success, review approved, open PR or issue |
| `state-done` | Finished | PR merged, issue closed as completed |
| `state-idle` | Off | Draft PR, cancelled or skipped run, PR closed unmerged, issue not planned, archived or dormant repo |

Canonical mapping (state → icon name, resolved to a Phosphor glyph by `AppIcon`):

| Entity | State | Token | Icon |
|---|---|---|---|
| Pull request | open / draft / merged / closed | ok / idle / done / idle | `git-pull-request` / `git-pull-request-draft` / `git-merge` / `git-pull-request-closed` |
| Issue | open / completed / not planned | ok / done / idle | `issue-opened` / `issue-closed` / `skip` |
| CI rollup | success / failure, error / pending, expected | ok / alert / caution | `check-circle-fill` / `x-circle-fill` / `dot-fill` |
| Workflow run | cancelled / skipped | idle | `stop` / `skip` |
| Review | requested / approved / changes requested | caution / ok / caution | `eye` / `check` / `file-diff` |

**Repo health** is one lamp per repository, resolved in priority order: failing CI on the default branch → `state-alert`; a review requested from me in that repo → `state-caution`; CI running → `state-caution` (pulsing); archived or no push in 90 days → unlit (`surface-raised` with an inset shadow, labelled "Dormant"); otherwise `state-ok`.

**Labels** never use their GitHub hex as a fill. A label renders as a `full` chip on `surface-raised` with `text-muted` text and an 8px swatch of the label color at its start.

The only other non-semantic color is `focus`, used exclusively for keyboard focus rings.

### Accessibility

- Body text ≥ 4.5:1 and icons or large text ≥ 3:1 against both `surface` and `surface-raised` in both themes; state foregrounds are tuned to meet 4.5:1 because they carry text such as "CI failing on main".
- Every status carries an accessible name (`aria-label="CI failing"`).
- Focus: a 2px `focus` outline with a 2px offset on every interactive element, following the element's radius. Outlines are never removed without a replacement.

## Typography

**Hanken Grotesk** for UI and **Geist Mono** for anything a developer might copy or compare: SHAs, branch names, durations, counts in tables. Both are SIL OFL and are bundled locally, because a desktop app never loads fonts from the network.

Fallbacks: `"Hanken Grotesk", -apple-system, "Segoe UI", system-ui, sans-serif` and `"Geist Mono", ui-monospace, "SF Mono", Menlo, monospace`.

- `display` — reserved for a single large figure; the totals strip uses `headline-md` with tabular numerals.
- `headline-lg` — page titles, set light (300): the product name in `text` weight 500 followed by the account in 300 is the signature header.
- `title-light` — the account login after the product name in the titlebar, in `text-muted`.
- `headline-md` — section titles.
- `title` — total labels and repo names in rows.
- `body` / `body-medium` — default text / emphasised text and buttons.
- `body-sm` — row metadata and total captions. `caption` — badges and tooltips.
- `mono` / `mono-sm` — SHAs, branches, durations, timestamps / rail counters and keyboard hints.

Rules: three weights on screen (300, 400, 500), never 600 or bolder. No uppercase text anywhere, including labels. Repo names render as `owner/` in `text-muted` followed by `name` in `text`. Times are relative ("3m ago"), with the absolute timestamp in a tooltip.

## Layout

A 4px grid (`spacing.1`–`spacing.12`). The window is a fixed shell:

```
┌──────────────────────────────────────────────────────────────────────┐
│ Repo Radar  tidewater   [ ⌘K  Search repos, PRs, runs… ]   2m ago  ◐ │ titlebar 44px
├──────┬───────────────────────────────────────────────────────────────┤
│ (◉)  │ Needs attention 2                                             │
│ (⇄)7 │ ╭───────────────────────────────────────────────────────────╮ │
│ (▷)3 │ │ ● acme/api    CI failing on main              12m   (↗)   │ │ panel
│ (◌)14│ │ ● #142 Add rate limit headers   Review requested 1h (↗)   │ │
│      │ ╰───────────────────────────────────────────────────────────╯ │
│      │ ╭───────────────────────────────────────────────────────────╮ │
│ (⚙)  │ │ [◔1 Failing CI] │ 2 Reviews │ 7 Your PRs │ 14 Issues      │ │ totals
│ (⟳)  │ ╰───────────────────────────────────────────────────────────╯ │
└──────┴───────────────────────────────────────────────────────────────┘
  rail 76px                           content padding 24px, max 1200px
```

- **Titlebar:** custom (`decorations: false`), 44px, on `background` with no bottom line. Empty areas carry `data-tauri-drag-region`. Window controls are round 28px ghost buttons on the right (Windows/Linux); a hovered close button uses `state-alert`.
- **Rail:** replaces a text sidebar. A single column of round `rail-button`s on `background`: Overview (`g o`), Pull requests (`g p`), Actions (`g a`), Issues (`g i`), Health (`g h`, `heartbeat`) and Activity (`g d`, `clock-counter-clockwise`), then Settings at the bottom above the signal Sync key. Destinations that ask something of the user carry a `counter` on their top-right edge; Health counts only repos with urgent security findings, and Activity, a log, has none. Every button has a tooltip with its name and shortcut. The rail never collapses.
- **Scope switch:** the Overview repository scope (All / Pinned / Mine / Failing) is a `segmented` switch aligned right in the page header; pinned repositories live there instead of in navigation.
- **Content:** `spacing.6` padding, `spacing.4` between panels, `spacing.8` between sections, `content-max` width.
- **Totals strip:** under the attention panel, one `surface` panel split into four equal segments; the lead total (failing CI if any, otherwise pending reviews) sits on `surface-raised`. Two columns below 720px of content.
- **Rows** are 50px (`spacing.row`) inside a `panel`. Workflow runs use 56px (`spacing.workflow-row`). Attention rows read icon · reason (body-sm, in the state colour) · subject · repo, with time on a fixed right-aligned track so times line up down the list; in narrow content areas the subject and repo wrap below the reason. Row actions (peek, snooze, Eve, pin) stay visible in `text-subtle` so they are discoverable and keep 3:1 contrast; hover lifts them to `text`.
- **Window:** minimum 960×600, default 1280×800.

## Elevation & Depth

Depth is **physical tone**, not lines: `surface-sunken` → `background` → `surface` → `surface-raised`. Panels and dials have no border; separation inside a panel comes from a 1px `border` between rows.

Two tactile treatments are allowed on in-flow elements:

- **Raised** (rail buttons, secondary buttons, checked switch position, lead total): a 1px top highlight `inset 0 1px 0 rgb(255 255 255 / .05)` plus `0 1px 2px rgb(0 0 0 / .4)`. In light theme the highlight is pure white and the drop is `rgb(0 0 0 / .08)`.
- **Sunken** (inputs, switch tracks, unlit lamps): `inset 0 1px 3px rgb(0 0 0 / .5)`; light theme uses `rgb(0 0 0 / .10)`.
- **Control** (text inputs, selects): the sunken shadow plus a 1px inset `border-control` ring (`--shadow-control`).

Floating layers only:

- Popovers / menus: `0 8px 24px rgb(0 0 0 / .28)` on `surface-raised`, no ring.
- Command palette / modals: `0 24px 64px rgb(0 0 0 / .4)` on `surface`, over a `rgb(0 0 0 / .5)` backdrop blurred by 4px.

## Shapes

- `sm` 6px — kbd, label swatches.
- `md` 10px — inputs, tooltips.
- `lg` 14px — rows (hover and selected fills are inset 8px from the panel edge).
- `xl` 22px — panels, the totals strip, command palette and dialogs.
- `full` — every button, rail buttons, the segmented switch, badges, counters, lamps, avatars.

All buttons are round (icon-only) or pill-shaped (with label); there are no square-cornered controls. Lines are always 1px and only separate rows. There are no thick strokes or colored edges: a failed workflow row is marked by its lit `state-alert` lamp and `surface-raised` fill.

## Motion & Micro-interaction

Motion is functional and short, like a mechanism. Only opacity and transform are animated (scale ≥ 0.98).

- `fast` — hover, color changes and button press (scale 1 → 0.98 on pointer down, back on release; keyboard activation does not animate).
- `base` — dropdowns, the segmented switch thumb sliding between positions, popovers, dial arcs filling to a new value.
- `slow` — modal dialogs (shortcut sheet). Keyboard-summoned surfaces used all day — the command palette (`⌘K`) and the agent drawer (`⌘J`) — open and close instantly.
- `exit` — everything leaving the screen.
- `pulse` — the lamp for running CI (opacity 1 → 0.4, looping).
- `tooltip` — 400ms delay before showing.
- `flash`, `ping`, `spin`, `shimmer` — row change flash, radar ping, sync icon spin and skeleton shimmer.
- `shimmer-stagger` — offset between skeleton rows so the shimmer travels down the list. Under reduced motion skeletons pulse their opacity instead.

All motion runs through the GSAP engine in `src/animations/`, which reads these tokens.

When a sync changes a row's data, the row flashes `surface-raised` → transparent over 600ms. The icon on the signal key spins while syncing and finishes its current turn when the sync ends. Each completed sync sends one ping from the signal key (a ring scaling 1 → 2.6 while fading out, 900ms, `fast` easing); on sync error the key's icon becomes `alert` and stays still. The "All clear" icon pings once when it appears. Pings never loop. With `prefers-reduced-motion`, pulses, spins, pings, arc fills and flashes are disabled and state changes happen instantly.

## Voice & Content Strategy

The tone is terse, factual and developer-native. The interface reports facts; it never cheers or apologises.

- Use GitHub's own nouns: *pull request*, *review requested*, *workflow run*, *default branch*. Never invent synonyms.
- Lead with state, then subject: "CI failing on main", "Review requested", "Merged 2h ago".
- Numbers over adjectives: "3 failing", not "Several workflows have problems".
- Empty states are calm and short: "All clear", "No open pull requests". No exclamation marks or emoji.
- Errors say what happened and what to do: "Rate limit reached — resets at 14:32", "Token expired — Reconnect".
- Sentence case everywhere, with no uppercase exceptions.

## Components

All components consume semantic CSS custom properties only and never raw hex values. Primitives live in `src/components/ui/`; GitHub-specific components live in `src/components/domain/`.

**Primitives**

- **Button** — `button-primary` (inverted pill, one per view), `button-secondary` (raised pill on `surface-raised`), `button-ghost` (hover `button-ghost-hover`), `button-signal` (the round orange Sync key; exactly one per window, in the rail). Sizes are 28/32/40px; icon-only buttons are circles.
- **RailButton** — 44px circle; active uses `rail-button-active`; hover lifts to `surface-raised`. Counter on the top-right edge, tooltip with name and shortcut.
- **Input / Search** — `input`, a sunken well with a 1px inset `border-control` ring so its edge keeps 3:1 against the housing (WCAG 1.4.11). Focus adds the focus ring. Leading `search` icon, trailing `kbd` hint.
- **Select** (`AppSelect`) — custom `combobox` trigger styled like `input` with a trailing `chevron-down` icon, paired with a floating `listbox` popover on `surface-raised` with the popover shadow, `xl` radius, 32px pill options (`surface` active, `check` icon selected), and `base` / `exit` motion.
- **Segmented control** (`SegmentedControl`) — the sliding switch: a `radiogroup` on a sunken `segmented` track; the checked option is a raised `segmented-checked` thumb that slides with `base` motion. Roving tabindex: Tab reaches the checked option, arrow keys and Home/End move and select. Used for scope and theme switches.
- **Counter** — a `full` pill in `mono-sm`, tabular numerals. The semantic variant uses the state container and foreground colors.
- **StatusBadge** — `status-badge-{state}`, a 14px icon plus label on the state container, no border. The compact variant, used in rows, is the 16px state icon in the state foreground with a tooltip; lamps are reserved for repo health.
- **StatusLamp** — 10px. Lit lamps use the state foreground; `state-alert` adds a 3px ring of its container; `caution` for running CI pulses; unlit lamps are sunken `surface-raised`.
- **Total** — one segment of the totals strip: the number in `headline-md` (tabular), a `title` label and a one-line `body-sm` caption naming the subject ("billing-api on main"). A zero renders in `text-subtle`. Only failing CI has a scope to measure against, so only a leading CI total draws a ring (`spacing.rail-button`): its arc is failing repos of all visible repos, in `state-alert`, over a `surface-sunken` track. A leading reviews total colours its number `state-caution` instead. The accessible name carries the count and the caption's subject. The CI total applies the failing scope and focuses Repositories; the others link to their view or tab.
- **Tabs** — a `segmented` switch, not underline tabs; a counter follows each label.
- **Tooltip** — inverted (`tooltip` / `on-tooltip`). Rail tooltips also appear immediately on `:focus-visible`, so keyboard users see the name and shortcut.
- **Skeleton** — `surface-raised` bars with a `border-strong` shimmer, matching the final row or strip shape. Lists never use generic spinners.
- **Kbd** — raised `mono-sm` keycaps.

**Domain**

- **RepoRow** — health lamp · `owner/name` · language logo (`lang-*`: official Simple Icons mark, monochrome in `text-muted`, inset to Phosphor's optical size; a Phosphor glyph when no official mark exists, `lang-generic` when unmapped) + name · PR counter · CI badge (compact) · issue counter · default branch (`mono`) · relative push time · pin · round open button. Click opens the repo on GitHub; the pin toggles pinned state. The name is the row's real link and its only `j`/`k` target; Eve and pin stay in the Tab order. The PR counter, CI badge and issue counter are read-only, so a near-miss click opens the repo instead of a different page.
- **PullRequestRow** — state icon · title (`body-medium`; `text-muted` if draft) · `#number` (`text-subtle`) · repo · labels · CI badge · review decision · author avatar · relative time.
- **WorkflowRunRow** — status icon · workflow name · branch chip (`mono`) · 7-char SHA · event · duration (`mono`, tabular) · relative time. Failed runs sit on `surface-raised` with a lit `state-alert` lamp.
- **IssueRow** — state icon · title · `#number` · labels · assignee avatars (at most 3 stacked) · comment count · relative time.
- **Totals** — a secondary summary under the attention panel (Failing CI, Reviews, Your PRs, Issues), with the lead total chosen by severity. The attention list stays the primary answer.
- **InsightRow** — the row for Health, Trends and Activity findings: status icon · title (`body-medium`) · one `body-sm` detail line, with an optional right-aligned aside (`mono`) and actions beside the link, never inside. Only findings that ask something of the user light a lamp; hygiene gaps, duration changes and stable workflows stay `state-idle`.
- **Health** — three tabs with repository counts per group. Security separates urgent findings from other alerts. Requirements separates pending from complete repositories, with a neutral segmented meter for known checks. To archive groups repositories by whether they have open issues or pull requests. Security lists repos with open Dependabot or secret-scanning alerts; urgent ones use `shield-warning` in `state-alert`, the rest `shield` in `state-caution`. Requirements scores each repo's hygiene (README, licence, description, topics, CI workflow, protected default branch) with every row unlit; a missing CI workflow or branch protection only swaps the icon to `alert`. To archive lists your repos with no push in 180 days; the repo row's own `Inactivo` label kicks in at 90 days and asks nothing. An empty Security tab claims nothing when some repos could not be read.
- **Trends** (Actions tab) — lists only notable default-branch workflows: red streaks, flaky workflows and median-duration changes of 20% or more. Stable workflows collapse into one "N stable workflows" line with a Show toggle. The tab counter is neutral, since red streaks already count on Failing.
- **Activity** — a log for today or the last 7 days: red and recovered workflows first, then merged PRs, opened PRs and closed issues, under a compact jump index when several groups are present. Each group has a state icon and a count, including the displayed subset when results are capped. It never repeats what Overview owns.
- **AttentionList** — "Needs attention" followed by a counter of all items (semantic when any item is `state-alert`), up to 6 items sorted by severity: failing CI on the default branch > urgent security finding (an exposed secret, or a critical or high Dependabot alert; no time, snoozed until its alert counts change) > review requested > changes requested on my PR > my PR idle for 7+ days. Failing CI rows show no time (the last push is not the failure time) and sit on `surface-raised`. The row content is a real `<a>` labelled with the reason, subject and repo, and the Eve button sits beside it, never inside; the subject (`title #number`) is `body-medium`, the reason `body-sm` in the state foreground. The empty state is `check-circle` in `state-ok` with "All clear" and one ping. When the last sync failed it never claims that: the icon turns `text-subtle`, there is no ping, and it reads "Nothing pending at 14:32". A failed first load replaces the skeletons with an error empty state and Retry instead of shimmering forever.
- **CommandPalette** — `⌘K` / `Ctrl+K`. Groups: Navigation, Repositories, Pull requests, Issues. Fuzzy filter; ↑/↓ moves, Enter opens, Esc closes.
- **SyncIndicator** — the signal key in the rail plus "2m ago" (`mono`, `text-subtle`) in the titlebar. The key's icon spins while syncing. On error it shows `alert`, with the reason in a tooltip.
- **AuthScreen** — a centered 400px `panel` offering GitHub OAuth Device Flow (the user code is shown in large `mono` in a sunken well with a copy button) or a personal access token as an alternative.

**Data states.** Every data-backed view designs all of these: first load (skeleton rows and totals strip), loaded, empty (24px icon in `text-subtle` + one line), refreshing (content stays, the signal key spins, no layout shift) and error (an inline panel on `state-alert-container` with a Retry button; a rate limit shows its reset time). When offline, a 32px banner under the titlebar on `state-caution-container` reads "Offline — showing data from 14:32".

**Keyboard.** `⌘K` palette · `r` refresh · `/` focus the page filter (opens the palette where there is none) · `g o` / `g p` / `g a` / `g i` / `g s` go to Overview / Pull requests / Actions / Issues / Settings · `j` / `k` move through lists · `Enter` / `o` open · `f` cycles the Overview repository scope · `?` shows the shortcut sheet · `Esc` in a filter clears it, then leaves it. Settings can disable character-only shortcuts.

## Do's and Don'ts

**Do**

- Keep about 90% of the screen warm grayscale so lamps and state text stand out.
- Use mono for anything copyable (SHA, branch, duration).
- Prefer one-line rows with progressive disclosure over multi-line cards.
- Show a count next to every navigation destination.
- Always show the last sync time.
- Pair every state color with a lamp or icon and a text alternative.

**Don't**

- Use color for decoration, brand accents or gradients; the signal key is the only non-state color.
- Add outlines to panels or dials, or drop shadows beyond the raised and sunken treatments.
- Use square-cornered buttons or uppercase text.
- Use more than one `button-primary` per view or more than one `button-signal` per window.
- Show a spinner where a skeleton fits.
- Put critical information behind hover only.
- Truncate repo names without a tooltip.
- Use the GitHub logo as the app icon or imply an official GitHub product.
