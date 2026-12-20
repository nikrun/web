# SDK

The Nikrun SDK is everything `nik` installs to build Free Pascal code: prebuilt, portable Compilers plus the extra parts needed for cross-compiling. This page shows how to install, update, and switch compiler versions with `nik sdk`.

There is no global "active" compiler on your machine. Each project names the compiler version it needs in `nik.yaml` under `toolchain.fpc`, and several versions can be installed side by side.

<NikDocMedia id="sdks" />

## Install a Compiler

Install a release version, or the nightly trunk version next to it:

```bash
nik sdk install 3.2.4
nik sdk install 3.3.1
```

`nik` downloads the Compiler, verifies its SHA-256 checksum, configures it, and installs the matching Documentation. If you skip this step, `nik build` installs the compiler version pinned in `nik.yaml` on first use.

## Install for Another Target

To cross-compile, add a target when installing:

```bash
nik sdk install 3.3.1 --target x86_64-linux
```

This installs Target Units, plus Cross-Tools and a Sysroot for Linux targets. `nik build --target` also installs them on demand. See [Cross-Compiling](/docs/cross-compiling) for the supported targets and the workflow.

## Switch Compiler Versions

To switch a project to another installed version, change `toolchain.fpc` in `nik.yaml`:

```yaml
program:
  toolchain:
    fpc: 3.3.1
```

The next `nik build` uses that Compiler. Nothing else on your machine changes, and other projects keep their own version.

## List and Inspect

```bash
nik sdk list            # Installed Compilers, with their targets and disk usage
nik sdk list --remote   # Available Compilers, update hints, and installable targets
nik sdk info 3.2.4      # Verified paths and health of one installed Compiler
```

## Update

```bash
nik sdk update          # Update all installed Compilers
nik sdk update 3.3.1    # Update one version
```

For rolling versions such as `3.2.5` and the nightly `3.3.1`, the Free Pascal version number stays the same while upstream commits advance. `nik sdk update` compares the commit of each installed Compiler with the remote SDK Index, downloads and verifies newer builds, and removes the superseded ones. `nik sdk list --remote`, the VS Code Language Status menu, and the SDK sidebar view show available updates the same way.

For the published versions, commits, and targets, see the [releases of nikrun/sdk](https://github.com/nikrun/sdk/releases/latest) or run `nik sdk list --remote`.

> [!NOTE]
> On Windows ARM64, trunk builds run natively. For earlier 3.2.x versions, which have no native `aarch64-win64` target upstream, `nik` automatically runs the compatible `x86_64-win64` Compiler.

## Uninstall

```bash
nik sdk uninstall 3.2.2                         # Remove a Compiler with its Documentation and Target Units
nik sdk uninstall 3.3.1 --target x86_64-linux   # Remove only the Target Units for one target
```

Cross-Tools and Sysroots that no remaining Compiler needs are removed with them.

## Next Steps

- [Cross-Compiling](/docs/cross-compiling): build for another target.
- [Building](/docs/builds): profiles, output, and build caches.
- [CI/CD](/docs/ci): install Compilers on GitHub or GitLab runners.

## Reference

### SDK Components

The SDK consists of five kinds of SDK components, all stored under `~/.nikrun/sdk/`. `nik sdk install` and `nik build` download the companions of a Compiler automatically.

| SDK component | Installed at | Contents |
|---|---|---|
| Compiler | `compilers/<id>/` | Free Pascal compiler for your host, with precompiled RTL and package units, their sources, and `fpc.cfg`. |
| Target Units | `targetunits/<id>/` | Precompiled RTL and package units for another target, commit-matched to the Compiler. |
| Cross-Tools | `crosstools/<id>/` | Host-specific GNU cross-binutils (assembler, linker) for cross-linking Linux targets. |
| Sysroot | `sysroots/<id>/` | Minimal Linux C runtime sysroot (glibc 2.31, Debian 11 baseline). |
| Documentation | `docs/<id>/` | Platform-independent Free Pascal documentation for offline reference and code intelligence. |

Every SDK component carries a Component Manifest, `component.json`. Its `kind` field (`compiler`, `targetunits`, `crosstools`, `sysroot`, `docs`) identifies the component. The Component Manifest is generated when the SDK is packaged, and `nik` reads it to verify integrity and to find compilers without searching `PATH`. See [Component Manifest](/docs/reference/manifest#_3-component-manifest-component-json).

### Parts of a Compiler

A Compiler is a self-contained, relocatable Free Pascal compiler for one version and one host (`<cpu>-<os>`), optionally with companion cross-compilers (`ppcrossx64`, `ppcrossa64`). Nothing has to be installed system-wide.

| Part | Location | Purpose |
|---|---|---|
| Compiler binaries | `bin/<cpu>-<os>/` | Native CPU backend (`ppcx64` or `ppca64`), companion cross-compilers, `fpc`, and `fpcmkcfg`. |
| Binutils | `bin/<cpu>-<os>/` | Host assembler and linker that the compiler calls. |
| Configuration | `bin/<cpu>-<os>/` | Generated, isolated `fpc.cfg` for this Compiler. |
| Precompiled units | `units/<cpu>-<os>/` | `.ppu` and `.o` files for the RTL and standard packages. |
| Sources | `source/` | RTL and standard package sources, used by `nik lsp` for code navigation. Installed read-only, so that an edit saved there does not change every project on this Compiler. |
| Component Manifest | `component.json` | Version, upstream Git commit, host, cross-compilers, and relative paths. |
| Licenses | `licenses/` | Upstream Free Pascal and binutils license notices. |

### Directory Layout and Component Manifest

Every extracted Compiler has the same layout on Windows, Linux, and macOS:

```text
~/.nikrun/sdk/compilers/nikrun-fpc-sdk-<version>-<commitShortSha>-<hostCpu>-<hostOs>/
├── component.json         # kind: compiler, version, Git commit, host, crossCompilers, paths
├── bin/<cpu>-<os>/        # ppc*, optional ppcross*, fpc, fpcmkcfg, binutils, and fpc.cfg
├── units/<cpu>-<os>/      # Precompiled .ppu and .o units (rtl, fcl-*, rtl-generics, ...)
├── source/
│   ├── rtl/               # RTL sources (.pas, .pp, .inc) for nik lsp navigation
│   └── packages/          # Standard package sources for nik lsp navigation
└── licenses/              # Upstream Free Pascal and binutils license notices
```

### Isolated Configuration and Direct Compiler Calls

1. **Per-Compiler `fpc.cfg`:** `nik sdk install` generates a self-contained `fpc.cfg` in `bin/<cpu>-<os>/`. Before each build, `nik` brings its paths in line with where the Compiler really lies, following junctions and symbolic links, so a moved `~/.nikrun` or a linked `sdk` folder keeps working. It resolves Xcode SDK sysroots through `xcrun` on macOS and multiarch library paths on Linux. When cross-compiling, `nik build --target` writes an isolated `fpc-cross-<targetTriplet>.cfg` into the project's `.nik/cache/.../gen/` directory. It points to your Compiler, Target Units, and any required Cross-Tools or Sysroot.
2. **Direct compiler calls:** In Free Pascal, `fpc` is a thin wrapper that looks up a CPU backend (`ppcx64`, `ppca64`, or `ppcross*`) on `PATH`. `nik build` and `nik lsp` skip it and call `paths.ppc` (or `paths.crossCompilers.<targetCpu>`) directly with `-n @<cfg>`. A global `/etc/fpc.cfg` or `~/.fpc.cfg` is always ignored.

### Offline Installation

`nik sdk install` also accepts a downloaded `.zip` archive or an extracted folder. It detects the kind of SDK component from the `kind` in its `component.json`:

```bash
nik sdk install ./nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-win64.zip
```

To build without network access, pass `--offline` to `nik build`. See [CLI Reference](/docs/reference/cli#sdk).

### Disk Usage and Machine-Readable Output

`nik sdk list` and `nik sdk info` report the disk space of each installed Compiler and the total storage of `~/.nikrun/` (`sizeBytes` and `totalSizeBytes` with `--json`). `nik sdk install` and `nik sdk update` support `--json` for a structured summary and `--json-stream` for live NDJSON progress events. Details are in the [CLI Reference](/docs/reference/cli#sdk) and its [NDJSON progress stream](/docs/reference/cli#ndjson-progress-stream-json-stream).
