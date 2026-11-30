# Upstream

- Source: `install-anti-slop` skill, bundled `assets/anti-slop/` (local skill copy, not a Git checkout).
- Source commit: unknown. Pristine snapshot identity: SHA-256 over the sorted per-file SHA-256 list of the copied tree, `24f771967ed0c6595fcac4adb93086b4996ccb06a570146f059e720bbf807acf` (computed before this file was added).
- Installed: 2026-11-30, `tools/oxlint/anti-slop/` (generic plugin `index.ts`; the `effect/` plugin is copied but not registered because the project does not depend on `effect`).
- Toolchain: `oxlint` and `@oxlint/plugins` pinned at `1.96.0`.
- Deviations: none. Vendored Stylistic code keeps its own `vendor/eslint-stylistic/LICENSE` and `UPSTREAM.md`.
