# Building

`nik build` resolves `nik.yaml`, provisions the required Free Pascal SDK (downloading and SHA-256-verifying it into `~/.nikrun/sdks/` automatically if not yet installed), fetches any missing dependencies, and compiles `program` or `library` projects directly via the SDK's `ppc*` compiler backend.

> [!NOTE]
> Source-only `package` projects do not define a binary target. Their units are compiled when building a consuming `program` or `library` project (and checked continuously by `nik lsp`).

## Basic Usage

```bash
nik build                        # Build with the default 'debug' profile
nik build -p release             # Build with the 'release' profile
nik build --clean                # Delete the active profile's build cache and force rebuild (-B)
nik build --build-version v1.2.3 # Use another version than nik.yaml's for this build (CI tags)
nik build --verbose              # Print the exact ppc* command line and all notes/hints
nik build -m path/to/nik.yaml    # Build a project in another directory
nik build tools/gen.pas          # Build a single Pascal file (binary in ./bin)
nik build https://github.com/owner/repo/blob/main/app.pas   # Build straight from a web URL
```

`nik build` takes an optional **source**: a project directory or `nik.yaml`, a single Pascal file, or an `https://` URL of a Git repository (or of a file or directory inside it). To build and start a program in one step, use [`nik run`](/docs/running), which accepts the same sources.

## Output Binaries

`nik` automatically appends the native platform extension (and `lib` prefix on Unix shared libraries) when `output` in `nik.yaml` omits a file extension:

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

All intermediate compilation artifacts are written to a project-local **Build Cache** directory scoped by the exact SDK identifier and profile name:

```text
<project>/
└── .nik/
    ├── bin/
    │   └── my-app(.exe)
    └── cache/
        ├── nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-win64-debug/
        ├── nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-win64-debug-gen/    # generated unit nikmanifest (+ Windows resource)
        └── nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-win64-release/
```

The `-gen` directories hold what `nik` generates for a build (the unit [`nikmanifest`](/docs/reference/manifest#generated-unit-nikmanifest) and, with a `windows:` section, the compiled resource). They are never part of your source tree, `--clean` leaves them alone, and they are rewritten only when their content changes.

Because the build cache is isolated per directory, SDK, and profile:

- Switching between `debug`, `release`, and `3.3.1` profiles never invalidates or corrupts previously compiled units.
- Separate Git worktrees never collide.
- Downloaded packages in `~/.nikrun/cache/pkg/` remain strictly read-only—their `.ppu` files are compiled into the consuming project's `.nik/cache/` directory.

### Automatic Cache Refresh on `nik.yaml` Changes

On its own, the Free Pascal compiler only compares `.pas` source timestamps against existing `.ppu` files—so editing `defines`, dialect switches, optimization levels, or search paths in `nik.yaml` without touching source files could otherwise leave stale `.ppu` units in place.

`nik` tracks `nik.yaml` alongside all effective compiler flags for each cache directory and automatically refreshes that profile's cached units whenever your build configuration changes. You never need to run `--clean` after editing `nik.yaml`; pass `--clean` only when you explicitly want to force a full rebuild from scratch (`-B`).

## Locked & Offline Mode

| Flag | Behavior |
| :--- | :--- |
| *(default)* | Automatically installs missing Free Pascal SDKs into `~/.nikrun/sdks/`, downloads missing packages into `~/.nikrun/cache/pkg/`, and writes or updates `nik.lock` if needed. |
| `--locked` | Requires `nik.lock` to exist and match `nik.yaml` without modification. Fails immediately if `nik.lock` is missing or out of sync (recommended for CI). |
| `--offline` | Uses only locally installed SDKs in `~/.nikrun/sdks/` and cached packages in `~/.nikrun/cache/pkg/` without network access, and never rewrites `nik.lock`. |
