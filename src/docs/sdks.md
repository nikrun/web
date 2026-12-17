# SDK

The Nikrun SDK is everything `nik` installs to build Free Pascal code: prebuilt, portable compilers (`nikrun/sdk`) plus the extra parts needed for cross-compiling. All of it lives side by side inside `~/.nikrun/sdk/`. There is no global "active" compiler on your machine—each project specifies its required compiler version in `nik.yaml` under `toolchain.fpc`.

<NikDocMedia id="sdks" />

## SDK Components

The SDK consists of five kinds of SDK components. `nik build` installs missing Compiler and cross-compilation components automatically; `nik sdk` lets you manage all of them explicitly.

| SDK component | Installed at | Contents |
|---|---|---|
| **Compiler** | `~/.nikrun/sdk/compilers/<id>/` | Free Pascal compiler for your host, with precompiled RTL and package units, their sources, and `fpc.cfg`. |
| **Target Units** | `~/.nikrun/sdk/targetunits/<id>/` | Precompiled RTL and package units for another target platform, commit-matched to the Compiler. |
| **Cross-Tools** | `~/.nikrun/sdk/crosstools/<id>/` | Host-specific GNU cross-binutils (assembler, linker) for cross-linking Linux targets. |
| **Sysroot** | `~/.nikrun/sdk/sysroots/<id>/` | Minimal Linux C runtime sysroot (`glibc-2.31` / Debian 11 baseline). |
| **Documentation** | `~/.nikrun/sdk/docs/<id>/` | Platform-independent Free Pascal documentation for offline reference and code intelligence. |

Every SDK component carries one manifest, `component.json`, whose `kind` field (`compiler`, `targetunits`, `crosstools`, `sysroot`, `docs`) identifies it (see [Component Manifest](/docs/reference/manifest#_3-component-manifest-component-json)).

## What's in a Compiler?

A Compiler is a self-contained, relocatable Free Pascal toolchain for one compiler version and one host platform (`<cpu>-<os>`), optionally paired with companion cross-compilers (`ppcrossx64` / `ppcrossa64`). It bundles everything `nik` needs to build, test, and navigate your code, so nothing has to be installed system-wide:

| Part | Location | Purpose |
|---|---|---|
| **Compiler binaries** | `bin/<cpu>-<os>/` | Native CPU backend (`ppcx64` or `ppca64`), companion cross-compilers (`ppcross*`), `fpc`, and `fpcmkcfg`. |
| **Binutils** | `bin/<cpu>-<os>/` | Host assembler and linker the compiler calls. |
| **Configuration** | `bin/<cpu>-<os>/` | Generated, isolated compiler configuration `fpc.cfg` for this Compiler. |
| **Precompiled units** | `units/<cpu>-<os>/` | `.ppu` and `.o` files for the RTL and standard packages (`rtl`, `fcl-*`, `rtl-generics`, ...). |
| **Sources** | `source/` | RTL and standard package sources, used by `nik lsp` for code navigation. |
| **Component Manifest** | `component.json` | `kind: compiler`, version, upstream Git commit, host triplet, cross-compilers, and relative paths; used by `nik` to verify integrity. |
| **Licenses** | `licenses/` | Upstream Free Pascal and binutils license notices. |

The full directory layout is described under [Directory Layout & `component.json`](#directory-layout-component-json).

## Commands

```bash
nik sdk list                 # List locally installed SDK components
nik sdk list --remote        # List all prebuilt Compilers, Target Units, Cross-Tools & Sysroots
nik sdk install 3.2.4        # Download, verify SHA-256, and configure FPC 3.2.4
nik sdk install 3.3.1        # Install nightly trunk alongside 3.2.4
nik sdk install 3.3.1 --target x86_64-linux  # Install Compiler + Target Units (+ Cross-Tools & Sysroot)
nik sdk install --tools linux                # Install GNU Cross-Tools for Linux
nik sdk install --sysroot aarch64-linux      # Install Linux ARM64 Sysroot
nik sdk install 3.2.4 --docs                 # Install Free Pascal Documentation for 3.2.4
nik sdk update               # Update all installed Compilers & Documentation to the newest remote commits
nik sdk update 3.3.1         # Update a single FPC version
nik sdk info 3.2.4           # Inspect verified compiler, unit, source, and documentation paths
nik sdk uninstall 3.2.2      # Remove an installed Compiler
nik sdk uninstall 3.2.4 --docs               # Remove Documentation for 3.2.4
nik sdk uninstall 3.3.1 --target x86_64-linux # Remove Target Units
```

You can also install a downloaded `.zip` archive or extracted folder offline—`nik sdk install` detects whether it is a Compiler, Target Units, Cross-Tools, Sysroot, or Documentation archive from the `kind` in its `component.json`:

```bash
nik sdk install ./nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-win64.zip
```

`nik sdk list` and `nik sdk info <version>` also report the disk space used by each installed SDK component as well as total storage across `~/.nikrun/` (exposed as `sizeBytes` and `totalSizeBytes` with `--json`). Both `nik sdk install` and `nik sdk update` support `--json` for a single structured summary and `--json-stream` for live NDJSON progress events (`step`, `progress`, `log`, `done`, `error`; see [CLI Reference](/docs/reference/cli#ndjson-progress-stream-json-stream)).

## Cross-Compilation Components

Cross-compiling keeps your native Compiler lean by downloading target-only SDK components on demand (see [Cross-Compiling](/docs/cross-compiling) for the full matrix and workflow):

- **Target Units (`~/.nikrun/sdk/targetunits/<id>/`)** — Precompiled RTL and package `.ppu` units for the target platform (`kind: targetunits`), commit-matched to your Compiler.
- **Cross-Tools (`~/.nikrun/sdk/crosstools/<id>/`)** — Host-specific GNU cross-binutils (`kind: crosstools`) for cross-linking Linux targets from Windows, Linux, or macOS.
- **Sysroot (`~/.nikrun/sdk/sysroots/<id>/`)** — Minimal Linux C runtime sysroots (`kind: sysroot`, `glibc-2.31` baseline).

## Versions, Targets & Commit-Aware Updates

[`nikrun/sdk`](https://github.com/nikrun/sdk) builds portable SDK component archives automatically from upstream Free Pascal release, maintenance, and development branches whenever new commits land.

For rolling branches such as `3.2.5` (`fixes_3_2`) and nightly `3.3.1` (`main`), the Free Pascal version number stays constant while upstream Git commits advance. Nikrun tracks the exact upstream `git.commit` inside every Compiler's `component.json`:

- `nik sdk list --remote` (and the VS Code Language Status menu and SDK sidebar view) compares your locally installed `git.commit` against the remote `index.json` and highlights available commit updates.
- `nik sdk update` (or `nik sdk update 3.3.1`) downloads and SHA-256-verifies newer remote builds for your installed versions and removes the superseded commit folder automatically.

For the current list of published Free Pascal versions, upstream Git commits, and OS/CPU targets:

- View the automated release matrix on [**`nikrun/sdk` Releases (`latest`)**](https://github.com/nikrun/sdk/releases/latest).
- Or query the live SDK Index directly from your terminal with `nik sdk list --remote`.

> [!NOTE]
> On Windows ARM64 (`aarch64-win64`), trunk builds run natively as ARM64 (`ppca64.exe`). For earlier `3.2.x` versions where upstream Free Pascal has no native `aarch64-win64` target, `nik` automatically resolves and runs the compatible `x86_64-win64` Compiler.

## Directory Layout & `component.json`

Every extracted Compiler under `~/.nikrun/sdk/compilers/<id>/` shares an identical layout across Windows, Linux, and macOS:

```text
~/.nikrun/sdk/compilers/nikrun-fpc-sdk-<version>-<commitShortSha>-<hostCpu>-<hostOs>/
├── component.json         # Component Manifest (kind: compiler, version, Git commit, host triplet, crossCompilers, paths)
├── bin/<cpu>-<os>/        # ppc*, optional ppcross*, fpc, fpcmkcfg, binutils, and fpc.cfg
├── units/<cpu>-<os>/      # Precompiled .ppu & .o units (rtl, fcl-*, rtl-generics, ...)
├── source/
│   ├── rtl/               # Clean RTL sources (.pas, .pp, .inc) for nik lsp navigation
│   └── packages/          # Clean standard package sources for nik lsp navigation
└── licenses/              # Upstream Free Pascal & binutils license notices
```

Unlike the developer-authored **Project Manifest** (`nik.yaml`), the **Component Manifest** (`component.json`) is generated during SDK packaging and read by `nik` to verify toolchain integrity and locate compilers without searching the system `PATH`.

## Isolated `fpc.cfg` & Direct `ppc*` Invocation

1. **Per-Compiler `fpc.cfg`:** During `nik sdk install`, `nik` generates a self-contained `fpc.cfg` inside `bin/<cpu>-<os>/` (automatically resolving Xcode SDK sysroots via `xcrun` on macOS and multiarch library paths on Linux). When cross-compiling, `nik build --target` writes an isolated `fpc-cross-<targetTriplet>.cfg` inside the project's `.nik/cache/.../gen/` directory pointing to your Compiler, Target Units, and any required Cross-Tools or Sysroot.
2. **Direct compiler execution:** In Free Pascal, `fpc` is only a thin wrapper executable that looks up a CPU backend (`ppcx64`, `ppca64`, or `ppcross*`) on `PATH`. `nik build` and `nik lsp` bypass `fpc` and invoke `paths.ppc` (or `paths.crossCompilers.<targetCpu>`) directly with `-n @<cfg>`. Global `/etc/fpc.cfg` or `~/.fpc.cfg` files are always ignored (`-n`).
