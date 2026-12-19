# AGENTS.md

Instructions for AI coding agents working on Repo Radar.

## Goal

Repo Radar is a single-user desktop dashboard for the owner's GitHub repositories: failing Actions, review requests, pull requests and issues at a glance. Product context lives in [`PRODUCT.md`](./PRODUCT.md); the visual system lives in [`DESIGN.md`](./DESIGN.md).

Hard constraints:

- No telemetry or third-party network calls. The CSP only allows `api.github.com`, GitHub avatars and the loopback Eve proxy (`http://127.0.0.1:*`).
- Approved exception: the opt-in Eve agent talks to the user-configured Eve URL only through the Rust loopback proxy in `src-tauri/src/eve_proxy.rs`; its token lives in the OS keychain like the GitHub one.
- The GitHub token lives only in the OS keychain (Rust side). Never persist it in `localStorage`, files or `.env`.
- New dependencies (e.g. zod, drizzle, test runners, linters) require explicit approval from the owner first.

## Stack

- pnpm 11, Vitest, Oxlint with the vendored anti-slop plugin.
- Tauri 2 (Rust) in `src-tauri/`: OAuth Device Flow and keychain commands in `src/auth.rs`.
- Vue 3.5 with `<script setup lang="ts">`, Vue Router 4 (hash history), Pinia 3 setup stores.
- TanStack Query (`@tanstack/vue-query`) for all GitHub data fetching and caching.
- GSAP for all animation, through the engine in `src/animations/`.
- TypeScript ~6.0 in strict mode, Vite 7.
- CSS Modules (`<style module>`) on top of design tokens in `src/styles/tokens.css`.
- `@phosphor-icons/core` icons through `AppIcon` (names in `src/domain/icons.ts`, glyph map in `src/components/ui/icons.ts`) and `simple-icons` official language logos through the same map, Hanken Grotesk / Geist Mono fonts.

## Commands

Package manager: pnpm 11 (pinned in `packageManager`). Do not use npm or yarn; build scripts are allowlisted in `pnpm-workspace.yaml`.

```bash
pnpm install
pnpm tauri dev        # desktop app with hot reload
pnpm typecheck        # vue-tsc --noEmit
pnpm lint             # oxlint + vendored anti-slop rules
pnpm test             # vitest run
pnpm build            # typecheck + vite build
pnpm lint:design      # validate DESIGN.md
```

Run `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build` before considering a change done.

- Tests use Vitest and live next to the code as `*.test.ts`. Tests run in Node; add `// @vitest-environment jsdom` only to files that need the DOM. Prioritise pure modules in `src/domain/`; do not mock modules.
- Lint rules come from `.oxlintrc.json` and the vendored plugin in `tools/oxlint/anti-slop/` (provenance in its `UPSTREAM.md`). Never disable or downgrade a rule to get a pass; type assertions need a `SAFETY:` comment stating the checked invariant.

## Architecture

Dependencies point one way: `views → components → queries → stores → services / platform → domain`.

| Path | Responsibility | May import |
|---|---|---|
| `src/domain/` | Pure TypeScript: types, state mapping, ranking, diffing, time helpers | nothing from Vue, Tauri or `fetch` |
| `src/services/github/` | GitHub adapter: HTTP client, GraphQL queries, API → domain mappers | `domain` |
| `src/platform/tauri.ts` | Wrappers around Tauri APIs and commands | `domain` |
| `src/queries/` | TanStack Query client, key factory, query composables and the shared `useDashboard()` view model | `services`, `stores`, `platform`, `domain` |
| `src/stores/` | Pinia setup stores: client state only (auth session, settings, UI such as changed-row flashes) | `services`, `platform`, `domain` |
| `src/composables/` | Reusable Composition API logic (`use*`) | `queries`, stores, `domain`, `platform` |
| `src/directives/` | App-wide custom directives (`v-tooltip` and its shared state) | `domain`, `@/animations` |
| `src/components/ui/` | Presentational primitives: props in, events out, no store access | `domain` types, `@/directives` |
| `src/components/domain/` | GitHub-specific components | anything above |
| `src/views/` | Route-level containers | anything above |

Put business rules in `src/domain/` so they stay testable without Vue or the network.

## TypeScript rules

- **Mandatory skill:** Using the `/typescript` skill is mandatory whenever writing or editing TypeScript.
- Strict mode; no `any`. Use `unknown` plus narrowing for external data, generics for flexible helpers.
- Use `import type` or inline `type` specifiers for type-only imports.
- Prefer string-literal unions; use `as const` maps when runtime values are also needed and derive the type from them.
- Name reusable nested shapes instead of repeating inline object types.
- Model props that are only meaningful together as discriminated unions, not independent optionals.
- Type assertions do not validate input: narrow API responses in the mappers.

## Vue rules

- `<script setup lang="ts">` only; no Options API, no mixins.
- SFC order: `<script setup>`, `<template>`, `<style module>`. Inside the script: imports, props/emits/model, composables, state, computed, functions, watchers, lifecycle.
- Type-based `defineProps<…>()` and `defineEmits<…>()`; use `defineModel()` for v-model. Never mutate props.
- Use `useTemplateRef()` for template refs.
- Never combine `v-if` and `v-for` on one element; filter in a computed. Keys must be stable ids, not indexes.
- Composables start with `use`, return refs/computed and clean up timers, listeners and watchers.
- Pinia stores use the setup syntax; async actions handle loading, success and error.
- Presentational components have no store access or side effects; containers own data.
- `v-html` only for trusted bundled content (Phosphor and `simple-icons` SVGs), never for GitHub data.
- **Components must stay at or under 250 lines.** Extract logic to `src/domain/` or a composable, or split into child components, before crossing it.

## Data fetching rules

- TanStack Query owns all remote data: fetching, caching, polling, loading and error state. No hand-rolled caches, timers or loading/error flags for server state in stores or components.
- `src/queries/client.ts` builds the `QueryClient` (defaults, retry via `shouldRetry` in `domain/errors.ts`, 401 → `auth.markExpired()`); `keys.ts` is the only source of query keys (`githubKeys`).
- Query composables in `src/queries/github.ts` call `src/services/github/` and poll on `settings.pollMinutes`. Components read data through `useDashboard()`, provided once in `App.vue`; `dashboard.sync()` refetches active queries.
- Behaviour that compares syncs (row flashes, notifications) watches query data in `useSyncChanges()` and uses pure helpers in `domain/changes.ts`.
- Sign-out and session expiry clear the query cache.

## Animation rules

- GSAP is mandatory for animation. Import only from `@/animations`; do not import `gsap` elsewhere or write CSS keyframes/transitions for motion beyond simple hover/focus feedback (colour, or the opacity of a control revealed on hover/focus).
- Durations and easings come from the `--motion-*` tokens via `duration(token)` / `ease(token)`; add a token (in `tokens.css` and `DESIGN.md`) instead of hard-coding timings.
- Presets: `pulse`, `spin`, `shimmer` (loops), `ping`, `dialogIn`, `fadeOut`, `tooltipIn`; `rollIn`/`rollOut` for rolling counter digits, `growIn` for bars rising on mount; `slideTo` for state-driven moves (e.g. `ToggleSwitch`), `slideThumb` for the `SegmentedControl` thumb, `arcTo` for dial arcs, `killAnimations` on unmount. Tooltips go through `v-tooltip` (`v-tooltip:right="…"` picks the side) or `AppButton`'s `hint`, never the `title` attribute. Row flashes go through `v-flash`, button press feedback through `v-press`, and `useSpin` spins an icon that must finish its turn when stopped. Add new presets to `engine.ts`.
- Keyboard-summoned surfaces used all day (command palette, agent drawer) open and close without animation.
- Component motion: `useAnimation(templateRef, (el, reduced) => …, source?)` runs inside a scoped `gsap.matchMedia`, re-runs when the element, `source` or the motion preference changes, and reverts on unmount. Skip or shorten motion when `reduced` is true.
- `<Transition v-bind="transitionHooks(enter, leave)">` for enter/leave, `v-flash="changed"` for row change flashes; both skip motion under `prefers-reduced-motion`.

## Styling rules

- Component styles use `<style module>` and `$style`. Class names are kebab-case, accessed as `$style.row` or `$style['row-meta']`.
- Use `:global(...)` instead of `:deep(...)` to reach global classes from a module.
- Global classes live only in `src/styles/base.css`: typography roles (`t-*`), `muted`, `subtle`, `truncate`, `sr-only`, `selectable`, `panel`, `list`, `row`, `section`, `section-header`, `page`, `page-header`. Do not add globals for component-specific styling.
- Consume tokens only: `--color-*`, `--type-*`, `--space-*`, `--size-*`, `--radius-*`, `--motion-*`, `--shadow-*`. No raw hex/rgb colours or ad-hoc font sizes in components.
- `tokens.css` mirrors the `DESIGN.md` front matter; change both together.
- Respect `prefers-reduced-motion` and keep visible focus states.

## Conventions

- File names: `PascalCase.vue` components, `useCamelCase.ts` composables, `camelCase.ts` modules. Path alias `@/` maps to `src/`.
- Follow the surrounding style: 2-space indent, single quotes, no semicolons.
- No comments that restate code; comment only a non-obvious reason.
- Only `VITE_GITHUB_CLIENT_ID` is read from the environment. It is public by design; never put secrets in `VITE_*` variables because they are bundled into the app.
- Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`…).

<!-- graphify:start -->
## Graphify

- Global agent instructions take precedence over this generated guidance.
- Use Graphify for cross-file relationship or impact questions when an existing graph is available. Direct reads are appropriate for known files and small scoped edits.
- From the repository root, use `python -m graphify query "<question>" --budget 800`, `path`, `explain`, or `affected` as appropriate.
- If the graph is missing, stale, or unhelpful, use direct search. Do not repeat an unavailable-graph check within the same task.
- Build, update, or install Graphify only when requested or when graph maintenance is part of the task.
<!-- graphify:end -->
