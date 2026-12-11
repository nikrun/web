# SDK

Nikrun distributes prebuilt, portable Free Pascal toolchains (`nikrun/sdk`) that install side by side inside `~/.nikrun/sdks/`. There is no global "active" SDK on your machine—each project specifies its required compiler version in `nik.yaml` under `toolchain.fpc`.

<NikDocMedia id="sdks" />

## What's in an SDK?

A Nikrun Host SDK is a self-contained, relocatable Free Pascal toolchain for one compiler version and one host platform (`<cpu>-<os>`), optionally paired with companion cross-compilers (`ppcrossx64` / `ppcrossa64`). It bundles everything `nik` needs to build, test, and navigate your code, so nothing has to be installed system-wide:

| Component | Location | Purpose |
|---|---|---|
| **Compiler** | `bin/<cpu>-<os>/` | Native CPU backend (`ppcx64` or `ppca64`), companion cross-compilers (`ppcross*`), `fpc`, and `fpcmkcfg`. |
| **Binutils** | `bin/<cpu>-<os>/` | Host assembler and linker the compiler calls. |
| **Configuration** | `bin/<cpu>-<os>/` | Generated, isolated compiler configuration `fpc.cfg` for this SDK. |
| **Precompiled units** | `units/<cpu>-<os>/` | `.ppu` and `.o` files for the RTL and standard packages (`rtl`, `fcl-*`, `rtl-generics`, ...). |
| **Sources** | `source/` | RTL and standard package sources, used by `nik lsp` for code navigation. |
| **SDK Manifest** | `sdk-manifest.json` | Version, upstream Git commit, host triplet, cross-compilers, and relative paths; used by `nik` to verify integrity. |
| **Licenses** | `licenses/` | Upstream Free Pascal and binutils license notices. |

The full directory layout is described under [Directory Layout & `sdk-manifest.json`](#directory-layout-sdk-manifest-json).

## Commands

```bash
nik sdk list                 # List locally installed SDKs & cross packs
nik sdk list --remote        # List all prebuilt SDKs, targets, tools & sysroots
nik sdk install 3.2.4        # Download, verify SHA-256, and configure FPC 3.2.4
nik sdk install 3.3.1        # Install nightly trunk alongside 3.2.4
nik sdk install 3.3.1 --target x86_64-linux  # Install Host SDK + Linux cross packs
nik sdk install --tools linux                # Install GNU cross-binutils for Linux
nik sdk install --sysroot aarch64-linux      # Install Linux ARM64 sysroot
nik sdk update               # Update all installed SDKs to the newest remote commits
nik sdk update 3.3.1         # Update a single SDK version
nik sdk info 3.2.4           # Inspect verified compiler, unit, and source paths
nik sdk uninstall 3.2.2      # Remove an installed SDK
nik sdk uninstall 3.3.1 --target x86_64-linux # Remove Target Units Pack
```

You can also install a downloaded `.zip` archive or extracted folder offline—`nik sdk install` auto-detects Host SDKs, Target Units Packs, Cross-Tools Packs, and Target Sysroots from their manifest:

```bash
nik sdk install ./nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-win64.zip
```

`nik sdk list` and `nik sdk info <version>` also report the disk space used by each installed SDK (plus installed cross packs) as well as total storage across `~/.nikrun/` (exposed as `sizeBytes` and `totalSizeBytes` with `--json`). Both `nik sdk install` and `nik sdk update` support `--json` for a single structured summary and `--json-stream` for live NDJSON progress events (`step`, `progress`, `log`, `done`, `error`; see [CLI Reference](/docs/reference/cli#ndjson-progress-stream-json-stream)).

## Cross-Compilation Packs

Cross-compiling keeps your native Host SDK lean by downloading target-only components on demand (see [Cross-Compiling](/docs/cross-compiling) for the full matrix and workflow):

- **Target Units Packs (`~/.nikrun/targets/<id>/`)** — Precompiled RTL and package `.ppu` units for the target platform (`target-manifest.json`), commit-matched to your Host SDK.
- **Cross-Tools Packs (`~/.nikrun/tools/<id>/`)** — Host-specific GNU cross-binutils (`tools-manifest.json`) for cross-linking Linux targets from Windows, Linux, or macOS.
- **Target Sysroot Packs (`~/.nikrun/sysroots/<id>/`)** — Minimal Linux C runtime sysroots (`sysroot-manifest.json`, `glibc-2.31` baseline).

## Versions, Targets & Commit-Aware Updates

[`nikrun/sdk`](https://github.com/nikrun/sdk) builds portable SDK archives automatically from upstream Free Pascal release, maintenance, and development branches whenever new commits land.

For rolling branches such as `3.2.5` (`fixes_3_2`) and nightly `3.3.1` (`main`), the Free Pascal version number stays constant while upstream Git commits advance. Nikrun tracks the exact upstream `git.commit` inside every `sdk-manifest.json`:

- `nik sdk list --remote` (and the VS Code status-bar SDK picker) compares your locally installed `git.commit` against the remote `index.json` and highlights available commit updates.
- `nik sdk update` (or `nik sdk update 3.3.1`) downloads and SHA-256-verifies newer remote builds for your installed versions and removes the superseded commit folder automatically.

For the current list of published Free Pascal versions, upstream Git commits, and OS/CPU targets:

- View the automated release matrix on [**`nikrun/sdk` Releases (`latest`)**](https://github.com/nikrun/sdk/releases/latest).
- Or query the live SDK Index directly from your terminal with `nik sdk list --remote`.

> [!NOTE]
> On Windows ARM64 (`aarch64-win64`), trunk builds run natively as ARM64 (`ppca64.exe`). For earlier `3.2.x` versions where upstream Free Pascal has no native `aarch64-win64` target, `nik` automatically resolves and runs the compatible `x86_64-win64` SDK.

## Directory Layout & `sdk-manifest.json`

Every extracted SDK under `~/.nikrun/sdks/<id>/` shares an identical layout across Windows, Linux, and macOS:

```text
~/.nikrun/sdks/nikrun-fpc-sdk-<version>-<commitShortSha>-<hostCpu>-<hostOs>/
├── sdk-manifest.json      # SDK Manifest (version, Git commit, host triplet, crossCompilers, paths)
├── bin/<cpu>-<os>/        # ppc*, optional ppcross*, fpc, fpcmkcfg, binutils, and fpc.cfg
├── units/<cpu>-<os>/      # Precompiled .ppu & .o units (rtl, fcl-*, rtl-generics, ...)
├── source/
│   ├── rtl/               # Clean RTL sources (.pas, .pp, .inc) for nik lsp navigation
│   └── packages/          # Clean standard package sources for nik lsp navigation
└── licenses/              # Upstream Free Pascal & binutils license notices
```

Unlike the developer-authored **Project Manifest** (`nik.yaml`), the **SDK Manifest** (`sdk-manifest.json`) is generated during SDK packaging and read by `nik` to verify toolchain integrity and locate compilers without searching the system `PATH`.

## Isolated `fpc.cfg` & Direct `ppc*` Invocation

1. **Per-SDK `fpc.cfg`:** During `nik sdk install`, `nik` generates a self-contained `fpc.cfg` inside `bin/<cpu>-<os>/` (automatically resolving Xcode SDK sysroots via `xcrun` on macOS and multiarch library paths on Linux). When cross-compiling, `nik build --target` writes an isolated `fpc-cross-<targetTriplet>.cfg` inside the project's `.nik/cache/.../gen/` directory pointing to your Host SDK, Target Units Pack, and any required Cross-Tools or Target Sysroot.
2. **Direct compiler execution:** In Free Pascal, `fpc` is only a thin wrapper executable that looks up a CPU backend (`ppcx64`, `ppca64`, or `ppcross*`) on `PATH`. `nik build` and `nik lsp` bypass `fpc` and invoke `paths.ppc` (or `paths.crossCompilers.<targetCpu>`) directly with `-n @<cfg>`. Global `/etc/fpc.cfg` or `~/.fpc.cfg` files are always ignored (`-n`).
