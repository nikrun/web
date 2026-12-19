# Overview

**Nikrun** is a development environment for **Free Pascal & Object Pascal** that lives entirely in your user directory. You install one small program, `nik`. It downloads the compiler, builds your projects, fetches dependencies, and plugs into VS Code, CI, and AI agents. Nothing is installed system-wide and no administrator rights are needed.

## How the Pieces Fit Together

A typical project goes through the same few steps, and each step has one guide:

1. **Install** `nik` and a Compiler ([Installation](./installation), [SDK](./sdks)).
2. **Describe** your project in a single file, `nik.yaml` ([Project](./projects)).
3. **Add** libraries from Git, archives, or local folders ([Packages](./packages)).
4. **Build, run, and test** with `nik build`, `nik run`, and `nik test` ([Building](./builds), [Running](./running), [Testing](./testing)).
5. **Ship** to other targets and to CI ([Cross-Compiling](./cross-compiling), [CI/CD](./ci)).

The same workflow is available in your editor ([VS Code](./vscode)) and to automation ([AI Agents](./ai-agents)).

## Core Ideas

- **One tool.** `nik` is the only thing you install. It manages the compiler, the build, and the dependencies.
- **One file per project.** `nik.yaml` says what you build and what it needs. `nik` generates `nik.lock` automatically. It pins exact dependency versions, and you commit it.
- **Isolated and reproducible.** Compilers, caches, and sources live under `~/.nikrun` and in the project's `.nik` folder.
- **Source-first packages.** Dependencies come straight from Git, archives, or folders. No central registry is required.

New terms are explained in the [Glossary](./reference/glossary).

## Repositories

The Nikrun tools are developed as four open source repositories under the [`nikrun` GitHub organization](https://github.com/nikrun):

| Part | What it is |
| :--- | :--- |
| [CLI](https://github.com/nikrun/cli) | The native `nik` program. |
| [SDK](https://github.com/nikrun/sdk) | Prebuilt, checksum-verified Free Pascal Compilers from `3.2.2` to nightly `3.3.1`, plus what you need to cross-compile. |
| [VS Code extension](https://github.com/nikrun/vscode) | Diagnostics, debugging, and a Test Explorer. See [VS Code](./vscode). |
| [GitHub Action](https://github.com/nikrun/github-setup) | Sets up `nik` on CI runners. See [CI/CD](./ci). |

All official domains and accounts are listed under [Online Presences](./reference/online-presences).

## Supported Systems

Both the `nik` CLI and prebuilt Compilers run natively on 64-bit operating systems:

| Operating System | x86_64 | aarch64 (ARM64) | Targets |
| :--- | :---: | :---: | :--- |
| **Windows** | Yes | Yes | `x86_64-win64`, `aarch64-win64` |
| **Linux** | Yes | Yes | `x86_64-linux`, `aarch64-linux` |
| **macOS** | Yes | Yes (Apple Silicon) | `x86_64-darwin`, `aarch64-darwin` |

## Comparison

Nikrun builds directly on the upstream Free Pascal compiler while targeting a different workflow than existing setup options. The official `freepascal.org` installers provide traditional system-wide installations, and `fpcupdeluxe` excels at compiling custom Free Pascal and Lazarus IDE setups locally from source. Nikrun is designed for developers and teams who want an instant, isolated CLI and VS Code workflow with zero system setup:

| Aspect | Official freepascal.org Installers | fpcupdeluxe | Nikrun |
| :--- | :--- | :--- | :--- |
| **System impact** | Global OS installers, admin/root rights, global `/etc/fpc.cfg` and `PATH` | Compiles Free Pascal and Lazarus locally from source | User scope only (`~/.nikrun`), no admin/root rights, prebuilt `.zip` SDK components |
| **Parallel versions** | Static releases collide in global `PATH` / `fpc.cfg` | Supported via local source builds | Side-by-side `3.2.2`, `3.2.4`, `3.2.5`, and nightly `3.3.1` in seconds |
| **RTL sources** | Often separate download or OS-specific path | Installed locally | Bundled in every Compiler (`source/rtl`, `source/packages`) |
| **Build and packages** | Compiler only (`fpc` CLI flags / Makefiles) | Focused on Lazarus IDE setup | Declarative `nik.yaml`, `nik pkg` & `nik.lock`, isolated `.nik/cache/` |
| **Editor and CI** | External setup required | Lazarus IDE | Built-in `nik lsp`, official VS Code extension, and `--json` CLI output |

## Name and Design Identity

- **Name (Nikrun / `nik`):** Named in tribute to **Niklaus Wirth** (1934–2024), creator of Pascal, Modula-2, and Oberon, paired with **`run`** for zero-config execution and sub-second native compilation.
- **The `:=>` Emblem:** Fuses Wirth's signature Pascal assignment operator **`:=`** with a forward CLI prompt chevron **`>`** (*declare in Object Pascal, build and run instantly*). Its rectangular, pixel-grid-aligned geometry matches the Cascadia Code Bold wordmark and renders cleanly across 16 px file trees, 24 px monochrome VS Code icons, Unicode half-blocks, and 7-bit ASCII (`nik version`).
- **Turbo Yellow Accent:** The colon squares carry **Turbo Yellow** (`#FACC15` on dark surfaces, `#E5A000` on light surfaces, and ANSI Yellow in 16-color terminals), an homage to the iconic VGA yellow-and-white syntax palette of **Borland Turbo Pascal 4–7** (1987–1992).


## Next Steps

- [Installation](./installation): install the `nik` CLI on Windows, Linux, or macOS.
- [Quickstart](./quickstart): build, run, and test your first project.
- [Glossary](./reference/glossary): the terms used throughout the documentation.
