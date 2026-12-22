# Building

After this page you can compile a project, a single file, or a remote repository with `nik build`, find the output, and understand when `nik` reuses its build cache.

`nik build` reads `nik.yaml`, installs any missing SDK components (downloaded and checksum-verified automatically), fetches missing dependencies, and compiles programs and libraries.

> [!NOTE]
> A project of type package produces no binary. Its units are compiled when you build a program or library that depends on it, and `nik lsp` checks them continuously.

## Basic Usage

```bash
nik build                        # Build with the default 'debug' profile
nik build -p release             # Build with the 'release' profile
nik build --target x86_64-win64  # Cross-compile for Windows x64
nik build --target x86_64-linux  # Cross-compile for Linux x86_64
nik build --clean                # Delete the build cache and force a full rebuild
nik build --build-version v1.2.3 # Use another version than nik.yaml's for this build (CI tags)
nik build --verbose              # Print the exact compiler command line and all notes and hints
nik build -m path/to/nik.yaml    # Build a project in another directory
nik build tools/gen.pas          # Build a single Pascal file (binary in ./bin)
nik build https://github.com/owner/repo/blob/main/app.pas   # Build straight from a web URL
```

`nik build` takes an optional source: a project directory or `nik.yaml`, a single Pascal file, or an `https://` URL of a Git repository (or of a file or directory inside it). To build and start a program in one step, use [`nik run`](./running), which accepts the same sources. To build for another CPU or operating system, pass `--target <cpu>-<os>` (or set `toolchain.target` in `nik.yaml`). See [Cross-Compiling](./cross-compiling).

## Output Binaries

`nik` appends the native extension (and the `lib` prefix for shared libraries on Linux and macOS) when `output` in `nik.yaml` has no file extension. When you cross-compile without an explicit `output`, binaries go to a separate folder per target, for example `.nik/bin/x86_64-win64/`.

| Project Type | Default output | Windows | Linux | macOS |
| :--- | :--- | :--- | :--- | :--- |
| **program** | `.nik/bin/my-app` | `.nik\bin\my-app.exe` | `.nik/bin/my-app` | `.nik/bin/my-app` |
| **library** | `.nik/bin/my-plugin` | `.nik\bin\my-plugin.dll` | `.nik/bin/libmy-plugin.so` | `.nik/bin/libmy-plugin.dylib` |

To embed the version, an icon, or Windows file properties, see [Project](./projects#version-icon-and-file-properties). `--build-version` replaces the version for a single build. A SemVer version such as `0.2.0+build.16` (or `0.2.0-insider.16`) becomes the string `ProjectVersion` and the numeric file version `0.2.0.16`.

## Build Cache

`nik` never writes compiler intermediates into your source folders. They go to the project-local build cache in `.nik/cache/`, separated by compiler, profile, and purpose (build, test, or language server):

```text
<project>/
└── .nik/
    ├── bin/
    │   └── my-app(.exe)
    └── cache/
        └── <compiler>/
            ├── debug/
            │   ├── cli-build/
            │   ├── cli-test/
            │   ├── lsp-build/
            │   └── lsp-test/
            └── release/
                └── cli-build/
```

Because of this separation:

- Switching between profiles, compiler versions, and cross-builds never invalidates previously compiled units.
- Background `nik lsp` checks never interfere with `nik build` and `nik test` in the terminal.
- Separate Git worktrees never collide.
- Downloaded packages in `~/.nikrun/cache/pkg/` stay read-only. Their units are compiled into the build cache of the project that uses them.

### Automatic Refresh

You never need `--clean` after editing `nik.yaml`, switching profiles, or building in CI on a fresh checkout. `nik` detects changes that affect compiled units (the compiler, defines, dialect switches, optimization, checks, debug format, search paths) and empties the cached units automatically.

Changes that only affect metadata or linking (`version`, `description`, `--build-version`, `output`, `libraryPaths`, `linkLibraries`, `linkerArgs`, `stripSymbols`) keep the cached units. `nik` regenerates only what changed and relinks the binary.

Use `nik build --clean` to force a full rebuild, for example when stray compiled files lie in your source folders or when you troubleshoot checksum errors from the compiler.

### Pruning and Cleaning

After a successful `nik build` or `nik test`, `nik` removes outdated cache entries, at most once every 24 hours:

- Caches of compilers that are no longer installed.
- Cache entries unused for more than 14 days. Change the limit with [`NIKRUN_CACHE_MAX_AGE_DAYS`](./reference/environment#cli). Set it to `0` to disable age-based pruning.
- Entries that another build, test run, or `nik lsp` session is currently using are skipped.

To clean the cache manually, use [`nik clean`](./reference/cli#clean):

```bash
nik clean                  # Remove all unlocked cache entries (like cargo clean)
nik clean --stale          # Remove only orphaned compiler caches and expired entries
nik clean --dry-run        # Preview removable entries and freed space without deleting
```

## Locked and Offline Mode

| Flag | Behavior |
| :--- | :--- |
| *(default)* | Installs missing SDK components into `~/.nikrun/sdk/`, downloads missing packages into `~/.nikrun/cache/pkg/`, and writes or updates `nik.lock` if needed. |
| `--locked` | Requires `nik.lock` to exist and match `nik.yaml`. Fails immediately if it is missing or out of sync. Recommended for CI. |
| `--offline` | Uses only installed SDK components and cached packages, needs no network, and never rewrites `nik.lock`. |

```bash
nik build --locked               # CI: fail if nik.lock is out of date
nik build --offline              # No network access
```

## Next Steps

- [Running](./running): build and start a program in one step.
- [Testing](./testing): run your unit tests with `nik test`.
- [Cross-Compiling](./cross-compiling): build for another CPU or operating system.
