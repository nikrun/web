# Manifest & Lockfile

Field-by-field schema reference for the **Project Manifest** (`nik.yaml`), **Lockfile** (`nik.lock`), and **Component Manifest** (`component.json`) of installed SDK components.

---

## 1. Project Manifest (`nik.yaml`)

> [!TIP]
> The official Draft-07 JSON Schema is published at `https://nikrun.dev/schemas/nik-v1.schema.json` and written automatically by `nik init` as `# yaml-language-server: $schema=https://nikrun.dev/schemas/nik-v1.schema.json` on line 1. You can also export it locally at any time with `nik export manifest-schema`, or browse keys and defaults in the terminal with `nik help manifest [<section>]`.

### Document Root

| Key | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `schemaVersion` | `integer` | Optional | Schema version. Must be `1` when present. |
| `program` | `object` | One of 3 | Defines an executable application (`program MyApp;`). |
| `library` | `object` | One of 3 | Defines a native shared library (`.dll` / `lib*.so` / `lib*.dylib`). |
| `package` | `object` | One of 3 | Defines a reusable source unit package (no binary output). |

### Metadata & Sections (`program` / `library` / `package`)

| Key | Type | Default | Allowed On | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | Directory name | All | Project or package identifier. |
| `version` | `string` | `"0.1.0"` | All | SemVer project version. |
| `description` | `string` | `""` | All | Short summary. |
| `license` | `string` | `""` | All | SPDX license identifier (e.g. `"MIT"`, `"GPL-3.0-or-later"`). |
| `repository` | `string` | `""` | All | Source repository URL. |
| `authors` | `string[]` | `[]` | All | Author names / contacts. |
| `entry` | `string` | *(required)* | `program`, `library` | Relative path to main Pascal source file (disallowed on `package`). |
| `output` | `string` | `".nik/bin/<name>"` | `program`, `library` | Output binary path (OS extension added automatically when omitted). |
| `toolchain` | `object` | Required on `program` / `library` | All | Compiler version and target selection (optional on `package`). |
| `build` | `object` | `{}` | All | Compiler dialect, paths, checks, warnings, and optimization flags. |
| `windows` | `object` | *(unset)* | `program`, `library` | Windows icon, file properties (`VERSIONINFO`) and application manifest, see [`windows`](#windows). Ignored on other operating systems. |
| `dependencies` | `object` | `{}` | All | Map of dependency aliases to paths, Git URLs, archives, or mappings. |
| `test` | `object` | `{}` | All | Test build overlay (`toolchain`, `build`, `dependencies`); tests are auto-discovered, see [`test`](#test). |
| `targets` | `object` | `{}` | All | Map of target selectors (`windows`, `unix`, `linux`, `darwin`, `x86_64`, `aarch64`, `<cpu>-<os>`) to section overrides. |
| `profiles` | `object` | `{}` | All | Map of profile names (`debug`, `release`, or custom names) to section overrides. |

### `toolchain`

| Key | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `fpc` | `string` | Required on `program` / `library` | Exact `MAJOR.MINOR.PATCH` Free Pascal version (e.g. `3.2.2`, `3.2.4`, `3.2.5`, `3.3.1`). Optional on `package` manifests (consuming projects supply the compiler toolchain; standalone `nik lsp` falls back to an installed host Compiler when omitted). |
| `target` | `string` | `"native"` | `"native"` or explicit `<cpu>-<os>` triplet (`x86_64-win64`, `aarch64-win64`, `x86_64-linux`, `aarch64-linux`, `x86_64-darwin`, `aarch64-darwin`). |

### `build` & Compiler Flags

Every `nik build` invocation starts with `-n @<compiler>/fpc.cfg -vq -viwn -vb -l-` plus `-FU<cacheDir>` and `-FE<outDir>`. Additional `build` keys map deterministically to `ppc*` flags:

| Key | Type / Values | Default | Generated Compiler Flags |
| :--- | :--- | :--- | :--- |
| `mode` | `objfpc` \| `delphi` \| `delphiunicode` \| `fpc` \| `tp` \| `macpas` \| `iso` \| `extendedpascal` | `objfpc` | `-M<mode>` |
| `modeSwitches` | `string[]` (e.g. `advancedRecords`, `typeHelpers`) | `[]` | `-M<switch>` per item |
| `longStrings` | `boolean` | `true` | `true` → `-Sh`, `false` → `-Sh-` |
| `cOperators` | `boolean` | *(unset)* | `true` → `-Sc`, `false` → `-Sc-` |
| `subsystem` | `console` \| `gui` | `console` | On `win64` executables: `gui` → `-WG`, `console` → `-WG-` |
| `pic` | `auto` \| `true` \| `false` | `auto` | `true` → `-Cg`, `false` → `-Cg-` (`auto` enables `-Cg` for `library` on Unix) |
| `cpuType` | `string` (e.g. `COREAVX2`) | `native` | `-Cp<cpuType>` (when not `native` / `default`) |
| `fpuType` | `string` (e.g. `AVX2`) | `default` | `-Cf<fpuType>` (when not `default`) |
| `stackSize` | `integer` (bytes) | *(unset)* | `-Cs<bytes>` |
| `unitPaths` | `string[]` (directories or [patterns](#search-path-patterns)) | `[]` | `-Fu<path>` |
| `includePaths` | `string[]` | `[]` | `-Fi<path>` (in addition to `unitPaths` while `includePathsFromUnitPaths` is `true`) |
| `includePathsFromUnitPaths` | `boolean` | `true` | `true` → every `unitPaths` entry is also passed as `-Fi<path>` (unit paths first, then `includePaths`, duplicates removed); `false` → only `includePaths` |
| `libraryPaths` | `string[]` | `[]` | `-Fl<path>` |
| `objectPaths` | `string[]` | `[]` | `-Fo<path>` |
| `resourcePaths` | `string[]` | `[]` | Adds to both `-Fi<path>` and `-Fo<path>` |
| `excludePaths` | `string[]` | `[]` | Removes directories that the [patterns](#search-path-patterns) of the five lists above find, together with everything below them |
| `defines` | `string[]` | Profile-dependent | `-d<SYMBOL>` |
| `undefines` | `string[]` | `[]` | `-u<SYMBOL>` (emitted before `-d`) |
| `debugInfo` | `none` \| `lineinfo` \| `dwarf2` \| `dwarf3` \| `stabs` \| `external` \| `true` \| `false` | `dwarf2` (`debug`), `none` (`release`) | `none`/`false` → `-g-`; `lineinfo` → `-gl`; `dwarf2`/`true` → `-gl -gw2`; `dwarf3` → `-gl -gw3`; `stabs` → `-gl -gs`; `external` → `-gl -gw2 -Xg` |
| `heaptrc` | `boolean` | `false` (`true` in `test`) | `true` → `-gh -gl` |
| `assertions` | `boolean` | `true` (`debug`), `false` (`release`) | `true` → `-Sa`, `false` → `-Sa-` |
| `checks` | `Array<range \| overflow \| io \| stack \| object \| all \| none>` | `[range, overflow, io]` in `debug` | `-Cr`/`-Cr-`, `-Co`/`-Co-`, `-Ci`/`-Ci-`, `-Ct`/`-Ct-`, `-CR`/`-CR-` |
| `warnings.asErrors` | `boolean` | `false` | `true` → `-Sew` |
| `warnings.hints` | `boolean` | *(unset)* | `true` → `-vh`, `false` → `-vh-` |
| `warnings.notes` | `boolean` | `true` | `false` → `-vn-` |
| `warnings.suppress` | `Array<integer \| string>` | `[]` | `-vm<id1>,<id2>,...` |
| `optimization` | `0..4` \| `none` \| `default` \| `true` \| `false` | `2` in `release` | `0`/`none`/`false` → `-O-`; `1..4` → `-O1`..`-O4`; `default`/`true` → `-O2` |
| `smartLink` | `boolean` | `true` in `release` | `true` → `-CX -XX`, `false` → `-CX- -XX-` |
| `stripSymbols` | `boolean` | `true` in `release` | `true` → `-Xs`, `false` → `-Xs-` |
| `linkLibraries` | `string[]` | `[]` | `-k-l<lib>` |
| `linkerArgs` | `string[]` | `[]` | `-k<arg>` |
| `fpcArgs` | `string[]` | `[]` | Appended verbatim before the entry source file |

`longStrings` applies until a source file sets `{$mode}`: Free Pascal then resets long strings to the default of that mode, which is off in every mode except `delphi` and `delphiunicode`. After `{$mode objfpc}`, `string` is a 255-character `ShortString` in that file, even with `longStrings: true`. Put `{$H+}` after the `{$mode}` directive (a `{$H+}` before it has no effect), or leave the mode to `nik.yaml`. `nik lsp` shows a warning on such a `{$mode}` directive.

Search-path directories (`unitPaths`, explicit `includePaths`, `libraryPaths`, `objectPaths`, and `resourcePaths`, as well as package [`unitPaths` and `includePaths`](#dependencies-mapping-keys)) are checked segment by segment on disk for active overlays: a missing directory emits a warning (on `stderr`, in top-level `warnings[]` with `--json`, and as a warning diagnostic in `nik lsp` highlighting only the first missing path segment) without blocking builds of checkouts where empty folders do not exist yet, whereas an entry that resolves to a file instead of a directory fails with an error.

#### Search-path patterns

Every entry of `unitPaths`, `includePaths`, `libraryPaths`, `objectPaths` and `resourcePaths` can be a pattern instead of a directory:

| Pattern | Matches |
| :--- | :--- |
| `src/*` | Every directory directly in `src` (not `src` itself) |
| `src/**` | `src` and every directory below it, at any depth |
| `src/**/tests` | Every directory named `tests` below `src`, `src/tests` included |
| `vendor/fmt-*` | Every directory in `vendor` whose name starts with `fmt-` |

`*` matches any characters within one path segment; `**` must be a whole segment and matches zero or more directory levels. A wildcard never enters a directory whose name starts with `.`, a `node_modules` directory, a directory with its own `nik.yaml` (that is another package) or a symbolic link. `nik` expands every pattern into plain directories before anything else uses the list, so the compiler, `nik test` discovery, `nik lsp` and the debugger see the same directories: a pattern's directories come parent first and in alphabetical order, at the position of the pattern. Entries without a wildcard are kept as written. `?`, `[`, `]`, `{`, `}` and a leading `!` are rejected; use `excludePaths` to leave directories out.

```yaml
build:
  unitPaths: [src/**]
  excludePaths: [src/legacy, "src/**/fixtures"]
```

`excludePaths` uses the same syntax, relative to the project directory, and applies to the pattern results of all five lists after overlays (`test`, `targets`, `profiles`) are merged; an overlay adds to it, `$reset` clears it. An excluded directory is removed together with everything below it. Entries written without a wildcard are never removed: `nik` keeps them and warns. `nik` also warns about a pattern that matches no directory and about an `excludePaths` entry that leaves nothing out. When two directories found by a pattern hold a unit with the same name, `nik build` fails, because Free Pascal would silently use the first one: leave one of them out with `excludePaths`.

In `nik lsp`, a pattern shows as an inlay hint how many directories it adds to the search path after `excludePaths`, and how many `excludePaths` leaves out (`→ 19 folders (1 excluded)`; both lists on hover). A pattern in `excludePaths` shows how many directories it leaves out, a list with several entries shows its total on the key, and a new or removed directory updates the result without reloading the window.

### `windows`

Controls what Windows shows for your `.exe` or `.dll`: the icon, the **Details** tab of the file properties (`VERSIONINFO`) and the embedded application manifest. Allowed on `program` and `library` (rejected on `package` and inside `test`). Every key is optional, but the section itself switches the feature on: `windows:` with no keys already writes a `VERSIONINFO` derived from the rest of `nik.yaml`.

| Key | Type / Values | Default | Description |
| :--- | :--- | :--- | :--- |
| `icon` | `string` (`.ico` file) | *(no icon)* | Application icon, relative to the project directory. Use an `.ico` that contains several sizes. |
| `version` | `string` (`A.B.C` or `A.B.C.D`, each `0`–`65535`) | Derived from the effective version | Numeric file and product version (`FILEVERSION`/`PRODUCTVERSION`). By default `MAJOR.MINOR.PATCH` of the effective version, with the build number of `+build.N` or `-insider.N` / `-dev.N` (such as `0.2.0+build.16` or `0.2.0-insider.16`) as the fourth part (`0` without one). |
| `info.company` | `string` | *(omitted)* | `CompanyName`. |
| `info.product` | `string` | `name` | `ProductName`. |
| `info.description` | `string` | `description`, else the product name | `FileDescription` (the name shown in Task Manager and the Explorer **Details** tab). |
| `info.copyright` | `string` | *(omitted)* | `LegalCopyright`. |
| `info.comments` | `string` | *(omitted)* | `Comments`. |
| `info.internalName` | `string` | `name` | `InternalName`. |
| `info.originalFilename` | `string` | File name of `output` with `.exe` (`program`) or `.dll` (`library`) | `OriginalFilename`. |
| `info.flags` | `Array<debug \| prerelease \| privateBuild>` | `[]` | File flags shown in the version resource (for example `prerelease`). |
| `manifest.executionLevel` | `asInvoker` \| `highestAvailable` \| `requireAdministrator` | `asInvoker` | Requested execution level (UAC). |
| `manifest.dpiAwareness` | `none` \| `system` \| `perMonitor` \| `perMonitorV2` | `none` | DPI awareness of the process. |
| `manifest.longPaths` | `boolean` | *(unset)* | `true` opts in to paths longer than `MAX_PATH`. |
| `manifest.utf8` | `boolean` | *(unset)* | `true` makes UTF-8 the process' ANSI code page. |
| `manifest.supportedOS` | `Array<win7 \| win8 \| win81 \| win10>` | `[win10]` | Supported Windows versions (`win10` also covers Windows 11). |
| `manifest.file` | `string` | *(unset)* | Embed this hand-written manifest unchanged. Cannot be combined with the other `manifest` keys. |
| `resources` | `string[]` (`.rc` / `.res`) | `[]` | Extra resource files compiled and linked together with the generated ones. |

```yaml
program:
  name: my-app
  version: 1.4.2
  description: "Sample application"
  entry: src/main.pas
  windows:
    icon: assets/my-app.ico
    info:
      company: Example GmbH
      copyright: "Copyright (c) 2026 Example GmbH"
    manifest:
      dpiAwareness: perMonitorV2
      utf8: true
      longPaths: true
```

- A `manifest:` mapping (even an empty one) embeds an application manifest; without it, none is embedded.
- The resource is built only when the target is Windows. On Linux and macOS the section is ignored, so the same `nik.yaml` works everywhere.
- It is compiled with the `fpcres` tool of the Free Pascal Compiler and linked through the generated unit [`nikmanifest`](#generated-unit-nikmanifest): **your program must contain `uses nikmanifest;`** (in the program or in one of its units). `nik build` prints a warning when the section is set and no source mentions that unit.
- The section may also appear in `targets` and `profiles` overlays. Single values override, lists (`info.flags`, `manifest.supportedOS`, `resources`) append and honour `"$reset"`. The key `windows` can therefore appear twice in one file: as the target selector `targets.windows` and as this section (`targets.windows.windows` applies to every Windows target):

  ```yaml
  program:
    windows:
      icon: assets/my-app.ico
    targets:
      aarch64-win64:
        windows:
          info:
            comments: ARM64 build
    profiles:
      debug:
        windows:
          info:
            flags: [debug]
  ```

- Strings may contain any character of the Unicode basic multilingual plane (umlauts, `©`, `–`). Characters outside it (such as emoji) are replaced by `?`.
- `nik` recompiles the resource only when one of its inputs changed.

### Generated Unit `nikmanifest`

Every `program` and `library` build (also `nik run` and `nik test`) gets a generated unit named **`nikmanifest`** that exposes values from `nik.yaml` as constants, so you do not have to keep them in the source code a second time:

| Constant | Type | Value |
| :--- | :--- | :--- |
| `ProjectKind` | `string` | `'program'` or `'library'` |
| `ProjectName` | `string` | `name` |
| `ProjectVersion` | `string` | The effective version: `version`, or the value of `--build-version` (`'0.1.0'` when neither is set) |
| `ProjectVersionMajor`, `ProjectVersionMinor`, `ProjectVersionPatch`, `ProjectVersionBuild` | `integer` | Numeric parts of the effective version (`0` when it has no `MAJOR.MINOR.PATCH` prefix); `Build` is the number of `+build.N` or `-insider.N` / `-dev.N` |
| `ProjectDescription`, `ProjectLicense`, `ProjectRepository` | `string` | The matching `nik.yaml` fields (empty when not set) |
| `ProjectAuthors` | `string` | `authors` joined with `, ` |
| `BuildProfile` | `string` | Name of the active profile (`debug`, `release`, ...) |
| `BuildTarget` | `string` | Target triplet, for example `x86_64-win64` |
| `BuildFpcVersion` | `string` | Free Pascal version of the Compiler |

```pascal
program my_app;

uses
  nikmanifest;

begin
  WriteLn(ProjectName, ' ', ProjectVersion, ' (', BuildProfile, ', ', BuildTarget, ')');
end.
```

- The unit lives in the build cache (`.nik/cache/<sdkId>/<profile>/cli-build/gen/`, or `cli-test/gen/` for tests), never in your source tree, and is rewritten only when its content changes. Do not edit or commit it.
- It is not generated for `package` projects, so packages that are compiled into several programs cannot collide.
- On Windows, the same `uses nikmanifest;` line also links the [`windows`](#windows) resource.
- `nik lsp` generates the unit as well, so `uses nikmanifest;` resolves in the editor.
- `--build-version <VERSION>` replaces `version` for one build; use it to put a CI version into the unit and the Windows file properties without editing `nik.yaml`:

  ```bash
  nik build -p release --build-version 0.2.0+build.16
  ```

### `dependencies` Mapping Keys

When a dependency in `dependencies:` is written as a YAML mapping instead of a compact string:

| Key | Type | Description |
| :--- | :--- | :--- |
| `url` | `string` | Git repository URL or remote `.zip`/`.tar.gz`/`.tgz` archive URL. |
| `path` | `string` | Local directory or archive path. When combined with `url`, overrides `url` across the entire dependency graph with the local path. |
| `version` | `string` | SemVer constraint for Git tags (e.g. `^0.2.0`, `~1.4.0`, `>=1.0.0 <2.0.0`). Mutually exclusive with `rev`, `branch`, and `tag`. |
| `rev` | `string` | Exact Git commit SHA (7–40 hex characters). Mutually exclusive with `version`, `branch`, and `tag`. |
| `branch` | `string` | Git branch to track (e.g. `main`). `nik.lock` pins the commit it resolved to; `nik pkg update` advances it. Mutually exclusive with `version`, `rev`, and `tag`. |
| `tag` | `string` | Git tag to pin (e.g. `2.4-stable`). Resolves `refs/tags/<tag>` without SemVer/MVS comparison and pins the commit in `nik.lock`. Mutually exclusive with `version`, `rev`, and `branch`. |
| `subpath` | `string` | Relative subdirectory inside a multi-package repository or archive. |
| `sha256` | `string` | Expected 64-character hex SHA-256 checksum for archive dependencies. |
| `unitPaths` | `string[]` | Explicit unit search paths (`-Fu`, relative to package root) for legacy packages that do not ship `nik.yaml` (or to override a package's unit/include paths while keeping its link paths). Accepts [patterns](#search-path-patterns) such as `source/**`. |
| `includePaths` | `string[]` | Explicit include search paths (`-Fi`, relative to package root; in addition to `unitPaths` while `includePathsFromUnitPaths` is `true`). Accepts patterns. |
| `excludePaths` | `string[]` | Directories, relative to package root, removed from the pattern results of this dependency's `unitPaths` and `includePaths`, together with everything below them. |
| `includePathsFromUnitPaths` | `boolean` | Default `true`: every `unitPaths` entry of this dependency is also passed as `-Fi` (before `includePaths`, duplicates removed). Set `false` to keep `-Fu` and `-Fi` strictly separate for this dependency (including in the package-root fallback without `nik.yaml`). |

---

### `test`

The optional `test:` overlay configures **how tests are built**; it never defines what runs. `nik test` uses [auto-discovery](/docs/testing#test-unit-convention): every unit named `*_test.pas`, `*_test.pp`, `*.test.pas`, or `*.test.pp` in the directory of `entry` and in the resolved `build.unitPaths` / `test.build.unitPaths` is a test unit.

> [!WARNING]
> `test.entry` and `test.output` do **not** exist. `nik` generates the test runner and writes it to `.nik/cache/<sdkId>/<profile>/cli-test/`; remove these keys from existing manifests.

| Key | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `test.toolchain` | `object` | Inherits `toolchain` | Optional compiler override for test builds. |
| `test.build` | `object` | `{}` | Same keys as [`build`](#build-compiler-flags), merged over `build` for tests. Test builds default to `heaptrc: true` and `assertions: true`; set `test.build.heaptrc: false` to disable leak checking. |
| `test.dependencies` | `object` | `{}` | Dependencies available to tests only (same mapping keys as `dependencies`). Resolved by `nik test` and `nik pkg list --test`. |

```yaml
test:
  build:
    unitPaths: [src]
    defines: [UNIT_TESTING]
  dependencies:
    helpers:
      path: ../test-helpers
```

`nik lsp` analyzes test units in a separate test context built from the same overlay (see [`nik lsp` Test Context](/docs/reference/cli#test-context)).

## 2. Lockfile (`nik.lock`)
Generated and maintained automatically by `nik build`, `nik pkg fetch`, and `nik pkg update`.

| Key | Type | Description |
| :--- | :--- | :--- |
| `lockVersion` | `integer` | Lockfile schema version (`1`). |
| `packages[].id` | `string` | Canonical package identifier (`<normalized-url-or-path>[#<subpath>]`). |
| `packages[].kind` | `git` \| `archive` \| `local-archive` | Resolved dependency transport kind. |
| `packages[].url` | `string` | Remote Git repository or archive URL (when remote). |
| `packages[].path` | `string` | Relative local archive path (when `local-archive`). |
| `packages[].subpath` | `string` | Optional subdirectory within the repository or archive. |
| `packages[].version` | `string` | Resolved SemVer version (when resolved from a SemVer tag). |
| `packages[].branch` | `string` | Tracked Git branch the `rev` was resolved from (only for branch dependencies). |
| `packages[].tag` | `string` | Git tag the `rev` was resolved from (only for `tag:` dependencies). |
| `packages[].rev` | `string` | Full 40-character Git commit SHA (for `kind: git`). |
| `packages[].integrity` | `string` | Cross-platform file-tree hash `sha256-<64hex>` (for `kind: git`). |
| `packages[].sha256` | `string` | Raw archive SHA-256 hex digest (for `archive` and `local-archive`). |

---

## 3. Component Manifest (`component.json`)

Every SDK component carries exactly one manifest named `component.json`, both inside its release archive (at the archive root or in its single top-level directory) and in its installed directory under `~/.nikrun/sdk/`. The `kind` field says which of the five SDK components it describes; `nik sdk install <path>` reads it to decide how to install a local `.zip` or directory. A missing or unexpected `kind` is rejected with an error.

| `kind` | SDK component | Installed at |
| :--- | :--- | :--- |
| `compiler` | **Compiler** | `~/.nikrun/sdk/compilers/<id>/component.json` |
| `targetunits` | **Target Units** | `~/.nikrun/sdk/targetunits/<id>/component.json` |
| `crosstools` | **Cross-Tools** | `~/.nikrun/sdk/crosstools/<id>/component.json` |
| `sysroot` | **Sysroot** | `~/.nikrun/sdk/sysroots/<id>/component.json` |
| `docs` | **Documentation** | `~/.nikrun/sdk/docs/<id>/component.json` |

### Common Fields

| Key | Type | Description |
| :--- | :--- | :--- |
| `schemaVersion` | `integer` | Component manifest schema version (`1`). |
| `kind` | `compiler` \| `targetunits` \| `crosstools` \| `sysroot` \| `docs` | SDK component kind. |
| `id` | `string` | Unique component identifier; also the name of its installed directory and release archive. |
| `builtAtUtc` | `string` | ISO-8601 UTC build timestamp. |

### Compiler (`kind: compiler`)

Free Pascal compiler for one host platform, with precompiled RTL and package units, their sources, and the generated `fpc.cfg`.

| Key | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | `nikrun-fpc-sdk-<ver>-<shortSha>-<hostCpu>-<hostOs>`. |
| `channel` | `stable` \| `insider` | Release channel (`stable` for official release tags, `insider` for moving maintenance/trunk branches). |
| `fpc.version` | `string` | Exact compiler version extracted from `compiler/version.pas`. |
| `git.repo` | `string` | Upstream Free Pascal Git repository URL used for the build. |
| `git.ref` | `string` | Tracked Git branch or tag (`release_3_2_4`, `fixes_3_2`, `main`, …). |
| `git.commit` | `string` | Exact 40-character upstream Git commit SHA. |
| `host.os` | `string` | Host OS the compiler binaries run on (`win64`, `linux`, `darwin`). |
| `host.cpu` | `string` | Host CPU the compiler binaries run on (`x86_64`, `aarch64`). |
| `host.triplet` | `string` | `<host.cpu>-<host.os>`. |
| `paths.bin` | `string` | Relative path to toolchain binaries and generated `fpc.cfg`. |
| `paths.fpc` | `string` | Relative path to the upstream `fpc` wrapper binary. |
| `paths.ppc` | `string` | Relative path to the native CPU compiler backend (`ppcx64` / `ppca64`). |
| `paths.fpcmkcfg` | `string` | Relative path to `fpcmkcfg`. |
| `paths.units` | `string` | Relative path to precompiled `.ppu` units (`units/<host.cpu>-<host.os>`). |
| `paths.rtlSource` | `string` | Relative path to bundled RTL sources (`source/rtl`). |
| `paths.packagesSource` | `string` | Relative path to bundled standard package sources (`source/packages`). |
| `paths.crossCompilers.<cpu>` | `string` *(optional)* | Relative path to companion cross-compiler binary for target CPU `<cpu>` (e.g. `ppcrossx64` / `ppcrossa64`). |

### Target Units (`kind: targetunits`)

Host-independent precompiled RTL and standard package units for another target platform.

| Key | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | `nikrun-fpc-target-<ver>-<shortSha>-<targetCpu>-<targetOs>`. |
| `channel` | `stable` \| `insider` | Release channel matching the Compiler (`stable` or `insider`). |
| `fpc.version` | `string` | Exact Free Pascal compiler version matching the Compiler. |
| `git.repo` / `git.ref` / `git.commit` | `string` | Upstream Free Pascal Git coordinates (must match the Compiler's `git.commit`). |
| `target.os` / `target.cpu` / `target.triplet` | `string` | Target OS, CPU, and `<cpu>-<os>` triplet. |
| `paths.units` | `string` | Relative path to target precompiled `.ppu` and `.o` units (`units/<target.cpu>-<target.os>`). |

### Cross-Tools (`kind: crosstools`)

Host-executable GNU cross-binutils for linking Linux targets.

| Key | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | e.g. `nikrun-crosstools-2.45.1-linux-x86_64-win64`. |
| `version` | `string` | Upstream GNU binutils version. |
| `host.os` / `host.cpu` / `host.triplet` | `string` | Host platform where the Cross-Tools executables run. |
| `targetOs` | `string` | Target OS served by these tools (`linux`). |
| `targets` | `string[]` | Supported `<cpu>-<os>` target triplets (`x86_64-linux`, `aarch64-linux`). |
| `paths.bin` | `string` | Relative path to the `as` / `ld` binutils directory. |
| `paths.prefixes.<triplet>` | `string` | Tool filename prefix per target triplet (e.g. `x86_64-linux-gnu-`, `aarch64-linux-gnu-`). |

### Sysroot (`kind: sysroot`)

Minimal host-independent C runtime sysroot for a Linux target.

| Key | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | e.g. `nikrun-sysroot-glibc-2.31-debian-11-x86_64-linux`. |
| `baseline` | `string` | Minimum glibc baseline (`glibc-2.31`). |
| `distro` | `string` | Reference distribution name (`debian-11`). |
| `target.os` / `target.cpu` / `target.triplet` | `string` | Target Linux OS, CPU, and triplet. |
| `paths.sysroot` | `string` | Relative path to the unpacked sysroot root directory. |
| `paths.dynamicLinker` | `string` | Target dynamic linker path passed to Free Pascal via `-FL` (e.g. `/lib64/ld-linux-x86-64.so.2`). |

### Documentation (`kind: docs`)

Platform-independent Free Pascal documentation archive for offline reference and code intelligence.

| Key | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | `nikrun-fpc-docs-<ver>-<shortSha>`. |
| `channel` | `stable` \| `insider` | Release channel (`stable` or `insider`). |
| `fpc.version` / `fpc.ref` | `string` | Free Pascal version and tracked branch/tag (`fpc.ref` optional). |
| `git.repo` / `git.ref` / `git.commit` | `string` | Upstream Free Pascal documentation Git coordinates. |
| `paths.xml` | `string` | Relative path to FPDoc XML reference files (`xml`). |
| `paths.examples` | `string` *(optional)* | Relative path to documentation example sources (`examples`). |
| `paths.tex` | `string` *(optional)* | Relative path to documentation TeX sources (`tex`). |
| `paths.syntax` | `string` *(optional)* | Relative path to syntax diagrams (`syntax`). |
| `paths.grammar` | `string` *(optional)* | Relative path to the EBNF grammar file (`ObjectPascal.ebnf`). |
