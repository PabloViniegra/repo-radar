# Security Policy

## Supported versions

Security fixes are released on the latest minor/patch version from `main`.

| Version | Supported |
|---|---|
| Latest release | Yes |
| Older releases | No |

## Reporting a vulnerability

Please **do not** report security vulnerabilities through public GitHub issues, pull requests, or discussions.

Instead, use [GitHub Private Vulnerability Reporting](https://github.com/PabloViniegra/repo-radar/security/advisories/new) to submit a confidential report. Include:

- A clear description of the vulnerability and its potential impact
- Steps to reproduce or a minimal proof of concept
- Affected OS, Tauri/app version, and any relevant configuration (e.g. Eve agent enabled)

You should receive an acknowledgement within 5 business days. Once a fix is verified, we will coordinate disclosure and credit you in the advisory if desired.

## Security architecture highlights

- **Token storage:** GitHub and Eve tokens are stored exclusively in the OS keychain via the Rust backend (`src-tauri/src/auth.rs`) and are never persisted to `localStorage`, disk, or `VITE_*` build variables.
- **Strict CSP:** The webview only communicates with `api.github.com`, GitHub avatars, and the local Rust loopback proxy (`http://127.0.0.1:*`) when the opt-in Eve agent is configured.
- **Signed releases:** Desktop installers and updater manifests (`latest.json`) are signed in CI and verified by the Tauri updater plugin before installation.
