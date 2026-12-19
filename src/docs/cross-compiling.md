# Cross-Compiling

After this page you can build executables and shared libraries for a target other than your host, for example a Linux binary from Windows. `nik` downloads and verifies everything it needs on demand and keeps it inside `~/.nikrun`.

## Choosing a Target

Pass `--target <cpu>-<os>` to `nik build`:

```bash
nik build --target x86_64-win64                   # Build Windows x64 from any 64-bit host
nik build --target x86_64-linux -p release        # Cross-compile to Linux x86_64
nik build --target aarch64-linux -p release       # Cross-compile to Linux ARM64
nik build --target aarch64-darwin                 # Cross-compile ARM64 macOS from Intel macOS
nik build --target x86_64-linux --sysroot /opt/sysroot
```

To make a target the default, set `toolchain.target` in `nik.yaml`. It can also be set inside a profile or target overlay. The `--target` flag overrides it for one invocation.

```yaml
program:
  name: my-app
  entry: src/main.pas
  toolchain:
    fpc: 3.3.1
    target: native   # Override anytime with: nik build --target <cpu>-<os>
```

Accepted values are `native` and the six 64-bit targets `x86_64-win64`, `aarch64-win64`, `x86_64-linux`, `aarch64-linux`, `x86_64-darwin`, and `aarch64-darwin`. The spellings `*-windows` and `*-macos` are normalized to `*-win64` and `*-darwin`.

## Supported Combinations

Find your host in the left column and the target in the top row:

| Host / Target | x86_64-win64 | aarch64-win64 | x86_64-linux | aarch64-linux | x86_64-darwin | aarch64-darwin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| x86_64-win64 | Native | Yes¹ | Yes² | Yes² | No | No |
| aarch64-win64 | Yes | Native | Yes² | Yes² | No | No |
| x86_64-linux | Yes | No | Native | Yes² | No | No |
| aarch64-linux | Yes | No | Yes² | Native | No | No |
| x86_64-darwin | Yes | No | Yes² | Yes² | Native | Yes³ |
| aarch64-darwin | Yes | No | Yes² | Yes² | Yes³ | Native |

- **Native:** Builds directly with your matching Compiler. No extra SDK components are needed.
- **Yes:** Works out of the box with the internal Free Pascal assembler and linker, no external tools required. On `aarch64-win64` building for `x86_64-win64`, Free Pascal `3.2.x` automatically falls back to the emulated `x86_64-win64` Compiler.
- **¹** Requires Free Pascal `3.3.1` and LLVM `clang.exe` (inside the Compiler or on `PATH`) as the ARM64 Windows assembler.
- **²** The Cross-Tools and Sysroot for Linux are installed automatically. To use your own, see [Custom Linux Sysroot](#custom-linux-sysroot).
- **³** Uses the Xcode Command Line Tools installed on your Mac.
- **No:** Not supported yet. `nik` stops before downloading anything.

> [!NOTE]
> `nik test` always runs tests on the host and does not cross-compile them.

## What Gets Installed

A cross-build needs more than the host Compiler. `nik` installs the missing SDK components automatically during `nik build --target ...`, unless you pass `--offline`:

- **Target Units:** the standard units precompiled for the target.
- **Cross-Tools:** the assembler and linker for Linux targets, specific to your host.
- **Sysroot:** a minimal Linux C runtime for linking.

You can also install them ahead of time, for example before going offline. Use [`nik sdk`](/docs/reference/cli#sdk):

```bash
# Install Compiler + Target Units (+ Cross-Tools and Sysroot for Linux targets) in one step
nik sdk install 3.3.1 --target x86_64-linux
nik sdk install 3.3.1 --target x86_64-win64

# Show installed and remote SDK components for a target
nik sdk list --target x86_64-linux
nik sdk list --remote --target aarch64-linux

# Remove the cross-compilation components again
nik sdk uninstall 3.3.1 --target x86_64-linux
```

How the components fit together and where they live is described in [SDK](/docs/sdks).

## Where the Output Goes

Without an explicit `output` in `nik.yaml`, a cross-build writes to `.nik/bin/<target>/`, so native binaries in `.nik/bin/` stay untouched. The file gets the extension of the target operating system: `.exe` and `.dll` for Windows, `lib*.so` for Linux, and `lib*.dylib` for macOS.

Each target has its own build cache, so switching between native builds and several targets never forces a full rebuild. See [Building](/docs/builds) for how the build cache works.

Target-specific settings follow the target, not the host. This applies to the [`targets:`](/docs/projects#targets) selectors in `nik.yaml` (such as `windows`, `linux`, or `aarch64`), the `BuildTarget` constant of the generated [`nikmanifest`](/docs/reference/manifest#generated-unit-nikmanifest) unit, and the [`windows:`](/docs/reference/manifest#windows) version resources.

## Custom Linux Sysroot

By default, Linux binaries link against a portable Sysroot, so they run on Debian 11 and Ubuntu 20.04 or newer. If your target needs newer system libraries or additional shared C libraries, pass an unpacked root filesystem of the target with `--sysroot <dir>` or set [`NIKRUN_SYSROOT`](/docs/reference/environment#cli):

```bash
nik build --target aarch64-linux --sysroot /path/to/custom-arm64-sysroot
```

## Running Cross-Compiled Programs

[`nik run`](/docs/running) accepts `--target` too and starts the binary if the host can execute it directly:

- the native target of your host
- `x86_64-win64` binaries on Windows ARM64
- `x86_64-darwin` binaries on Apple Silicon Macs

For all other targets, for example `x86_64-linux` on Windows, `nik run --target` stops before installing or compiling anything and points you to `nik build --target <cpu>-<os>`.

## Next Steps

- [SDK](./sdks): manage Compilers and cross-compilation components.
- [CI/CD](./ci): build release binaries for several targets from one runner.
- [Building](./builds): profiles, output, and the build cache.
