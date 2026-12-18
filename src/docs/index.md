# Overview

**Nikrun** is a user-scope toolchain for **Free Pascal & Object Pascal**. It combines a dependency-free native CLI (`nik`), a portable multi-arch Free Pascal SDK (`nik sdk`), a declarative project manifest (`nik.yaml`), decentralized package management (`nik pkg`), a built-in Language Server (`nik lsp`), and an official VS Code extension.

## Toolchain

| Name | Repository | Purpose |
| :--- | :--- | :--- |
| **CLI** | [`nikrun/cli`](https://github.com/nikrun/cli) | Standalone native `nik` binary managing the SDK, project scaffolding, builds, packages, and `nik lsp`. |
| **SDK** | [`nikrun/sdk`](https://github.com/nikrun/sdk) | Prebuilt, SHA-256-verified Free Pascal Compilers (`3.2.2` to nightly `3.3.1`, with bundled RTL and package sources) plus Target Units, Cross-Tools, and Sysroots. |
| **VS Code** | [`nikrun/vscode`](https://github.com/nikrun/vscode) | Official extension ([`nikrun.nikrun`](https://marketplace.visualstudio.com/items?itemName=nikrun.nikrun)) on the Visual Studio Marketplace with live `nik lsp` diagnostics, semantic highlighting, inlay hints, `F5` debugging, Test Explorer, Activity Bar views (`Projects`, `Dependencies`, `SDK`), Language Status switchers, and `nik.yaml` validation. |
| **GitHub Action** | [`nikrun/github-setup`](https://github.com/nikrun/github-setup) | Official GitHub Action (`uses: nikrun/github-setup@v1`) setting up `nik` across Linux, macOS, and Windows CI runners. |

For all official domains, Git namespaces (GitHub and GitLab), and marketplace publisher accounts, see [Online Presences](/docs/reference/online-presences).

## Packages

Nikrun uses a decentralized, source-first package model (`nik pkg`) with no central registry requirement. Dependencies in `nik.yaml` reference Git repositories (`@<semver>` or `@<commit>`), archive URLs, or local paths directly, resolved via Minimal Version Selection and pinned with cryptographic SHA-256 hashes in `nik.lock`. Any Git repository with a `package:` manifest is ready to consume—and existing Free Pascal & Object Pascal repositories without `nik.yaml` work directly via `unitPaths` mappings. See [Packages](./packages) for details.

## Terminology

Nikrun uses a fixed set of terms across the `nik` CLI, VS Code extension, and documentation:

| Term | File / Location | Meaning |
| :--- | :--- | :--- |
| **SDK** | `~/.nikrun/sdk/` | Everything `nik` installs to compile and cross-compile Free Pascal code, managed via `nik sdk`. |
| **SDK Component** | `~/.nikrun/sdk/<kind>/<id>/` | One installed or installable part of the SDK. There are four kinds: **Compiler**, **Target Units**, **Cross-Tools**, and **Sysroot**. |
| **Compiler** | `~/.nikrun/sdk/compilers/<id>/` | Self-contained Free Pascal compiler for your host (`ppc*`, optional companion `ppcross*` cross-compilers, host binutils, `fpc.cfg`, precompiled `.ppu` units, and `source/`). |
| **Target Units** | `~/.nikrun/sdk/targetunits/<id>/` | Host-independent precompiled RTL and standard package `.ppu` units for another target, commit-matched to the Compiler. |
| **Cross-Tools** | `~/.nikrun/sdk/crosstools/<id>/` | Host-specific GNU cross-binutils (`as` / `ld`) for cross-compiling to Linux targets. |
| **Sysroot** | `~/.nikrun/sdk/sysroots/<id>/` | Host-independent minimal Linux C runtime sysroot (`glibc-2.31` / Debian 11 baseline) for Linux cross-linking. |
| **Component Manifest** | `component.json` | Machine-readable metadata inside every SDK component (`kind: compiler \| targetunits \| crosstools \| sysroot`, version/commit, host or target triplet, and relative paths). |
| **SDK Index** | `index.json` | Remote catalog published by `nikrun/sdk` listing available SDK components (`compilers`, `targetUnits`, `crossTools`, `sysroots`) and SHA-256 checksums. |
| **Project Manifest** | `nik.yaml` | Developer-maintained file in the project root declaring the project type, compiler version, build settings, dependencies, and profiles. |
| **Project Type** | `program` \| `library` \| `package` | Top-level key in `nik.yaml` defining whether the project builds an executable, a shared library, or a source unit package. |
| **Lockfile** | `nik.lock` | Auto-generated file locking exact dependency versions, Git commits, and SHA-256 hashes. |
| **Profile** | `profiles.<name>` / `-p <name>` | Named build configuration in `nik.yaml` (such as `debug` or `release`). |
| **Target** | `<cpu>-<os>` | Target CPU and operating system triplet (for example `x86_64-win64` or `aarch64-darwin`). |
| **Build Cache** | `.nik/cache/` | Project-local directory storing compiled `.ppu` and `.o` files per Compiler and profile. |
| **Package Cache** | `~/.nikrun/cache/pkg/` | Read-only user-scope directory storing downloaded package sources. |

## Platforms

Both the `nik` CLI and prebuilt Free Pascal Compilers run natively on 64-bit operating systems:

| Operating System | x86_64 | aarch64 (ARM64) | Target Triplets |
| :--- | :---: | :---: | :--- |
| **Windows** | Yes | Yes | `x86_64-win64`, `aarch64-win64` |
| **Linux** | Yes | Yes | `x86_64-linux`, `aarch64-linux` |
| **macOS** | Yes | Yes (Apple Silicon) | `x86_64-darwin`, `aarch64-darwin` |

## Comparison

Nikrun builds directly on the upstream Free Pascal compiler while targeting a different workflow than existing setup options. The official `freepascal.org` installers provide traditional system-wide installations, and `fpcupdeluxe` excels at compiling custom Free Pascal and Lazarus IDE setups locally from source. Nikrun is designed for developers and teams who want an instant, isolated CLI and VS Code workflow with zero system setup:

| Aspect | Official freepascal.org Installers | fpcupdeluxe | Nikrun |
| :--- | :--- | :--- | :--- |
| **System impact** | Global OS installers, admin/root rights, global `/etc/fpc.cfg` and `PATH` | Compiles FPC and Lazarus locally from source | User scope only (`~/.nikrun`), no admin/root rights, prebuilt `.zip` SDK components |
| **Parallel versions** | Static releases collide in global `PATH` / `fpc.cfg` | Supported via local source builds | Side-by-side `3.2.2`, `3.2.4`, `3.2.5`, and nightly `3.3.1` in seconds |
| **RTL sources** | Often separate download or OS-specific path | Installed locally | Bundled in every Compiler (`source/rtl`, `source/packages`) |
| **Build & packages** | Compiler only (`fpc` CLI flags / Makefiles) | Focused on Lazarus IDE setup | Declarative `nik.yaml`, `nik pkg` & `nik.lock`, isolated `.nik/cache/` |
| **Editor & CI** | External setup required | Lazarus IDE | Built-in `nik lsp`, official VS Code extension, and `--json` CLI output |

## Name & Design Identity

- **Name (`Nikrun` / `nik`):** Named in tribute to **Niklaus Wirth** (1934–2024), creator of Pascal, Modula-2, and Oberon, paired with **`run`** for zero-config execution and sub-second native compilation.
- **The `:=>` Emblem:** Fuses Wirth's signature Pascal assignment operator **`:=`** with a forward CLI prompt chevron **`>`** (*declare in Object Pascal, build and run instantly*). Its rectangular, pixel-grid-aligned geometry matches the `Cascadia Code Bold` wordmark and renders cleanly across `16 px` file trees, `24 px` monochrome VS Code icons, Unicode half-blocks, and 7-bit ASCII (`nik version`).
- **Turbo Yellow Accent:** The colon squares carry **Turbo Yellow** (`#FACC15` on dark surfaces, `#E5A000` on light surfaces, and `ANSI Yellow` in 16-color terminals) — an homage to the iconic VGA yellow-and-white syntax palette of **Borland Turbo Pascal 4–7** (1987–1992).

## Next Steps

- [Installation](./installation) — Install the `nik` CLI via WinGet, one-line script, or release archive on Windows, Linux, or macOS.
- [Quickstart](./quickstart) — Install a Free Pascal Compiler and compile your first project in 60 seconds.
- [Cross-Compiling](./cross-compiling) — Build for Windows and Linux across host platforms with `--target`.
