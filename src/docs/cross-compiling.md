# Cross-Compiling

`nik build` can compile executables and shared libraries for targets other than your host machine with `--target <cpu>-<os>` or `toolchain.target` in `nik.yaml`. Like native builds, all required target units, cross-binutils, and sysroots are downloaded on demand, SHA-256-verified, and kept strictly inside `~/.nikrun`.

## Basic Usage

```bash
nik build --target x86_64-win64                   # Build Windows x64 from any 64-bit host
nik build --target x86_64-linux -p release        # Cross-compile to Linux x86_64
nik build --target aarch64-linux -p release       # Cross-compile to Linux ARM64
nik build --target aarch64-darwin                 # Cross-compile ARM64 macOS from Intel macOS
nik build --target x86_64-linux --sysroot /opt/sysroot
```

You can also set a default target in `nik.yaml` (globally under `toolchain.target`, or inside a profile or target overlay):

```yaml
program:
  name: my-app
  entry: src/main.pas
  toolchain:
    fpc: 3.3.1
    target: native   # Override anytime with: nik build --target <cpu>-<os>
```

Accepted target values are `native` and the six 64-bit platform triplets: `x86_64-win64`, `aarch64-win64`, `x86_64-linux`, `aarch64-linux`, `x86_64-darwin`, and `aarch64-darwin` (`*-windows` and `*-macos` are normalized automatically to `*-win64` and `*-darwin`). `--target` on the command line overrides `toolchain.target` for that invocation.

## Supported Host → Target Matrix

| Host / Target | x86_64-win64 | aarch64-win64 | x86_64-linux | aarch64-linux | x86_64-darwin | aarch64-darwin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| x86_64-win64 | Native | Yes¹ | Yes² | Yes² | — | — |
| aarch64-win64 | Yes | Native | Yes² | Yes² | — | — |
| x86_64-linux | Yes | — | Native | Yes² | — | — |
| aarch64-linux | Yes | — | Yes² | Native | — | — |
| x86_64-darwin | Yes | — | Yes² | Yes² | Native | Yes³ |
| aarch64-darwin | Yes | — | Yes² | Yes² | Yes³ | Native |

- **`Native`:** Compiles directly using your matching Compiler; no cross-compilation components required.
- **`Yes`:** Works out of the box using Free Pascal's internal PE/COFF assembler and linker (`-Xi`), with no external tools required *(on `aarch64-win64` targeting `x86_64-win64`, Free Pascal `3.2.x` automatically falls back to the emulated `x86_64-win64` Compiler)*.
- **¹** Requires Free Pascal `3.3.1` and LLVM `clang.exe` (inside the Compiler or on `PATH`) as the ARM64 Windows assembler.
- **²** Automatically installs the GNU Cross-Tools and the `glibc-2.31` Sysroot (`~/.nikrun/sdk/crosstools/` and `~/.nikrun/sdk/sysroots/`). Override with `--sysroot <dir>` or [`NIKRUN_SYSROOT`](/docs/reference/environment#cli).
- **³** Uses the local Xcode Command Line Tools (`xcrun --show-sdk-path`, `-WM11.0` / `-WM10.15`).
- **`—`** Not supported yet (fails fast before downloading; requires an Apple SDK sysroot and Mach-O linker on non-macOS hosts).

> [!NOTE]
> `nik test` always runs test binaries on the host machine and does not cross-compile tests.

## How SDK Components Work Together (`~/.nikrun/sdk/`)

To avoid duplicating compilers and RTL sources for every cross combination, Nikrun splits the SDK into SDK components that separate host tools from target-specific libraries:

1. **Compiler (`~/.nikrun/sdk/compilers/<id>/`)** — Native `ppc*` compiler for your host machine, bundled `source/` units for `nik lsp`, and companion cross-compilers (`ppcrossx64` / `ppcrossa64`) declared in its [`component.json`](/docs/reference/manifest#_3-component-manifest-component-json) under `host` and `paths.crossCompilers`.
2. **Target Units (`~/.nikrun/sdk/targetunits/<id>/`)** — Host-independent precompiled RTL and standard package `.ppu` / `.o` units (`kind: targetunits`), commit-matched to your Compiler's upstream Free Pascal commit.
3. **Cross-Tools (`~/.nikrun/sdk/crosstools/<id>/`)** — Host-specific GNU cross-binutils (`kind: crosstools`, e.g. `x86_64-linux-gnu-as/ld`, `aarch64-linux-gnu-as/ld`) for cross-linking Linux targets from Windows, Linux, or macOS.
4. **Sysroot (`~/.nikrun/sdk/sysroots/<id>/`)** — Host-independent minimal Linux C runtime and dynamic linker sysroot (`kind: sysroot`, `glibc-2.31` / Debian 11 baseline).

During `nik build --target ...`, any missing Compiler, Target Units, Cross-Tools, or Sysroot is downloaded and verified automatically unless `--offline` is passed.

### Managing Cross-Compilation Components Explicitly

You can also pre-install, inspect, or remove cross-compilation components with [`nik sdk`](/docs/reference/cli#sdk):

```bash
# Install Compiler + Target Units (+ Cross-Tools & Sysroot for Linux targets) in one step
nik sdk install 3.3.1 --target x86_64-linux
nik sdk install 3.3.1 --target x86_64-win64

# Install Linux Cross-Tools or a Sysroot independently
nik sdk install --tools linux
nik sdk install --sysroot aarch64-linux

# Query installed and remote SDK components
nik sdk list --target x86_64-linux
nik sdk list --remote --target aarch64-linux

# Remove cross-compilation components without touching your native Compiler
nik sdk uninstall 3.3.1 --target x86_64-linux
nik sdk uninstall --tools linux
nik sdk uninstall --sysroot aarch64-linux
```

Local archives and extracted directories passed to `nik sdk install <path>` are auto-detected by the `kind` in their `component.json` (`compiler`, `targetunits`, `crosstools`, or `sysroot`).

## Outputs, Cache Isolation & Overlays

- **Output binaries:** When `output` in `nik.yaml` is not explicitly set (or when building a single file / URL with `nik build`), cross-builds write binaries to `.nik/bin/<targetTriplet>/<name>` with the target OS extension and shared library prefix (`.exe` / `.dll` for `win64`, `lib*.so` for `linux`, `lib*.dylib` for `darwin`), leaving native artifacts in `.nik/bin/` untouched.
- **Build cache:** Compiled cross units live in `.nik/cache/<sdkId>/<profile>-<targetTriplet>/cli-build/` alongside a generated isolated configuration file (`gen/fpc-cross-<targetTriplet>.cfg`). Switching between native builds and multiple `--target` architectures never invalidates existing `.ppu` files.
- **Manifest overlays & resources:** Conditional [`targets:`](/docs/projects#platform-targets-targets) selectors (`windows`, `unix`, `linux`, `darwin`, `x86_64`, `aarch64`, `<cpu>-<os>`), the generated [`nikmanifest`](/docs/reference/manifest#generated-unit-nikmanifest) constant `BuildTarget`, and [`windows:`](/docs/reference/manifest#windows) version resources (`fpcres`) are all resolved for the **target** CPU and OS rather than the host.

## Custom Linux Sysroots (`--sysroot` / `NIKRUN_SYSROOT`)

By default, Linux cross-builds link against the portable `glibc-2.31` Sysroot managed in `~/.nikrun/sdk/sysroots/` so resulting binaries stay compatible with Debian 11+ / Ubuntu 20.04+ systems.

If your Linux target needs newer symbols or additional shared C libraries, pass an unpacked target root filesystem via `--sysroot <dir>` or [`NIKRUN_SYSROOT`](/docs/reference/environment#cli):

```bash
nik build --target aarch64-linux --sysroot /path/to/custom-arm64-sysroot
```

## Running Cross-Compiled Programs (`nik run --target`)

[`nik run`](/docs/running) accepts `--target` as well, and runs the resulting binary whenever the host can execute it directly:

- Matching native target (`<host-cpu>-<host-os>`)
- `x86_64-win64` binaries on Windows ARM64 (`aarch64-win64`, under Prism emulation)
- `x86_64-darwin` binaries on Apple Silicon macOS (`aarch64-darwin`, under Rosetta 2)

For non-runnable targets (for example `x86_64-linux` on Windows or macOS), `nik run --target` fails fast before installing SDK components or compiling and points you to `nik build --target <triplet>`.
