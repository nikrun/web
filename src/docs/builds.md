# Building

`nik build` resolves `nik.yaml`, provisions any missing SDK components (downloading and SHA-256-verifying them into `~/.nikrun/sdk/` automatically if not yet installed), fetches any missing dependencies, and compiles `program` or `library` projects directly via the Compiler's `ppc*` backend.

> [!NOTE]
> Source-only `package` projects do not define a binary target. Their units are compiled when building a consuming `program` or `library` project (and checked continuously by `nik lsp`).

## Basic Usage

```bash
nik build                        # Build with the default 'debug' profile
nik build -p release             # Build with the 'release' profile
nik build --target x86_64-win64  # Cross-compile for Windows x64
nik build --target x86_64-linux  # Cross-compile for Linux x86_64
nik build --clean                # Delete the active profile's build cache and force rebuild (-B)
nik build --build-version v1.2.3 # Use another version than nik.yaml's for this build (CI tags)
nik build --verbose              # Print the exact ppc* command line and all notes/hints
nik build -m path/to/nik.yaml    # Build a project in another directory
nik build tools/gen.pas          # Build a single Pascal file (binary in ./bin)
nik build https://github.com/owner/repo/blob/main/app.pas   # Build straight from a web URL
```

`nik build` takes an optional **source**: a project directory or `nik.yaml`, a single Pascal file, or an `https://` URL of a Git repository (or of a file or directory inside it). To build and start a program in one step, use [`nik run`](/docs/running), which accepts the same sources. To target another CPU or operating system, pass `--target <cpu>-<os>` (or set `toolchain.target` in `nik.yaml`); see [Cross-Compiling](/docs/cross-compiling).

## Output Binaries

`nik` automatically appends the native target extension (and `lib` prefix on Unix shared libraries) when `output` in `nik.yaml` omits a file extension. When cross-compiling without an explicit `output`, binaries are isolated under `.nik/bin/<targetTriplet>/`:

| Project Type | output in nik.yaml | Windows (win64) | Linux (linux) | macOS (darwin) |
| :--- | :--- | :--- | :--- | :--- |
| **`program`** | `.nik/bin/my-app` *(default)* | `.nik\bin\my-app.exe` | `.nik/bin/my-app` | `.nik/bin/my-app` |
| **`library`** | `.nik/bin/my-plugin` *(default)* | `.nik\bin\my-plugin.dll` | `.nik/bin/libmy-plugin.so` | `.nik/bin/libmy-plugin.dylib` |

## Version, Icon & File Properties

`nik build` can put the data of `nik.yaml` into your program:

- **Version and project data in code:** `uses nikmanifest;` gives your program the generated constants `ProjectName`, `ProjectVersion`, `ProjectVersionMajor`/`Minor`/`Patch`/`Build`, `BuildProfile`, `BuildTarget` and more (see [`nikmanifest`](/docs/reference/manifest#generated-unit-nikmanifest)).
- **Windows icon, file properties and manifest:** the optional [`windows:`](/docs/reference/manifest#windows) section is compiled into the `.exe` or `.dll` on Windows targets and linked by the same `uses nikmanifest;` line. If the section is set but nothing uses the unit, `nik build` warns, because the resource would not be linked.
- **Version for a single build:** `--build-version <VERSION>` replaces `version` for that build. A tag such as `v0.2.0-build.16-channel.stable` becomes the string `ProjectVersion` and the numeric file version `0.2.0.16`.

## Cache (`.nik/cache/`)

Free Pascal never scatters `.ppu`, `.o`, or `.or` files into your `src/` or `packages/` folders when invoked through `nik`.

All intermediate compilation artifacts are written to a project-local **Build Cache** directory scoped by Compiler identifier, profile name, and role (`cli-build`, `cli-test`, `lsp-build`, `lsp-test`):

```text
<project>/
└── .nik/
    ├── bin/
    │   └── my-app(.exe)
    └── cache/
        └── nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-win64/
            ├── debug/
            │   ├── cli-build/
            │   │   ├── units/         # compiled .ppu, .o, and fingerprint
            │   │   └── gen/           # generated unit nikmanifest (+ Windows resource)
            │   ├── cli-test/
            │   │   ├── units/         # test units and compiled test runner binary
            │   │   ├── gen/           # generated test nikmanifest (+ Windows resource)
            │   │   └── runner/        # generated fpcunit runner sources
            │   ├── lsp-build/         # nik lsp main check units, overlay/, codetools/, project/
            │   └── lsp-test/          # nik lsp test check units, overlay/, codetools/, runner/
            └── release/
                └── cli-build/
                    └── ...
```

The `gen/` directories inside each slot hold what `nik` generates for a build (the unit [`nikmanifest`](/docs/reference/manifest#generated-unit-nikmanifest), `fpc-cross-<targetTriplet>.cfg` for cross-builds, and, with a `windows:` section, the compiled resource). They are never part of your source tree, and they are rewritten only when their content changes or when `--clean` is passed.

Because the build cache is isolated per directory, Compiler, profile (cross-builds append `-<targetTriplet>`), and role:

- Switching between `debug`, `release`, `3.3.1`, and `--target` cross-builds never invalidates or corrupts previously compiled units.
- Background `nik lsp` checks never collide with or poison terminal `nik build` and `nik test` runs.
- Separate Git worktrees never collide.
- Downloaded packages in `~/.nikrun/cache/pkg/` remain strictly read-only—their `.ppu` files are compiled into the consuming project's `.nik/cache/` directory.

### Automatic Cache Refresh on `nik.yaml` Changes

On its own, the Free Pascal compiler only compares `.pas` source timestamps against existing `.ppu` files—so editing `defines`, dialect switches, optimization levels, or search paths in `nik.yaml` without touching source files could otherwise leave stale `.ppu` units in place.

`nik` fingerprints the inputs that compiled units actually depend on—the Compiler binary, its `fpc.cfg`, the target platform, and all unit-affecting compiler flags—and automatically empties that slot's `units/` cache when any of them change:

- **Compile-affecting changes** (`defines`, dialect/mode switches, optimization, checks, debug format, search paths) refresh cached units automatically without requiring `--clean`.
- **Metadata and link-only changes** (`version`, `description`, `--build-version`, `output`, `libraryPaths`, `linkLibraries`, `linkerArgs`, `stripSymbols`) keep all cached `.ppu` units intact—only `nikmanifest` is regenerated (if used) and the binary is relinked.

You never need `--clean` after editing `nik.yaml`, switching profiles, or running in CI on a fresh checkout (`nik build --locked` already starts with an empty cache). Reserve `nik build --clean` (which deletes the slot cache **and** passes `-B` to `ppc*`) for forcing a full rebuild when stray `.ppu` / `.o` files exist directly in source folders outside `.nik/cache/` or when troubleshooting compiler `.ppu` checksum issues.

### Automatic Pruning & `nik clean`

To prevent old Compiler snapshots and unused build profiles from accumulating in `.nik/cache/`, `nik` runs a best-effort stale prune at most once every 24 hours after successful project builds (`nik build`) and test builds (`nik test`):

- Removes caches belonging to Compilers that are no longer installed in `~/.nikrun/sdk/compilers/`.
- Removes slots unused for more than **14 days** (configurable via [`NIKRUN_CACHE_MAX_AGE_DAYS`](/docs/reference/environment#cli); set to `0` to disable age-based pruning while still removing orphaned Compiler caches).
- Skips any slot currently locked by another build, test run, or active `nik lsp` session.

You can also clean `.nik/cache/` manually at any time with [`nik clean`](/docs/reference/cli#clean):

```bash
nik clean                  # Remove all unlocked cache slots (like cargo clean)
nik clean --stale          # Remove only orphaned Compiler caches and expired slots
nik clean --dry-run        # Preview removable slots and freed space without deleting
```

## Locked & Offline Mode

| Flag | Behavior |
| :--- | :--- |
| *(default)* | Automatically installs missing SDK components into `~/.nikrun/sdk/`, downloads missing packages into `~/.nikrun/cache/pkg/`, and writes or updates `nik.lock` if needed. |
| `--locked` | Requires `nik.lock` to exist and match `nik.yaml` without modification. Fails immediately if `nik.lock` is missing or out of sync (recommended for CI). |
| `--offline` | Uses only locally installed SDK components in `~/.nikrun/sdk/` and cached packages in `~/.nikrun/cache/pkg/` without network access, and never rewrites `nik.lock`. |
