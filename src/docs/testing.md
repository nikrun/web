# Testing

After this page you can write [fpcunit](https://wiki.freepascal.org/fpcunit) tests for your project, run all or some of them with `nik test`, and measure code coverage. You only write test units. `nik` finds them, generates the test runner, compiles it with the project's Compiler, and reports the results.

```bash
nik test                                  # Discover, build, and run all tests (default 'debug' profile)
nik test --list                           # List discovered tests without compiling
nik test nik.pkg.semver.test              # Run only the tests of one unit
nik test --coverage                       # Run tests with statement, branch, and declaration coverage
nik test --coverage-lcov coverage.lcov    # Export an LCOV tracefile (implies --coverage)
```

## Test Unit Convention

A test unit is a Free Pascal unit whose file name ends in `_test.pas`, `_test.pp`, `.test.pas`, or `.test.pp` (case-insensitive). The unit name must match the file name without extension: `nik.pkg.semver.test.pas` declares `unit nik.pkg.semver.test;`.

Put test units next to the unit they test. There is no special `tests/` directory:

```text
my-app/
├── nik.yaml
└── src/
    ├── main.pas
    ├── nik.pkg.semver.pas
    └── nik.pkg.semver.test.pas
```

`nik test` scans the folder of `entry` and the folders listed in `build.unitPaths` and `test.build.unitPaths` inside the project. The scan is not recursive: to search a whole tree, list it as a [pattern](/docs/reference/manifest#search-path-patterns) such as `tests/**`. For a `package` without `entry`, only the unit paths are scanned. Dependencies and the folders `.nik`, `.git`, and `node_modules` are always skipped.

> [!NOTE]
> `nik build` never compiles test units, because `entry` does not reach them. Two test units with the same name in different folders are an error, and both paths are reported.

## Writing Tests

Each test unit registers its classes in the `initialization` section with `RegisterTest`:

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

If a test unit declares test classes but never calls `RegisterTest`, `nik` reports a warning.

Every test has an id of the form `<unit>.<Class>.<Method>`, for example `nik.pkg.semver.test.TSemVerTests.TestParsesLeadingV`. You use ids to filter tests.

## Configuring the Test Build

The optional `test:` section in `nik.yaml` only changes how tests are built. It supports `build`, `dependencies`, and `toolchain`, but has no `entry` or `output`.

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
| `test.build` | Merged over `build` for the test runner only, for example extra `unitPaths` or `defines`. Tests are compiled with `heaptrc: true` and `assertions: true` by default. |
| `test.dependencies` | Dependencies that exist only for tests. They are never resolved for `nik build`. |
| `test.toolchain` | Optional Compiler override for tests. |

See [Manifest Reference](/docs/reference/manifest) for the full schema.

## Running a Subset

Pass one or more filters to run only some tests. Filters match test ids case-insensitively:

- `*` is a wildcard.
- A filter without `*` matches a unit, a class, or a full test id, always at a `.` boundary.
- Several filters are combined with OR.

```bash
nik test nik.pkg.semver.test.TSemVerTests
nik test "*.TestParses*" nik.lock.test
```

To see which tests exist without compiling anything, use `--list`. It needs no installed Compiler:

```bash
nik test --list
```

## Memory Leaks

Test builds check for memory leaks with the `heaptrc` unit of Free Pascal. If a run leaves unfreed memory blocks behind, the run fails with exit code `1`.

To opt out, set `test.build.heaptrc: false` in `nik.yaml`.

## Code Coverage

Add `--coverage` to measure statement, branch, and declaration coverage of your project's own units. Free Pascal has no coverage flag of its own, so `nik` instruments copies of your units in the build cache. Your source files are never modified, and regular `nik build` and `nik test` runs are not affected. Test units, `vendor/` code, and dependencies are not measured.

If `nik` cannot read a unit to its end, it prints a warning with the file, line, and reason. The coverage of that unit is then missing or incomplete.

`--coverage-lcov <path>` writes an LCOV tracefile for reporting tools and implies `--coverage`:

```bash
nik test --coverage                                    # Print a coverage summary after the run
nik test --coverage nik.pkg.semver.test                # Measure what a single test unit covers
nik test --coverage-lcov coverage/lcov.info --locked   # Write an LCOV tracefile for CI
nik test --coverage --json                             # Emit per-file and per-test coverage as JSON
```

To inspect coverage percentages and hit counts inline in your editor, see [VS Code](/docs/vscode#code-coverage-inline-execution-counts).

## Machine-Readable Output

Use `--json` for one structured report after the run, or `--json-stream` for events while tests run. Both also work with `--list`. The schemas are documented in the [CLI Reference](/docs/reference/cli#test). For pipelines, see [Testing in CI](/docs/ci#testing-in-ci). For automation, see [AI Agents](/docs/ai-agents#testing-json-output).

## Tests in VS Code

The VS Code extension shows your tests in the VS Code Test Explorer. You can run and debug them, watch results live, and view coverage. See [VS Code](/docs/vscode#testing).

<NikDocMedia id="vscode-testing" />

## Next Steps

- [Cross-Compiling](./cross-compiling): build for another operating system or CPU.
- [CI/CD](./ci): run your tests on every push.
- [VS Code](./vscode): run and debug tests in the editor.
