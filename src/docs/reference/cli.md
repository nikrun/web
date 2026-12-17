# CLI

Complete command and flag reference for the `nik` executable.

```text
nik [GLOBAL FLAGS] <COMMAND> [ARGS]
```

## Global Flags

Accepted before or after any `<COMMAND>`:

| Flag | Description |
| :--- | :--- |
| `--nikrun-home <DIR>` | Override the Nikrun root directory (defaults to `~/.nikrun` or `$NIKRUN_HOME`). |
| `--no-color` | Disable ANSI colored output (also enabled automatically when `NO_COLOR` is non-empty or `stdout` is not a TTY). |
| `-V`, `--version` | Print `nik` version, host target triplet, and compiler build info. |
| `-h`, `--help` | Display global or command-specific help. |

In interactive terminals (TTY), downloads and long-running operations display live progress bars and spinners; they are automatically disabled when `stdout` is redirected, `CI` is set, or `NO_COLOR` is non-empty.

## `init`

Scaffold a new Free Pascal project (`nik.yaml`, `.gitignore`, and starter source file).

```text
nik init [<DIR>] [FLAGS]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `[<DIR>]` | `.` | Target directory (created if it does not exist). |
| `--program` | *(default)* | Initialize an executable application (`program`). |
| `--lib`, `--library` | — | Initialize a native shared library (`library`). |
| `--pkg`, `--package` | — | Initialize a reusable source unit collection (`package`). |
| `--name <NAME>` | Directory name | Project or package name written to `nik.yaml`. |
| `--fpc <VERSION>` | Highest installed Compiler (or `3.2.4`) | Exact Free Pascal version written to `toolchain.fpc`. |
| `--template <FILE>` | `~/.nikrun/template.yaml` (if present) | Blueprint YAML file applied during scaffolding. |
| `-f`, `--force` | `false` | Overwrite an existing `nik.yaml` file. |
| `--json` | `false` | Emit structured JSON initialization summary. |

## `build`

Compile a `program` or `library` project using `nik.yaml`, a single Pascal file, or a web URL.

```text
nik build [FLAGS] [SOURCE]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `[SOURCE]` | *(current directory)* | Project directory or `nik.yaml`, a Pascal file (`.pas`, `.pp`, `.lpr`, `.dpr`), or an `https://` Git URL (repository, `…/blob/<ref>/<file>`, `…/tree/<ref>/<dir>`, or `…repo@<ref>`). Files and URLs are written to `./.nik/bin/<name>`. See [Running](/docs/running) for details. |
| `-p`, `--profile <NAME>` | `debug` | Build using the named profile from `nik.yaml`. |
| `--target <TRIPLET>` | *(`toolchain.target` or `native`)* | Override target platform triplet (`native`, `x86_64-win64`, `aarch64-win64`, `x86_64-linux`, `aarch64-linux`, `x86_64-darwin`, `aarch64-darwin`; see [Cross-Compiling](/docs/cross-compiling)). |
| `--sysroot <DIR>` | *(`$NIKRUN_SYSROOT` or managed Sysroot component)* | Target sysroot directory override for Linux cross-linking. |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` (`nik.yml`) or project directory. |
| `--clean` | `false` | Delete the active profile's build cache (`.nik/cache/...`) and pass `-B` to `ppc*`. |
| `--build-version <VERSION>` | *(`version` from `nik.yaml`)* | Use `<VERSION>` instead of `version` for this build, for example a CI tag such as `v0.2.0-build.16-channel.stable`. It feeds the generated unit [`nikmanifest`](/docs/reference/manifest#generated-unit-nikmanifest) and the Windows `VERSIONINFO` (see [`windows`](/docs/reference/manifest#windows)). |
| `--locked` | `false` | Require `nik.lock` to exist and match `nik.yaml` without modifying it. |
| `--offline` | `false` | Use only locally installed SDK components and cached packages in `~/.nikrun` without network access. |
| `-v`, `--verbose` | `false` | Print full `ppc*` command line and include compiler notes and hints. |
| `-q`, `--quiet` | `false` | Omit the `Building …` / `Built …` progress lines from stdout; diagnostics still print (notes and hints to stderr). |
| `--json` | `false` | Emit structured JSON build report and parsed compiler diagnostics (failed builds also include `compilerOutput` with raw compiler/linker output and report linker errors in `diagnostics`). |

## `run`

Build like `nik build`, then start the resulting `program`. Accepts the same sources. See [Running](/docs/running) for the guide and the trust model of URL sources.

```text
nik run [FLAGS] [SOURCE] [-- PROGRAM_ARGS...]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `[SOURCE]` | *(current directory)* | Project directory or `nik.yaml`, a Pascal file, or an `https://` Git URL. |
| `-- PROGRAM_ARGS...` | | Everything after `--` is passed unchanged to your program. |
| `-p`, `--profile <NAME>` | `debug` | Build using the named profile from `nik.yaml`. |
| `--target <TRIPLET>` | *(`toolchain.target` or `native`)* | Target platform triplet. Fails fast if the built binary cannot run on the host machine. |
| `--sysroot <DIR>` | *(`$NIKRUN_SYSROOT` or managed Sysroot component)* | Target sysroot directory override for Linux cross-linking. |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` or project directory. Cannot be combined with `[SOURCE]`. |
| `--trust` | `false` | Run an untrusted URL source without asking (required without a terminal or when `CI` is set). The tree hash is stored in `~/.nikrun/trust.json`. |
| `-q`, `--quiet` | `false` | `nik run`: write nothing to stdout, so it carries only your program's output (for MCP servers and other stdio protocols). Diagnostics, errors, downloads and the trust prompt go to stderr. See [Running](/docs/running#programs-that-talk-on-stdout-quiet). |
| `--clean`, `--build-version`, `--locked`, `--offline`, `-v`, `--verbose` | | Same as `nik build`. |

**Exit codes:** the exit code of your program once it has started. Build failures return the compiler's exit code; refusing an untrusted source or a usage error returns `1`.

## `test`

Discover, compile, and run fpcunit test units (`*_test.pas`, `*_test.pp`, `*.test.pas`, `*.test.pp`) by auto-discovery. See [Testing](/docs/testing) for the guide.

```text
nik test [FLAGS] [FILTER...]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `[FILTER...]` | *(all tests)* | Test ids to run, matched case-insensitively. `*` is a wildcard; a filter without `*` matches as a prefix at a `.` boundary (unit, class, or full id). Multiple filters are OR-ed. |
| `-p`, `--profile <NAME>` | `debug` | Build tests using the named profile from `nik.yaml`. |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` (`nik.yml`) or project directory. |
| `--list` | `false` | List discovered tests via static scan without compiling (needs no SDK or compiler). |
| `--no-run` | `false` | Compile the test runner only. |
| `--clean` | `false` | Delete the test build cache and force a full rebuild. |
| `--build-version <VERSION>` | *(`version` from `nik.yaml`)* | Use `<VERSION>` instead of `version`; it feeds the generated unit [`nikmanifest`](/docs/reference/manifest#generated-unit-nikmanifest) that your units under test may use. |
| `--locked` | `false` | Require `nik.lock` to exist and match `nik.yaml` without modifying it. |
| `--offline` | `false` | Use only locally installed SDK components and cached packages in `~/.nikrun` without network access. |
| `--timeout <SECS>` | `0` *(no limit)* | Stop the test process after `<SECS>` seconds and report the running test as `error`. |
| `--coverage` | `false` | Collect statement, branch, declaration, and per-test code coverage for project units (cannot be combined with `--list`). |
| `--coverage-lcov <PATH>` | *(none)* | Write coverage report in LCOV tracefile format to `<PATH>` (implies `--coverage`). |
| `-v`, `--verbose` | `false` | Print the compiler invocation and full test output. |
| `--json` | `false` | Emit one structured JSON report on `stdout`. |
| `--json-stream` | `false` | Emit NDJSON events on `stdout` while tests run (IDE integration). |

**Exit codes:** `0` all tests passed · `1` test failure or memory leak (`heaptrc`) · the compiler's exit code on build failure · `2` usage error. With `--json` / `--json-stream`, preflight errors are emitted as JSON on `stdout` with an empty `stderr`.

### `nik test --list --json`

```json
{"success":true,"mode":"list",
 "project":{"kind":"program","name":"nik","manifestPath":"/work/nik/nik.yaml","projectDir":"/work/nik"},
 "warnings":[],
 "tests":[{"id":"nik.pkg.semver.test.TSemVerTests.TestParsesLeadingV",
           "unit":"nik.pkg.semver.test","class":"TSemVerTests","method":"TestParsesLeadingV",
           "file":"/work/nik/src/nik.pkg.semver.test.pas","line":38,"declLine":12,
           "unitFile":"/work/nik/src/nik.pkg.semver.test.pas","unitLine":1,"classLine":9}]}
```

`file` and `line` point at the method implementation (fallback: declaration; `declLine` is included when different from `line`). `unitFile`, `unitLine`, and `classLine` locate the owning test unit and `TTestCase` class declaration. `warnings[]` reports, for example, test units that never call `RegisterTest`.

### `nik test --json`

```json
{"success":false,"exitCode":1,"mode":"run","durationMs":412,
 "project":{"kind":"program","name":"nik","profile":"debug","manifestPath":"/work/nik/nik.yaml","projectDir":"/work/nik"},
 "toolchain":{"sdkId":"nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux","fpcVersion":"3.2.4","targetTriplet":"x86_64-linux","sdkInstalled":true},
 "build":{"success":true,"durationMs":300,"diagnostics":[]},
 "summary":{"total":24,"passed":23,"failed":1,"errors":0,"ignored":0},
 "leaks":{"unfreedBlocks":0},
 "warnings":[],
 "tests":[{"id":"nik.pkg.semver.test.TSemVerTests.TestParsesLeadingV",
           "unit":"nik.pkg.semver.test","class":"TSemVerTests","method":"TestParsesLeadingV",
           "file":"/work/nik/src/nik.pkg.semver.test.pas","line":38,"declLine":12,
           "unitFile":"/work/nik/src/nik.pkg.semver.test.pas","unitLine":1,"classLine":9,
           "status":"failed","durationMs":2,
           "failure":{"kind":"failure","message":"expected: <1.2.3> but was: <1.2>","expected":"1.2.3","actual":"1.2","file":"/work/nik/src/nik.pkg.semver.test.pas","line":42,"exception":"EAssertionFailedError","stackTrace":[{"file":"/work/nik/src/nik.pkg.semver.test.pas","line":42,"label":"TSemVerTests.TestParsesLeadingV"}]},
           "output":""}]}
```

`status` is `passed`, `failed`, `error`, `ignored`, or `notrun`; `failure` is present for `failed` / `error` (including `expected`/`actual` on comparison assertions and `stackTrace` frames when line info is available). When `--coverage` is enabled, the top-level object also carries `"coverage":{"statements":{"covered":18,"total":20},"branches":{"covered":5,"total":6},"declarations":{"covered":4,"total":4},"files":[...]}` (plus `"lcovPath"` when `--coverage-lcov` is set). On a build failure, `success` and `build.success` are `false`, `build.diagnostics` carries the compiler diagnostics, `build.compilerOutput` carries the raw compiler/linker output, and `tests` is empty.

### `nik test --json-stream`

One JSON object per line, in this order:

```text
{"event":"build","success":true,"durationMs":300,"diagnostics":[]}
{"event":"start","id":"U.C.M"}
{"event":"output","id":"U.C.M","text":"..."}
{"event":"pass","id":"U.C.M","durationMs":1}
{"event":"fail","id":"U.C.M","kind":"failure","message":"...","expected":"1","actual":"2","file":"...","line":42,"exception":"EAssertionFailedError","stackTrace":[{"file":"...","line":42,"label":"C.M"}],"durationMs":2}
{"event":"ignore","id":"U.C.M","message":"..."}
{"event":"coverage","coverage":{"statements":{"covered":18,"total":20},"branches":{"covered":5,"total":6},"declarations":{"covered":4,"total":4},"files":[...]}}
{"event":"summary","success":true,"exitCode":0,"durationMs":412,"summary":{"total":1,"passed":1,"failed":0,"errors":0,"ignored":0},"leaks":{"unfreedBlocks":0}}
```

On a build failure, the stream consists of `build` (`success: false`, including `compilerOutput` alongside `diagnostics`) followed by `summary` (`success: false`).

## `clean`

Remove checkout-local build and language-server caches under `.nik/cache`. By default, removes all unlocked cache slots (like `cargo clean`); pass `--stale` to remove only orphaned SDK caches and unused slots older than `--max-age`.

```text
nik clean [FLAGS]
```

| Flag | Default | Description |
| :--- | :--- | :--- |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` (`nik.yml`) or project directory; without it, `nik` searches the current directory and its parents. |
| `--stale` | `false` | Remove only orphaned Compiler caches (Compiler no longer installed in `~/.nikrun/sdk/compilers`) and unused slots older than `--max-age`. |
| `--max-age <DAYS>` | `14` *(or `$NIKRUN_CACHE_MAX_AGE_DAYS`)* | Unused age threshold in days for `--stale` (requires `--stale`; `0` disables age-based pruning while still removing orphaned Compiler caches). |
| `--dry-run` | `false` | Show what would be removed and how much space would be freed without deleting anything. |
| `--json` | `false` | Output machine-readable JSON. |

Active builds, tests, and running `nik lsp` sessions hold per-slot locks and are safely skipped (reported under `skipped`).

### `nik clean --json`

```json
{"success":true,"projectDir":"/work/my-app","cacheDir":"/work/my-app/.nik/cache",
 "mode":"stale","dryRun":false,"maxAgeDays":14,"freedBytes":98432100,
 "removed":[{"path":"/work/my-app/.nik/cache/nikrun-fpc-sdk-3.3.1-old/debug/cli-build",
             "relativePath":"nikrun-fpc-sdk-3.3.1-old/debug/cli-build",
             "sdkId":"nikrun-fpc-sdk-3.3.1-old","profile":"debug","slot":"cli-build",
             "reason":"orphaned-sdk","sizeBytes":98432100}],
 "skipped":[]}
```

**Exit codes:** `0` success · `1` error (such as missing `nik.yaml`) · `2` usage error (such as `--max-age` without `--stale` or a negative value).

## `inspect`

Read-only inspection of `nik.yaml` and Free Pascal & Object Pascal source code without compiling or downloading SDK components or packages.

### `manifest`

Show the resolved settings of `nik.yaml` for a profile: kind, name, the available profiles, and the Free Pascal version, target, entry and SDK the build would use. `nik.yaml` is read and resolved exactly like in `nik build`, but nothing is compiled and no SDK is downloaded or installed, so editors and scripts can call it at any time instead of parsing `nik.yaml` themselves.

```text
nik inspect manifest [FLAGS]
```

| Flag | Default | Description |
| :--- | :--- | :--- |
| `-p`, `--profile <NAME>` | `debug` | Resolve `nik.yaml` with the named profile. |
| `-r`, `--recursive` | `false` | Recursively find and inspect all `nik.yaml` (`nik.yml`) manifests under `<PATH>` (`-m`/`--manifest`, or the current directory), skipping `.nik`, `.git`, and `node_modules`. |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` (`nik.yml`) or project directory; without it, `nik` searches the current directory and its parents (or scans from `.` with `--recursive`). |
| `--json` | `false` | Output machine-readable JSON. |

#### `nik inspect manifest --json`

```json
{"success":true,
 "manifestPath":"/work/app/nik.yaml","projectDir":"/work/app",
 "kind":"program","name":"app",
 "profiles":["debug","release","ci"],
 "activeProfile":"debug",
 "resolved":{"fpcVersion":"3.2.4","targetTriplet":"x86_64-linux","hostTriplet":"x86_64-linux",
             "entryPath":"/work/app/src/app.pas","sdkInstalled":true,
             "sdkId":"nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux"}}
```

- `profiles` lists `debug` and `release` first, then the other profiles of `nik.yaml` in file order.
- `targetTriplet` is the target of the installed Compiler the build would use, otherwise `toolchain.target` or the host; `hostTriplet` is the target `nik` installs Compilers for on this machine.
- `fpcVersion`, `entryPath` and `sdkId` are `null` when `nik.yaml` sets no `toolchain.fpc`, when there is no entry (for example a `package`), or when the Compiler is not installed (`sdkInstalled: false`).

A missing `nik.yaml`, invalid YAML or an unknown profile ends with exit code `1` and, with `--json`, `{"success":false,"exitCode":1,"error":"..."}` on `stdout`.

#### `nik inspect manifest --recursive --json`

```json
{"success":true,"rootDir":"/work",
 "manifests":[{"success":true,"manifestPath":"/work/app/nik.yaml","projectDir":"/work/app",
               "kind":"program","name":"app","profiles":["debug","release"],
               "activeProfile":"debug","profileUndefined":false,
               "resolved":{"fpcVersion":"3.2.4","targetTriplet":"x86_64-linux","hostTriplet":"x86_64-linux",
                           "entryPath":"/work/app/src/app.pas","sdkInstalled":true,
                           "sdkId":"nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux"}},
              {"success":false,"manifestPath":"/work/broken/nik.yaml","projectDir":"/work/broken",
               "error":"..."}]}
```

Each valid entry includes `profileUndefined` (`true` if the requested `--profile` is not declared in that manifest, falling back gracefully), while invalid manifests report `success: false` and `error` per entry without aborting the scan.

### `outline`

Parse a Free Pascal source file using `nik.yaml` defines and search paths (without compiling) and emit its `uses` clauses and hierarchical symbol tree with 1-based line and column ranges. Works both inside a `nik.yaml` workspace (applying profile `defines` even if the pinned SDK is not installed yet) and on standalone files.

```text
nik inspect outline <FILE> [FLAGS]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `<FILE>` | *(required)* | Pascal source file to inspect (`.pas`, `.pp`, `.dpr`, `.lpr`, `.inc`). |
| `--interface-only` | `false` | Include only symbols declared in the `interface` section and `uses.interface`. |
| `-p`, `--profile <NAME>` | `debug` | Resolve `nik.yaml` with the named profile. |
| `-m`, `--manifest <PATH>` | *(nearest upwards)* | Explicit `nik.yaml` or project directory (defaults to searching upwards from `<FILE>`). |
| `--test` | `false` | Include the `test` overlay (`test.build.defines`, `test.build.unitPaths`). |
| `--json` | `false` | Output machine-readable JSON. |

#### `nik inspect outline --json`

```json
{"success":true,"schemaVersion":1,
 "file":"/work/app/src/Demo.Sample.pas","moduleKind":"unit","moduleName":"Demo.Sample",
 "manifestPath":"/work/app/nik.yaml","profile":"debug","interfaceOnly":true,"workspaceReady":true,
 "uses":{"interface":["SysUtils"],"implementation":[]},
 "symbols":[{"name":"TGadget","kind":"class","detail":"class","section":"interface",
             "range":{"start":{"line":7,"column":3},"end":{"line":12,"column":7}},
             "selection":{"line":7,"column":3},
             "children":[{"name":"Compute","kind":"method","detail":"Integer","section":"interface",
                          "range":{"start":{"line":11,"column":5},"end":{"line":11,"column":43}},
                          "selection":{"line":11,"column":14},"children":[]}]}]}
```

### `unit`

Deterministically resolve a Pascal unit name across **project → dependencies → pinned SDK** (`source/rtl`, `source/packages`) and inspect its `uses` clause, `interface` source slice, and optional parsed interface symbols—without manually searching directories or reading thousands of lines of `implementation` code.

```text
nik inspect unit <UNIT> [FLAGS]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `<UNIT>` | *(required)* | Pascal unit name (e.g. `SysUtils`, `fpjson`, `nik.pkg.semver`). File paths are rejected with a hint to use `nik inspect outline`. |
| `--outline` | `false` | Include parsed `interface` symbols in the output. |
| `--no-source` | `false` | Omit verbatim `interface` source code and return metadata/outline only (`interface.source` becomes `null` in JSON). |
| `-p`, `--profile <NAME>` | `debug` | Resolve `nik.yaml` with the named profile. |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` (`nik.yml`) or project directory (searches upwards from the current directory when omitted; falls back to an installed host Compiler if no `nik.yaml` exists). |
| `--test` | `false` | Include `test.build.unitPaths`, discovered test roots, and `test.dependencies`. |
| `--json` | `false` | Output machine-readable JSON. |

Resolution order and `origin` values:
1. `project` — Project `unitPaths` and `entry` directory (plus test directories with `--test`).
2. `dependency` — Offline-resolved local/cached packages from `dependencies` (`packageName` names the owning package).
3. `sdk-rtl` / `sdk-packages` — Pinned/installed Free Pascal SDK (`source/rtl` and `source/packages`), never downloading an SDK.

#### `nik inspect unit --json`

```json
{"success":true,"schemaVersion":1,"unit":"fpJson","origin":"sdk-packages","packageName":null,
 "file":"/home/runner/.nikrun/sdk/compilers/.../source/packages/fcl-json/src/fpjson.pp",
 "manifestPath":"/work/app/nik.yaml","profile":"debug",
 "uses":["contnrs","classes","SysUtils","variants"],
 "interface":{"startLine":22,"endLine":837,"source":null},
 "symbols":[]}
```

### `symbol`

Search Pascal symbols across project code, dependencies, or the pinned Free Pascal SDK (`source/rtl` and `source/packages`) without compiling, returning 1-based declaration coordinates (including `$I` include files such as RTL `datih.inc`), full Pascal signatures, and extracted PasDoc comments.

```text
nik inspect symbol <QUERY> [FLAGS]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `<QUERY>` | *(required)* | Symbol name, `TClass.Method`, `Unit.Symbol`, or `Unit.TClass.Method`. |
| `-u`, `--unit <NAME>` | *(none)* | Search only inside the named Pascal unit. |
| `-s`, `--scope <NAME>` | `project` | Search scope when no unit is specified: `project`, `deps`, `sdk`, or `all`. |
| `--exact` | `false` | Match symbol/container names exactly (case-insensitive) instead of substring matching. |
| `-n`, `--limit <COUNT>` | `25` | Maximum number of matches returned before truncating (`truncated: true`). |
| `--all-sections` | `false` | Include `implementation`-section symbols in addition to `interface` symbols. |
| `-p`, `--profile <NAME>` | `debug` | Resolve `nik.yaml` with the named profile. |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` (`nik.yml`) or project directory. |
| `--test` | `false` | Include `test.build.unitPaths` and `test.dependencies` when resolving. |
| `--json` | `false` | Output machine-readable JSON. |

- Qualified queries whose prefix resolves to a unit (such as `fpjson.TJSONObject` or `SysUtils.FormatDateTime`) automatically switch to single-unit inspection (`scope: "unit:<UnitName>"`).
- Zero matches exit with code `0` and `"matches": []`. An invalid `--scope` or an unknown explicit `--unit` exits with code `1`; an invalid `--limit` exits with code `2`, like other invalid option values.

#### `nik inspect symbol --json`

```json
{"success":true,"schemaVersion":1,"query":"FormatDateTime","scope":"sdk","exact":true,
 "limit":25,"truncated":false,"manifestPath":"/work/app/nik.yaml","profile":"debug",
 "matches":[{"name":"FormatDateTime","container":null,"unit":"SysUtils","origin":"sdk-rtl",
             "packageName":null,"kind":"function","section":"interface",
             "file":"/home/runner/.nikrun/sdk/compilers/.../source/rtl/objpas/sysutils/datih.inc",
             "line":164,"column":10,
             "signature":"function FormatDateTime(const FormatStr: string; DateTime: TDateTime; Options: TFormatDateTimeOptions = []): string;",
             "doc":null}]}
```

## `pkg`
Fetch, update, list, and inspect project dependencies declared in `nik.yaml`.

### `fetch`

Download and verify all dependencies declared across `nik.yaml` (`dependencies`, `test.dependencies`, `targets`, `profiles`) and sync `nik.lock`.

| Flag | Default | Description |
| :--- | :--- | :--- |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` or project directory. |
| `--locked` | `false` | Require `nik.lock` to be in sync without modifying it. |
| `--offline` | `false` | Verify strictly against `~/.nikrun/cache/pkg` without network access. |
| `--json` | `false` | Output machine-readable JSON (`nikrunHome`, `updatedCount`, `upToDateCount`, `compilers`). |
| `--json-stream` | `false` | Emit live NDJSON progress events on `stdout` (mutually exclusive with `--json`; see [NDJSON Progress Stream](#ndjson-progress-stream-json-stream)). |

### `update`

Upgrade locked SemVer versions in `nik.lock` to the newest compatible Git tags within `nik.yaml` constraints, move branch dependencies (`@<branch>` / `branch:`) to the current branch head, and re-check tag dependencies (`@<tag>` / `tag:`).

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `[<NAME>]` | *(all packages)* | Specific dependency alias from `nik.yaml` to upgrade. |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` or project directory. |
| `--json` | `false` | Output machine-readable JSON (`nikrunHome`, `updatedCount`, `upToDateCount`, `compilers`). |
| `--json-stream` | `false` | Emit live NDJSON progress events on `stdout` (mutually exclusive with `--json`; see [NDJSON Progress Stream](#ndjson-progress-stream-json-stream)). |

### `list`

List resolved direct and transitive dependencies, dependency scope (`build` vs. `test` when `--test` is passed), cache status (`(not cached)` / `missing`), and cache paths.

| Flag | Default | Description |
| :--- | :--- | :--- |
| `-p`, `--profile <NAME>` | `debug` | Resolve dependency graph for the named profile. |
| `--test` | `false` | Include `test.dependencies` in resolution (reported as `(test)` in text output and `"scope": "test"` in `--json`). |
| `--offline` | `false` | Resolve strictly from `~/.nikrun/cache/pkg` without network access, reporting uncached packages softly (`cached: false`) instead of failing. |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` or project directory. |
| `--json` | `false` | Output machine-readable JSON. |

#### `nik pkg list --json`

```json
{"success":true,"manifestPath":"/work/app/nik.yaml","lockPath":"/work/app/nik.lock","lockUpdated":false,
 "packages":[{"id":"https://github.com/nikrun/pascaline","name":"pascaline","kind":"git",
              "scope":"build","cached":true,"direct":true,"overriddenLocally":false,
              "url":"https://github.com/nikrun/pascaline","subpath":null,"version":"0.2.0",
              "rev":"64e347d...","integrity":"sha256-...","rootDir":"/home/runner/.nikrun/cache/pkg/..."}]}
```

When a package is not cached locally, `cached` is `false` and `rootDir` is `null`.

### `info`

Query a remote Git repository URL for SemVer tags, non-SemVer tags (`otherTags` in `--json`), `HEAD` commit hash, and a ready-to-paste `nik.yaml` dependency entry.

```text
nik pkg info <URL> [--json]
```

## `sdk`

Discover, install, update, inspect, and remove the SDK components under `~/.nikrun/sdk/`: portable Free Pascal Compilers (`compilers/`), Target Units (`targetunits/`), Cross-Tools (`crosstools/`), and Sysroots (`sysroots/`).

### `list`

Lists locally installed Compilers, Target Units, Cross-Tools, Sysroots, and Documentation components with commit hashes, per-component disk usage, and total storage (`sizeBytes` and `totalSizeBytes` in `--json`), or queries available remote builds (`--remote`, indicating installed and commit-update states). The JSON output groups them under `compilers`, `targetUnits`, `crossTools`, `sysroots`, and `docs`.

| Flag | Default | Description |
| :--- | :--- | :--- |
| `-r`, `--remote` | `false` | Query remote `index.json` instead of locally installed SDK components. |
| `-c`, `--channel <CHANNEL>` | *(all)* | Filter Compilers and Target Units by release channel (`stable`, `insider`). |
| `--version <VER>` | *(all)* | Filter by FPC version (e.g. `3.2.4`, `3.3.1`), tools version, or sysroot baseline. |
| `--os <OS>` | *(all)* | Filter by host/target OS (`win64`, `linux`, `darwin`). |
| `--arch <CPU>` | *(all)* | Filter by host/target CPU (`x86_64`, `aarch64`). |
| `--target <TRIPLET>` | *(all)* | Filter cross-compilation components by `<cpu>-<os>` triplet. |
| `--index-url <URL>` | Official `nikrun/sdk` index | Override remote `index.json` URL or local file path. |
| `--no-check` | `false` | Do not compare installed Compilers against the locally cached SDK index. |
| `--json` | `false` | Output machine-readable JSON. |

### `install`

```text
nik sdk install [<VERSION|PATH>] [FLAGS]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `[<VERSION\|PATH>]` | *(required unless `--tools` or `--sysroot`)* | Exact FPC version (e.g. `3.2.4`, `3.3.1`) or path to a local Compiler, Target Units, Cross-Tools, Sysroot, or Documentation `.zip` / directory (detected from the `kind` in its `component.json`). |
| `-f`, `--force` | `false` | Reinstall even if the matching SDK component is already installed. |
| `--skip-verify` | `false` | Skip SHA-256 checksum verification. |
| `--os <OS>` | Host OS | Target OS to use when resolving a standalone Compiler (`win64`, `linux`, `darwin`). |
| `--arch <CPU>` | Host CPU | Target CPU to use when resolving a standalone Compiler (`x86_64`, `aarch64`). |
| `--target <TRIPLET>` | *(none)* | Install Compiler plus Target Units (and Cross-Tools / Sysroot for Linux targets) for `<cpu>-<os>`. Cannot be combined with `--os`, `--arch`, `--tools`, `--sysroot`, or `--docs`. |
| `--tools <OS>` | *(none)* | Install GNU Cross-Tools for target OS (`linux`). Cannot be combined with `--target`, `--os`, `--arch`, `--sysroot`, or `--docs`. |
| `--sysroot <TRIPLET>` | *(none)* | Install Sysroot for `<cpu>-<os>` (e.g. `x86_64-linux`). Cannot be combined with `--target`, `--os`, `--arch`, `--tools`, or `--docs`. |
| `--docs` | `false` | Install Documentation for `<VERSION>`. Cannot be combined with `--target`, `--os`, `--arch`, `--tools`, or `--sysroot`. |
| `--index-url <URL>` | Official `nikrun/sdk` index | Override remote `index.json` URL or local file path. |
| `--json` | `false` | Output machine-readable JSON summary (`nikrunHome`, `compilers`, `targetUnits`, `crossTools`, `sysroots`, `docs`). |
| `--json-stream` | `false` | Emit live NDJSON progress events on `stdout` (mutually exclusive with `--json`; see [NDJSON Progress Stream](#ndjson-progress-stream-json-stream)). |

#### `nik sdk install --json`

```json
{"success":true,"nikrunHome":"/home/runner/.nikrun",
 "compilers":[{"id":"nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux","channel":"stable","fpc":{"version":"3.2.4"},
           "git":{"commit":"66940ee6"},"host":{"os":"linux","cpu":"x86_64","triplet":"x86_64-linux"},
           "crossCpus":["aarch64"],"installPath":"/home/runner/.nikrun/sdk/compilers/nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux"}],
 "targetUnits":[],"crossTools":[],"sysroots":[]}
```

When `--target`, `--tools`, or `--sysroot` (or a local component archive) is installed, the corresponding `targetUnits`, `crossTools`, and `sysroots` arrays contain the installed component entries. (The `targets` field inside a Cross-Tools entry lists its supported target triplets.)

### `update`

Compares the upstream `git.commit` of installed Compilers against remote `index.json` builds, installs newer commits, and removes superseded commit directories.

```text
nik sdk update [<VERSION>] [FLAGS]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `[<VERSION>]` | *(all installed)* | Specific installed FPC version to update. |
| `--skip-verify` | `false` | Skip SHA-256 checksum verification. |
| `--os <OS>` | *(all)* | Filter target OS (`win64`, `linux`, `darwin`). |
| `--arch <CPU>` | *(all)* | Filter target CPU (`x86_64`, `aarch64`). |
| `--index-url <URL>` | Official `nikrun/sdk` index | Override remote `index.json` URL or local file path. |
| `--json` | `false` | Output machine-readable JSON (`nikrunHome`, `updatedCount`, `upToDateCount`, `compilers`). |
| `--json-stream` | `false` | Emit live NDJSON progress events on `stdout` (mutually exclusive with `--json`; see [NDJSON Progress Stream](#ndjson-progress-stream-json-stream)). |

### `info` & `uninstall`

`info` inspects verified toolchain paths, health status, and disk usage (`sizeBytes` in `--json`); `uninstall` removes an installed Compiler, Target Units (`--target`), Cross-Tools (`--tools`), Sysroot (`--sysroot`), or Documentation (`--docs`) from `~/.nikrun/sdk/`.

```text
nik sdk info <VERSION> [--os <OS>] [--arch <CPU>] [--json]
nik sdk uninstall <VERSION> [--os <OS>] [--arch <CPU>] [--target <TRIPLET>] [--json]
nik sdk uninstall <VERSION> --docs [--json]
nik sdk uninstall --tools <OS> [--os <OS>] [--arch <CPU>] [--json]
nik sdk uninstall --sysroot <TRIPLET> [--json]
```

## `self`

Manage the standalone `nik` CLI installation itself in user scope (`~/.nikrun/bin`), unified across WinGet (`Nikrun.Cli`), `install.ps1` / `install.sh`, and manual `.zip` archives (see [Installation](/docs/installation)).

```text
nik self install [--bin-only] [-q|--quiet] [--json]
nik self update [-c|--channel <stable|insider>] [-v|--version <VER|TAG>] [--check] [--base-url <URL>] [-q|--quiet] [--json]
nik self uninstall [--purge | --keep-data] [-q|--quiet] [--json]
```

| Subcommand | Description |
| :--- | :--- |
| `install` | Copies the running `nik` binary into `~/.nikrun/bin` and registers user `PATH` (plus Windows *Installed Apps* in `HKCU`), unless `--bin-only` is passed. |
| `update` | Checks (`--check`) or downloads, SHA-256-verifies, and updates `nik` in place from the release channel index (`stable` or `insider`). |
| `uninstall` | Removes `~/.nikrun/bin/nik` and cleans up `PATH` / Windows Registry entries (`--purge` also deletes `~/.nikrun/sdk`, caches, and config; `--keep-data` keeps them without prompting). |

## `lsp`

Start the built-in Free Pascal Language Server (LSP 3.17).

```text
nik lsp [FLAGS]
```

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--stdio` | `true` | Communicate over standard input/output (`Content-Length` framed JSON-RPC 2.0). |
| `--socket <PORT>` | — | Listen for a single LSP client connection on `127.0.0.1:<PORT>`. |
| `-p`, `--profile <NAME>` | `debug` | Resolve `nik.yaml` using the named profile. |
| `-m`, `--manifest <PATH>` | *(workspace folder)* | Explicit path to `nik.yaml` or project directory. Without it, `nik lsp` uses the `nik.yaml` in the workspace folder the editor opened; see [Editor Integration](#editor-integration). |
| `--log-file <PATH>` | — | Append JSON-RPC and server diagnostic logs to `<PATH>`. |
| `--no-project-check` | `false` | Do not check the whole project (entry, or the test runner of a package) after a file is saved; see [Project Check on Save](#project-check-on-save). |

`nik lsp` provides project-aware Free Pascal & Object Pascal intelligence:

- **Live Compiler Diagnostics:** Runs `ppc* -Cn` asynchronously in the background (with 250 ms debouncing) against unsaved editor buffers using an isolated overlay directory (`.nik/cache/<sdkId>/<profile>/lsp-build/overlay`), plus validation diagnostics on `nik.yaml`.
- **Project Check on Save:** After each save, checks the whole project as `nik build` compiles it, so errors also show up in files that no open file reaches.
- **`Go to Definition` & `Go to Declaration`:** Jumps between `interface` declarations and `implementation` bodies across project units, cached packages in `~/.nikrun/cache/pkg/`, and bundled Compiler sources.
- **`Document Symbols` & `Workspace Symbols`:** Hierarchical symbols for units, classes, records, interfaces, methods, properties, constants, and routines.
- **`Hover`, `Completion` & `Signature Help`:** Formatted declarations with PasDoc, Free Pascal compiler directive hover (`{$...}` / `(*$...*)`, including short switches, `{$mode}`, and `{$modeswitch}` with toggle state and matching `nik.yaml` setting), and context-aware completion that respects `defines`, `mode`, `modeSwitches`, and `includePaths` (plus `nik.yaml` completion and hover including `windows`, `windows.info`, and `windows.manifest` sections).
- **`Semantic Tokens` & `Diagnostic Tags`:** AST-backed LSP 3.17 `textDocument/semanticTokens/full` (with `workspace/semanticTokens/refresh`) for namespaces, types, classes, records/structs, interfaces, enums, enum members, generic type parameters, parameters, variables, properties, routines, and non-control-flow Pascal keywords (`end`, `of`, `helper for`, `reference to`, variant-record `case`/`of`) with modifiers (`declaration`, `readonly`, `static`, `deprecated`, `defaultLibrary`), plus mapping FPC `deprecated` and unused/unreachable diagnostics to LSP `DiagnosticTag`.
- **`Inactive Conditional Compilation Regions` (`nikrun/inactiveRegions`):** Publishes inactive `{$IFDEF}`, `{$IF}`, and `{$ELSE}` ranges resolved for the active `nik.yaml` profile and defines via the `nikrun/inactiveRegions` notification.
- **`Inlay Hints` (`textDocument/inlayHint`):** Viewport-scoped call-site parameter names and `var`/`out`/`constref` pass-mode hints, closing `{$ENDIF}` and long procedure, method, control-flow (`if`/`while`/`for`/`case`/`try`/`with`), and `class`/`record` `end;` hints, enum ordinal values, untyped `const` literal types, and `nik.yaml` compiler/`nik.lock`/local-path hints (configured via `initializationOptions.inlayHints` and updated live via `workspace/didChangeConfiguration` and `workspace/inlayHint/refresh`).
- **Non-Blocking Manifest & Lockfile Sync:** Reloads search paths and compiler flags whenever `nik.yaml` or `nik.lock` changes, resolving cached dependencies without background downloads.

### Project Check on Save

An open file is checked on its own, together with the units it uses. A unit that only the entry reaches, or a unit that uses the one you just changed, is not part of that check. So whenever a Pascal file or `nik.yaml` is saved, `nik lsp` also checks the whole project:

- **What:** the `entry` of `nik.yaml` with the compiler arguments of the active profile, exactly as `nik build` passes them, but without linking (`-Cn`). A `package` has no entry; its project check compiles the test runner that [`nik test`](/docs/testing) builds from the discovered test units. A package without tests has no project check.
- **Where:** in the cache of the editor checks (`.nik/cache/<sdkId>/<profile>/lsp-build`, for a package `lsp-test` with project-check units in `project/` and the runner sources in `runner/`). It never writes into the cache or the output directory of `nik build` and `nik test`, so a build running at the same time is not affected. Unsaved editor buffers are compiled from `overlay/`, like the checks of the open files.
- **When:** after the checks of the open files. Only one compiler runs at a time. A save or an edit while the project check runs stops it, and it runs again once the changed file has been checked; several saves in a row lead to a single run.
- **Which diagnostics are shown:** for a file open in the editor, its own check wins, because it sees the unsaved text. For every other file, `nik lsp` shows the errors of the project check together with those that checks of open files found there, each one once. Each check replaces only what it reported itself, so a fixed file is cleared by the next project check.

Turn it off with `nik lsp --no-project-check` (in VS Code: `"nikrun.lsp.checkProjectOnSave": false`). When the project has nothing to compile (no existing `entry`, a package without tests), the server logs the reason once.

### Generated Unit `nikmanifest`

The unit [`nikmanifest`](/docs/reference/manifest#generated-unit-nikmanifest) that `nik build` generates from `nik.yaml` is generated by `nik lsp` as well (into `.nik/cache/<sdkId>/<profile>/lsp-build/gen/`, without the Windows resource), so `uses nikmanifest;` and its constants such as `ProjectVersion` resolve in the editor without building first.

### Test Context

A document whose file name matches the [test convention](/docs/testing#test-unit-convention) (`*_test.pas`, `*.test.pas`, and so on) is analyzed in a separate **test context**: the base project plus `test.build` `unitPaths` and `defines` and `test.dependencies`, cached in `.nik/cache/<sdkId>/<profile>/lsp-test`. All other documents keep the main context, so production code can never depend on test units.

### Editor Integration

For Visual Studio Code, install the [VS Code Extension](/docs/vscode), which launches `nik lsp` automatically. Any other editor with an LSP client (Neovim, Helix, Zed, Sublime Text, Emacs) can launch `nik lsp` directly over `stdio` or TCP:

```bash
# Standard input/output (default)
nik lsp --stdio --profile debug

# TCP socket on 127.0.0.1:<port> with protocol trace logging
nik lsp --socket 10090 --log-file .nik/lsp.log
```

Set the workspace root to the directory containing `nik.yaml`. `nik lsp` takes the project from `--manifest` or from the `nik.yaml` in the workspace folder the editor sends (`workspaceFolders`, `rootUri`), never from a parent folder or its own working directory; without a `nik.yaml` there, it runs without a project. Most clients find that folder through a root marker, for example `root_markers = { 'nik.yaml' }` in Neovim or `roots = ["nik.yaml"]` in Helix.

## `dap`

Start the built-in Free Pascal Debug Adapter (DAP) for interactive source-level debugging across Windows, Linux, and macOS (`x86_64` & `aarch64`).

```text
nik dap [FLAGS]
```

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--stdio` | `true` | Communicate over standard input/output (`Content-Length` framed DAP JSON). |
| `--socket <PORT>` | — | Listen for a single DAP client connection on `127.0.0.1:<PORT>`. |
| `-p`, `--profile <NAME>` | `debug` | Default `nik.yaml` profile used to resolve search paths and the output binary when omitted from the DAP `launch` request. |
| `-m`, `--manifest <PATH>` | *(cwd / program)* | Explicit path to `nik.yaml` or project directory. |
| `--log-file <PATH>` | — | Append DAP messages and debugger backend trace logs to `<PATH>`. |

Editors such as [Nikrun for VS Code](/docs/vscode#debugging) compile the project with `nik build` (or `nik test --no-run` when debugging tests) and launch `nik dap` automatically on `F5`. Ensure your profile uses DWARF debug info (`debugInfo: dwarf2`, `dwarf3`, or `external`; enabled by default in the `debug` profile).

## `mcp`

Start the built-in Model Context Protocol (MCP) server for AI coding agents.

```text
nik mcp [FLAGS]
```

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--stdio` | `true` | Communicate over standard input/output (newline-delimited JSON-RPC 2.0). |
| `--socket <PORT>` | — | Listen for a single MCP client connection on `127.0.0.1:<PORT>`. |
| `-p`, `--profile <NAME>` | `debug` | Resolve `nik.yaml` using the named profile. |
| `-m`, `--manifest <PATH>` | *(cwd)* | Explicit path to `nik.yaml` or project directory. |
| `--log-file <PATH>` | — | Append MCP JSON-RPC and server trace logs to `<PATH>`. |

See [AI Agents — MCP Server (`nik mcp`)](/docs/ai-agents#mcp-server-nik-mcp) for client configuration and the full list of exposed tools (`project_overview`, `manifest_schema`, `inspect_outline`, `inspect_unit`, `lookup_symbol`, `check_project`).

## `export`

Export static integration files generated from `nik`'s command tree and manifest table directly to `stdout` in their native target formats.

### `completion`

Generate a static shell tab-completion script for `bash`, `zsh`, `fish`, or `powershell` (`pwsh`).

```text
nik export completion <SHELL>
```

```bash
# Bash
source <(nik export completion bash)

# Zsh
nik export completion zsh > "${fpath[1]}/_nik"

# Fish
nik export completion fish > ~/.config/fish/completions/nik.fish

# PowerShell
nik export completion powershell | Out-String | Invoke-Expression
```

### `manifest-schema`

Output the canonical Draft-07 JSON Schema document (`https://nikrun.dev/schemas/nik-v1.schema.json`) for `nik.yaml` directly to `stdout`, suitable for editors running `yaml-language-server` or standalone schema validation.

```text
nik export manifest-schema
```

```bash
nik export manifest-schema > nik-v1.schema.json
```

## `help`

Display help for any command or built-in reference topic (`manifest` / `nik.yaml`).

```text
nik help [<COMMAND|TOPIC>...] [--json]
```

| Invocation | Description |
| :--- | :--- |
| `nik help [<COMMAND>...]` | Show command usage, flags, and examples (or export declarative command metadata as JSON with `--json`). |
| `nik help manifest [<SECTION>]` | Print the built-in `nik.yaml` reference (keys, types, defaults, compiler flag mappings, additive list keys, package restrictions, and enum values), optionally filtered to one section (`root`, `artifact`, `toolchain`, `build`, `warnings`, `dependencies`, `test`, `targets`, `profiles`, `overlay`, `windows`, `windows.info`, `windows.manifest`). Alias: `nik help nik.yaml [<SECTION>]`. |
| `nik help manifest [<SECTION>] --json` | Emit the `nik.yaml` reference table as structured JSON. |

#### `nik help manifest build --json`

```json
{"success":true,"schemaVersion":1,
 "sections":[{"name":"build","description":"Compiler dialect, search paths, defines, checks, warnings and optimization",
              "keys":[{"name":"mode","kind":"enum","type":"enum","summary":"Syntax dialect (`-M`).",
                       "default":"objfpc","fpcFlag":"-M<mode>","additive":false,
                       "values":[{"value":"objfpc","description":"Modern Object Pascal with OOP/class semantics (recommended)."},
                                 {"value":"fpc","description":"Classic Free Pascal dialect."}]}]}]}
```

Unknown section names fail with exit code `1` (and structured JSON on `stdout` with `--json`).

## NDJSON Progress Stream (`--json-stream`)

Long-running toolchain and package commands (`nik sdk install`, `nik sdk update`, `nik pkg fetch`, and `nik pkg update`) accept `--json-stream` to emit newline-delimited JSON (NDJSON) progress events on `stdout`, flushed immediately line by line without unformatted text output. (`nik test --json-stream` uses its dedicated test-runner event format described under [`nik test --json-stream`](#nik-test-json-stream).)

- **Mutually exclusive with `--json`:** Passing both `--json` and `--json-stream` fails with exit code `2` and emits `{"success":false,"exitCode":2,"error":"Options --json and --json-stream cannot be combined."}` on `stdout`.

| Event | Fields | Description |
| :--- | :--- | :--- |
| `step` | `phase`, `message` | Phase transition (`general`, `index`, `resolve`, `fetch`, `download`, `verify`, `extract`, `configure`, `cleanup`). |
| `progress` | `phase`, `title`, `bytesRead`, `totalBytes`, `percent` | Throttled transfer progress (emits the initial update, percentage changes, updates spaced by at least 100 ms, and the final `100%`; `percent` is `null` when `totalBytes <= 0`). |
| `log` | `level`, `message` | Informational note (`"info"`) or warning (`"warn"`) emitted during the operation. |
| `done` | `success`, … | Terminal success event (`success: true`) carrying the same result fields as `--json` for that command (`nikrunHome`, `compilers`, `targetUnits`, `crossTools`, `sysroots` for `sdk install`; `nikrunHome`, `updatedCount`, `upToDateCount`, `compilers` for `sdk update`; `manifestPath`, `lockPath`, `lockUpdated`, `packages` for `pkg fetch` / `pkg update`). |
| `error` | `success`, `exitCode`, `error` | Terminal failure event (`success: false`) with exit status and error message. |

```text
{"event":"step","phase":"index","message":"Fetching SDK index..."}
{"event":"step","phase":"download","message":"Downloading nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux.zip..."}
{"event":"progress","phase":"download","title":"Downloading","bytesRead":5242880,"totalBytes":41943040,"percent":13}
{"event":"log","level":"info","message":"Verified SHA-256 checksum."}
{"event":"done","success":true,"nikrunHome":"/home/runner/.nikrun","compilers":[...],"targetUnits":[],"crossTools":[],"sysroots":[]}
```

## Exit Codes

| Exit Code | Meaning |
| :---: | :--- |
| `0` | Command succeeded. |
| `1` | Command, validation, or compilation failed (for `nik test`: a test failed or leaked memory). |
| `2` | Usage error (for example, invalid flags or combining `--json` with `--json-stream`). |
| `> 1` | Underlying compiler process exit status or signal termination (`128 + signal`). |
