<p align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://nikrun.dev/brand/nikrun-lockup-dark.svg">
    <img alt="Nikrun" src="https://nikrun.dev/brand/nikrun-lockup-light.svg" height="52">
  </picture>
</p>

# Nikrun Website & Docs

[![Deploy GitHub Pages](https://github.com/nikrun/web/actions/workflows/pages.yml/badge.svg)](https://github.com/nikrun/web/actions/workflows/pages.yml)
[![License: GPL-3.0-or-later](https://img.shields.io/badge/license-GPL--3.0--or--later-blue.svg)](./LICENSE)
[![Website: nikrun.dev](https://img.shields.io/badge/website-nikrun.dev-0b0e14)](https://nikrun.dev)

> **Official [nikrun.dev](https://nikrun.dev) landing page, documentation hub, and cross-platform CLI installer endpoints.**

[nikrun.dev](https://nikrun.dev) · [CLI](https://github.com/nikrun/cli) · [SDKs](https://github.com/nikrun/sdk) · [VS Code Extension](https://github.com/nikrun/vscode) · [GitHub Action](https://github.com/nikrun/github-setup) · **[Website](https://github.com/nikrun/web)** · [Examples](https://github.com/nikrun/examples)

---

**Nikrun Website & Docs** powers **[nikrun.dev](https://nikrun.dev)** — the canonical public documentation hub for **Nikrun**, built with **[VitePress](https://vitepress.dev/)**, alongside the hosted CLI installer scripts (`install.ps1`, `install.sh`), canonical brand assets (`https://nikrun.dev/brand/*`), JSON Schemas (`https://nikrun.dev/schemas/*`), and generated [`llms.txt`](https://nikrun.dev/llms.txt) / [`llms-full.txt`](https://nikrun.dev/llms-full.txt) bundles.

For end-user CLI installation and usage instructions, see **[nikrun.dev/docs/installation](https://nikrun.dev/docs/installation)** and **[nikrun.dev/docs](https://nikrun.dev/docs/)**.

---

## Local Development

```bash
git submodule update --init --recursive
npm install       # Install dependencies & sync brand assets
npm run dev       # Start local VitePress dev server with HMR (http://localhost:5173)
npm run build     # Build static production site & llms.txt into .vitepress/dist/
npm run preview   # Preview production build locally
```

---

## Repository Structure

```text
web/
├── .github/
│   └── workflows/pages.yml        # Automated VitePress build & GitHub Pages deployment
├── .vitepress/
│   ├── config.mts                 # Site navigation, sidebar, metadata & VitePress config
│   └── theme/                     # Custom Nikrun theme components & stylesheet
├── brand/                         # Shared Nikrun brand & icon assets (Git submodule)
├── scenes/                        # Declarative scene-runner screenshot & video definitions
├── scripts/                       # Brand sync, changelog & llms.txt generators
└── src/
    ├── index.md                   # nikrun.dev landing page
    ├── docs/                      # Canonical end-user & reference documentation
    │   └── reference/             # CLI, manifest/lockfile, environment, changelog & FAQ
    └── public/                    # Static assets (CNAME, favicons, schemas, install/uninstall scripts)
```

---

## License

Copyright (c) 2026 The Nikrun Contributors.

Licensed under the **GNU General Public License v3.0 or later** (`GPL-3.0-or-later`) — see [LICENSE](./LICENSE).
