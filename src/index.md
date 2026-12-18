---
layout: home
title: Nikrun — Modern Toolchain for Free Pascal

hero:
  name: Nikrun
  text: Modern, zero-config toolchain for Free Pascal
  tagline: Build, test, and debug native Free Pascal in seconds — with the cohesive developer workflow of modern ecosystems. Unites a portable multi-arch SDK, declarative <code>nik.yaml</code> builds, and decentralized packages across the standalone <code>nik</code> CLI, the official VS Code extension, and AI coding agents, strictly in user scope.

features:
  - title: Free Pascal Setup in Seconds
    details: Install <code>nik</code> with a single command (WinGet or one-line script) strictly in user scope (<code>~/.nikrun</code>) — no admin privileges, no global <code>PATH</code> or <code>/etc/fpc.cfg</code> edits. Go from zero to your first Free Pascal project in seconds.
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

## Toolchain & Platforms

Both the `nik` CLI and prebuilt Free Pascal Compilers run natively across 64-bit desktop, server, and CI environments:

| Name | Repository | Description |
| :--- | :--- | :--- |
| **CLI** | [`nikrun/cli`](https://github.com/nikrun/cli) | Dependency-free native Object Pascal binary managing the SDK, scaffolding, builds, packages, and `nik lsp`. |
| **SDK** | [`nikrun/sdk`](https://github.com/nikrun/sdk) | Automated portable Compiler, Target Units, Cross-Tools, and Sysroot builds (`3.2.2` to nightly `3.3.1`) for `x86_64` and `aarch64` across Windows, Linux, and macOS. |
| **VS Code** | [`nikrun/vscode`](https://github.com/nikrun/vscode) | Official extension ([`nikrun.nikrun`](https://marketplace.visualstudio.com/items?itemName=nikrun.nikrun)) on the Visual Studio Marketplace with live `nik lsp` diagnostics, semantic highlighting, inlay hints, `F5` debugging, Activity Bar views, Language Status switchers, and `nik.yaml` validation. |
| **GitHub Action** | [`nikrun/github-setup`](https://github.com/nikrun/github-setup) | Official GitHub Action (`uses: nikrun/github-setup@v1`) setting up `nik` across Linux, macOS, and Windows CI runners. |

## What's Next?

Build your first project in the [Quickstart](/docs/quickstart), read the [Overview](/docs/), or jump into the guides and references: [VS Code Extension](/docs/vscode) · [AI Agents](/docs/ai-agents) · [CLI Reference](/docs/reference/cli) · [Manifest & Lockfile Reference](/docs/reference/manifest)
