---
layout: home
title: Nikrun — Modern Toolchain for Free Pascal

hero:
  name: Nikrun
  text: Modern, zero-config toolchain for Free Pascal.
  tagline: One standalone native binary (<code>nik</code>) uniting a portable multi-arch Free Pascal SDK, declarative builds (<code>nik.yaml</code>), decentralized packages, and a built-in Language Server strictly in user scope.
  actions:
    - theme: brand
      text: Quickstart
      link: /docs/quickstart
    - theme: alt
      text: Documentation
      link: /docs/
    - theme: alt
      text: GitHub
      link: https://github.com/nikrun

features:
  - title: Free Pascal Setup in Seconds
    details: Install <code>nik</code> with a single command strictly in user scope (<code>~/.nikrun</code>) — no admin privileges, no global <code>PATH</code> or <code>/etc/fpc.cfg</code> edits. Go from zero to your first Free Pascal project in seconds.
    link: /docs/installation
    linkText: Installation
  - title: Multi-Version & Multi-Arch SDK
    details: Install SHA-256-verified Free Pascal <code>3.2.2</code>, <code>3.2.4</code>, and nightly <code>3.3.1</code> Compilers side by side in seconds across Windows, Linux, and macOS (<code>x86_64</code> & <code>aarch64</code>), plus cross-compilation components on demand.
    link: /docs/sdks
    linkText: SDK Guide
  - title: Declarative Builds
    details: Configure programs, shared libraries, and packages in one clean <code>nik.yaml</code> manifest with exact compiler pinning, profiles, OS/CPU overlays, and direct <code>ppc*</code> execution.
    link: /docs/projects
    linkText: Projects & Builds
  - title: Decentralized Packages
    details: Resolve Git repository, archive URL, and local path dependencies via Minimal Version Selection with cryptographic SHA-256 lockfiles (<code>nik.lock</code>) and immutable caching.
    link: /docs/packages
    linkText: Package Management
  - title: VS Code Extension & Language Server
    details: Live Free Pascal diagnostics, semantic highlighting, inlay hints, RTL navigation, <code>F5</code> debugging, Test Explorer, Activity Bar views, Language Status switchers, and <code>nik.yaml</code> validation powered by <code>nik</code>.
    link: /docs/vscode
    linkText: VS Code Extension
  - title: One Native Binary, CI & Agent Ready
    details: Written in pure Object Pascal with zero external runtime dependencies. Provides structured <code>--json</code> diagnostics, worktree-safe caches, and automatic <code>CI</code> detection.
    link: /docs/ci
    linkText: CI/CD
---

## Quick Install

Install the standalone `nik` CLI strictly into your user directory (`~/.nikrun`):

::: code-group

```powershell [Windows]
irm https://nikrun.dev/install.ps1 | iex
```

```bash [Linux]
curl -fsSL https://nikrun.dev/install.sh | bash
```

```bash [macOS]
curl -fsSL https://nikrun.dev/install.sh | bash
```

:::

See [Installation](/docs/installation) for `insider` pre-release channels, version pinning, manual `.zip` archives, and uninstallation flags.

## Workflow in 60 Seconds

Provision a prebuilt Free Pascal Compiler, scaffold a declarative `nik.yaml` manifest, and compile an optimized native binary into `.nik/bin/` while keeping `.ppu` and `.o` artifacts isolated in `.nik/cache/`:

::: code-group

```bash [Terminal]
# Optional: pre-install Free Pascal 3.2.4 (nik build also installs missing SDK components automatically)
nik sdk install 3.2.4

# Create project layout & manifest
nik init hello-nikrun
cd hello-nikrun

# Compile optimized release executable
nik build -p release
```

```yaml [nik.yaml]
schemaVersion: 1

program:
  name: hello-nikrun
  version: 0.1.0
  entry: src/main.pas

  toolchain:
    fpc: 3.2.4

  build:
    mode: objfpc
    longStrings: true
    unitPaths: [src]
```

:::

## Toolchain & Platforms

Both the `nik` CLI and prebuilt Free Pascal Compilers run natively across 64-bit desktop, server, and CI environments:

| Name | Repository | Description |
| :--- | :--- | :--- |
| **`nik` CLI** | [`nikrun/cli`](https://github.com/nikrun/cli) | Dependency-free native Object Pascal binary managing the SDK, scaffolding, builds, packages, and `nik lsp`. |
| **Nikrun SDK** | [`nikrun/sdk`](https://github.com/nikrun/sdk) | Automated portable Compiler, Target Units, Cross-Tools, and Sysroot builds (`3.2.2` to nightly `3.3.1`) for `x86_64` and `aarch64` across Windows, Linux, and macOS. |
| **Nikrun for VS Code** | [`nikrun/vscode`](https://github.com/nikrun/vscode) | Official extension (`nikrun.vscode`) with live `nik lsp` diagnostics, semantic highlighting, inlay hints, `F5` debugging, Activity Bar views, Language Status switchers, and `nik.yaml` validation. |
| **GitHub Action** | [`nikrun/github-setup`](https://github.com/nikrun/github-setup) | Official GitHub Action (`uses: nikrun/github-setup@v1`) setting up `nik` across Linux, macOS, and Windows CI runners. |

Continue in the documentation: [Overview](/docs/) · [Quickstart](/docs/quickstart) · [CLI Reference](/docs/reference/cli) · [Manifest & Lockfile Reference](/docs/reference/manifest)
