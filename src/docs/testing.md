# Testing

`nik test` discovers, compiles, and runs [fpcunit](https://wiki.freepascal.org/fpcunit) test units of your project. There is exactly one mode: **auto-discovery**. You write test units, `nik` finds them, generates a test runner, compiles it with the project's pinned Free Pascal Compiler, and reports the results—no hand-written runner program and no `test.entry` in `nik.yaml`.

```bash
nik test                         # Discover, build, and run all tests (default 'debug' profile)
nik test --list                  # List discovered tests without compiling
nik test nik.pkg.semver.test     # Run only the tests of one unit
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

## Listing Tests

`nik test --list` statically scans test units and prints the discovered tests without compiling—no installed Compiler required. With `--json`, it returns each test's `id`, `unit`, `class`, `method`, plus `file` and `line` of the method implementation.

```bash
nik test --list --json
```

## Machine-Readable Output

| Flag | Output |
| :--- | :--- |
| `--json` | One structured JSON report on `stdout` (summary, per-test status, failures, leaks, build diagnostics). |
| `--json-stream` | NDJSON events on `stdout` while tests run (`build`, `start`, `output`, `pass`, `fail`, `ignore`, `summary`). Designed for IDE integration. |

Preflight errors are emitted as JSON on `stdout` with an empty `stderr`. See the [CLI reference](/docs/reference/cli#test) for the full schemas and [CI/CD](/docs/ci#testing-in-ci) and [AI Agents](/docs/ai-agents#testing-json-output) for pipeline and automation usage.

## VS Code Test Explorer

The Nikrun extension builds the native **Test Explorer** tree from `nik test --list --json` and runs tests with `nik test --json-stream`, so results, failure locations, and captured output appear live in the editor. Use `nik: test` (task group **Test**) or the `Nikrun: Run Tests` commands. See [VS Code Extension](/docs/vscode#testing).

<NikDocMedia id="vscode-testing" />
