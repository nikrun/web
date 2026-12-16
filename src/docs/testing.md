# Testing

`nik test` discovers, compiles, and runs [fpcunit](https://wiki.freepascal.org/fpcunit) test units of your project. There is exactly one mode: **auto-discovery**. You write test units, `nik` finds them, generates a test runner, compiles it with the project's pinned Free Pascal Compiler, and reports the results—no hand-written runner program and no `test.entry` in `nik.yaml`.

```bash
nik test                                  # Discover, build, and run all tests (default 'debug' profile)
nik test --list                           # List discovered tests without compiling
nik test nik.pkg.semver.test              # Run only the tests of one unit
nik test --coverage                       # Run tests with statement, branch & declaration coverage
nik test --coverage-lcov coverage.lcov    # Export an LCOV tracefile (implies --coverage)
```

## Test Unit Convention

A **test unit** is a Free Pascal unit whose file name ends in one of:

`_test.pas`, `_test.pp`, `.test.pas`, `.test.pp` (case-insensitive)

The unit name must equal the file name without extension (`nik.pkg.semver.test.pas` declares `unit nik.pkg.semver.test;`). Test units live **next to the unit they test**; there is no special `tests/` directory.

```text
my-app/
├── nik.yaml
└── src/
    ├── main.pas
    ├── nik.pkg.semver.pas
    └── nik.pkg.semver.test.pas
```

`nik test` scans the directory of `entry` plus all resolved `build.unitPaths` and `test.build.unitPaths` (non-recursive, mirroring `-Fu` semantics) inside the project directory. For `package` manifests without `entry`, only the resolved `unitPaths` are scanned. `.nik/`, `.git/`, `node_modules/`, and dependency paths are always excluded.

> [!NOTE]
> `nik build` never compiles test units because `entry` does not reach them via `uses`. Two test files with the same unit name in different directories are an error; both paths are reported.

## Writing Tests

Each test unit registers its classes itself in `initialization` via `RegisterTest`:

```pascal
unit nik.pkg.semver.test;
{$mode objfpc}{$H+}
interface
uses fpcunit, testregistry, nik.pkg.semver;

type
  TSemVerTests = class(TTestCase)
  published
    procedure TestParsesLeadingV;
  end;

implementation

procedure TSemVerTests.TestParsesLeadingV;
var V: TSemVer;
begin
  AssertTrue(TryParseSemVer('v1.2.3', V));
  AssertEquals('1.2.3', FormatSemVer(V));
end;

initialization
  RegisterTest(TSemVerTests);
end.
```

A test unit that declares `TTestCase` descendants but never calls `RegisterTest` produces a **warning** (`warnings[]` in JSON output).

A **test id** is `<unit>.<Class>.<Method>`, for example `nik.pkg.semver.test.TSemVerTests.TestParsesLeadingV`.

## The `test:` Overlay

The optional `test:` section only configures **how tests are built**. It supports `build`, `dependencies`, and `toolchain`; it has no `entry` or `output`.

```yaml
program:
  name: my-app
  entry: src/main.pas
  toolchain:
    fpc: "3.2.4"

test:
  build:
    unitPaths: [src]
    defines: [UNIT_TESTING]
  dependencies:
    fpcunit-helpers: https://github.com/example/fpcunit-helpers@^1.0.0
```

| Key | Description |
| :--- | :--- |
| `test.build` | Merged over `build` for the test runner only (extra `unitPaths`, `defines`, and so on). Tests are compiled with `heaptrc: true` and `assertions: true` by default. |
| `test.dependencies` | Additional dependencies that exist only for tests. They are never resolved for `nik build`. |
| `test.toolchain` | Optional compiler override for tests. |

See [Manifest & Lockfile](/docs/reference/manifest) for the full schema.

## Filtering

Pass one or more filters to run a subset. Filters match test ids case-insensitively:

- `*` is a wildcard.
- A filter without `*` matches as a prefix at a `.` boundary: a unit (`nik.pkg.semver.test`), a class (`nik.pkg.semver.test.TSemVerTests`), or a full test id.
- Multiple filters are OR-ed.

```bash
nik test nik.pkg.semver.test.TSemVerTests
nik test "*.TestParses*" nik.lock.test
```

## Memory Leaks (`heaptrc`)

Test builds enable Free Pascal's `heaptrc` unit. When the run finishes, `nik` evaluates the report; any `N unfreed memory blocks` with `N > 0` **fails the run** (exit code `1`), and the count is reported in `leaks.unfreedBlocks` of the JSON output.

To opt out, set `test.build.heaptrc: false` in `nik.yaml`.

## Code Coverage

Pass `--coverage` (or `--coverage-lcov <path>`, which implies `--coverage`) to measure statement, branch, and declaration coverage across your project's production units—even though Free Pascal itself has no built-in coverage flag in the compiler:

```bash
nik test --coverage                                    # Print human coverage summary after the run
nik test --coverage nik.pkg.semver.test                # Measure coverage produced by a single test unit
nik test --coverage-lcov coverage/lcov.info --locked   # Write an LCOV tracefile for CI & reporting tools
nik test --coverage --json                             # Emit full per-file & per-test coverage JSON
```

### How Zero-Pollution Coverage Works

`nik test --coverage` never modifies your workspace source files and never pollutes your regular `nik build` or `nik test` unit caches:

1. **Profile-aware AST & token analysis:** Before compiling the runner, `nik` parses your project's production Pascal units (excluding `*.test.pas`, `*.testkit.pas`, top-level `vendor/`, external `~/.nikrun/cache/pkg/` dependencies, inactive `{$IFDEF}` blocks for the active `nik.yaml` profile, and `asm`/`pure` routines) and assigns probe IDs to every procedure/method, statement, and branch (`if`/`else` including synthetic implicit `else` paths, `case` arms, and loop bodies).
2. **Line-preserving cache overlay:** `nik` writes instrumented copies into `.nik/cache/<sdkId>/<profile>/cli-test-cov/overlay/` only when a unit's content actually changes, preserving 1:1 line numbers and compiled `.ppu` timestamps while syncing sidecar resource files (`.res`, `.rc`, `.lfm`, `.dfm`, `.lrs`, `.or`). Any compiler diagnostics are mapped back to your real workspace files.
3. **Zero-leak in-memory counters & per-test attribution:** During execution, lightweight `Int64` array counters track both total hits and sparse per-test hit deltas, flushing the report and freeing all internal buffers before `heaptrc` finalizes (`0 unfreed memory blocks`).

See [Code Coverage & Inline Execution Counts](/docs/vscode#code-coverage-inline-execution-counts) for inspecting coverage percentages, per-test filtering, and inline hit counts in VS Code.

## Listing Tests

`nik test --list` statically scans test units and prints the discovered tests without compiling—no installed Compiler required. With `--json`, it returns each test's `id`, `unit`, `class`, `method`, method `file` and `line` (plus `declLine` when different), and `unitFile`, `unitLine`, and `classLine` for attaching IDE gutter actions at every hierarchy level.

```bash
nik test --list --json
```

## Machine-Readable Output

| Flag | Output |
| :--- | :--- |
| `--json` | One structured JSON report on `stdout` (summary, per-test status, failures with `expected`/`actual` comparison values and symbolized `stackTrace`, `heaptrc` leaks, build diagnostics, and optional `coverage`). |
| `--json-stream` | NDJSON events on `stdout` while tests run (`build`, `start`, `output`, `pass`, `fail`, `ignore`, optional `coverage`, `summary`). Designed for IDE integration. |

Preflight errors are emitted as JSON on `stdout` with an empty `stderr`. See the [CLI reference](/docs/reference/cli#test) for the full schemas and [CI/CD](/docs/ci#testing-in-ci) and [AI Agents](/docs/ai-agents#testing-json-output) for pipeline and automation usage.

## VS Code Test Explorer

The Nikrun extension builds the native **Test Explorer** tree from `nik test --list --json` and runs tests with `nik test --json-stream`, so results, Expected/Actual diffs, stack traces, and captured output appear live in the editor. Use `nik: test` (task group **Test**) or the `Nikrun: Run Tests` commands. See [VS Code Extension](/docs/vscode#testing) for debugging tests, [Continuous Run](/docs/vscode#continuous-run-watch-mode) watch mode, and [Code Coverage](/docs/vscode#code-coverage-inline-execution-counts) in VS Code.

<NikDocMedia id="vscode-testing" />
