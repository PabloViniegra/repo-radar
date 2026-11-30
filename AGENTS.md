# AGENTS.md

Instructions for AI coding agents working on Repo Radar.

## Goal

Repo Radar is a single-user desktop dashboard for the owner's GitHub repositories: failing Actions, review requests, pull requests and issues at a glance. Product context lives in [`PRODUCT.md`](./PRODUCT.md); the visual system lives in [`DESIGN.md`](./DESIGN.md).

Hard constraints:

- No telemetry or third-party network calls. The CSP only allows `api.github.com` and GitHub avatars.
- The GitHub token lives only in the OS keychain (Rust side). Never persist it in `localStorage`, files or `.env`.
- New dependencies (e.g. zod, TanStack Query, drizzle, test runners, linters) require explicit approval from the owner first.

## Stack

- Tauri 2 (Rust) in `src-tauri/`: OAuth Device Flow and keychain commands in `src/auth.rs`.
- Vue 3.5 with `<script setup lang="ts">`, Vue Router 4 (hash history), Pinia 3 setup stores.
- TypeScript ~5.8 in strict mode, Vite 7.
- CSS Modules (`<style module>`) on top of design tokens in `src/styles/tokens.css`.
- `@primer/octicons` icons, Geist / Geist Mono fonts.

## Commands

```bash
npm install
npm run tauri dev     # desktop app with hot reload
npm run typecheck     # vue-tsc --noEmit
npm run build         # typecheck + vite build
npm run lint:design   # validate DESIGN.md
```

Run `npm run typecheck` and `npm run build` before considering a change done. There is no test runner yet.

## Architecture

Dependencies point one way: `views → components → stores → services / platform → domain`.

| Path | Responsibility | May import |
|---|---|---|
| `src/domain/` | Pure TypeScript: types, state mapping, ranking, diffing, time helpers | nothing from Vue, Tauri or `fetch` |
| `src/services/github/` | GitHub adapter: HTTP client, GraphQL queries, API → domain mappers | `domain` |
| `src/platform/tauri.ts` | Wrappers around Tauri APIs and commands | `domain` |
| `src/stores/` | Pinia setup stores: orchestration, sync, persisted settings | `services`, `platform`, `domain` |
| `src/composables/` | Reusable Composition API logic (`use*`) | stores, `domain`, `platform` |
| `src/components/ui/` | Presentational primitives: props in, events out, no store access | `domain` types only |
| `src/components/domain/` | GitHub-specific components | anything above |
| `src/views/` | Route-level containers | anything above |

Put business rules in `src/domain/` so they stay testable without Vue or the network.

## TypeScript rules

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
- `v-html` only for trusted bundled content (octicon SVGs), never for GitHub data.
- **Components must stay at or under 250 lines.** Extract logic to `src/domain/` or a composable, or split into child components, before crossing it.

## Styling rules

- Component styles use `<style module>` and `$style`. Class names are kebab-case, accessed as `$style.row` or `$style['row-meta']`.
- Use `:global(...)` instead of `:deep(...)` to reach global classes from a module.
- Global classes live only in `src/styles/base.css`: typography roles (`t-*`), `muted`, `subtle`, `truncate`, `selectable`, `card`, `list`, `row`, `flash`, `section`, `section-header`, `page`, `page-header`. Do not add globals for component-specific styling.
- Consume tokens only: `--color-*`, `--type-*`, `--space-*`, `--size-*`, `--radius-*`, `--motion-*`, `--shadow-*`. No raw hex/rgb colours or ad-hoc font sizes in components.
- `tokens.css` mirrors the `DESIGN.md` front matter; change both together.
- Respect `prefers-reduced-motion` and keep visible focus states.

## Conventions

- File names: `PascalCase.vue` components, `useCamelCase.ts` composables, `camelCase.ts` modules. Path alias `@/` maps to `src/`.
- Follow the surrounding style: 2-space indent, single quotes, no semicolons.
- No comments that restate code; comment only a non-obvious reason.
- Only `VITE_GITHUB_CLIENT_ID` is read from the environment. It is public by design; never put secrets in `VITE_*` variables because they are bundled into the app.
- Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`…).
