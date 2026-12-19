# Quickstart

Go from zero to a compiled native Free Pascal & Object Pascal executable in a few commands.

## 1. Install the CLI

Install the standalone `nik` CLI into your user directory (`~/.nikrun`), with no administrator or root privileges:

::: code-group

```powershell [Windows]
winget install Nikrun.Cli
# or with the install script:
irm https://nikrun.dev/install.ps1 | iex
```

```bash [Linux]
curl -fsSL https://nikrun.dev/install.sh | bash
```

```bash [macOS]
curl -fsSL https://nikrun.dev/install.sh | bash
```

:::

Open a new terminal if `nik` is not yet on your `PATH`. [Installation](/docs/installation) covers the Insider channel, version pinning, manual download, and uninstalling.

## 2. Install a Compiler

Download and verify Compiler 3.2.4 in `~/.nikrun/sdk/compilers/`:

```bash
nik sdk install 3.2.4
```

This step is optional. If you skip it, `nik build` automatically downloads and SHA-256-verifies the Compiler version pinned in `nik.yaml`. Installing a Compiler upfront makes `nik init` pick that version by default. You can install trunk 3.3.1 alongside it with `nik sdk install 3.3.1`.

## 3. Initialize a Project

Scaffold a new program project in its own folder:

```bash
nik init hello-nikrun
cd hello-nikrun
```

`nik init` creates a clean project layout:

```text
hello-nikrun/
├── .gitignore       # Ignores .nik/
├── nik.yaml         # Project Manifest
└── src/
    └── main.pas     # Entry program source
```

Generated `nik.yaml`:

```yaml
schemaVersion: 1

program:
  name: hello-nikrun
  version: 0.1.0
  entry: src/main.pas

  toolchain:
    fpc: 3.2.4

  build:
    mode: objfpc
    longStrings: true
    unitPaths: [src]
```

## 4. Build and Run the Project

Compile using the default `debug` profile:

```bash
nik build
```

Compile an optimized `release` binary (smart-linked and stripped):

```bash
nik build -p release
```

Compiler intermediates go to the build cache in `.nik/cache/`, and the executable is written to `.nik/bin/`:

::: code-group

```powershell [Windows]
.\.nik\bin\hello-nikrun.exe
```

```bash [Linux]
./.nik/bin/hello-nikrun
```

```bash [macOS]
./.nik/bin/hello-nikrun
```

:::

To build and start the program in one step, use `nik run` (arguments for your program go after `--`). It also runs a single Pascal file or a web URL, see [Running](/docs/running):

```bash
nik run
```

## 5. Test the Project

Add a test unit next to the code it tests. Its file name ends in `.test.pas`:

```pascal
// src/main.test.pas
unit main.test;
{$mode objfpc}{$H+}
interface
uses fpcunit, testregistry;

type
  TSmokeTests = class(TTestCase)
  published
    procedure TestMath;
  end;

implementation

procedure TSmokeTests.TestMath;
begin
  AssertEquals(4, 2 + 2);
end;

initialization
  RegisterTest(TSmokeTests);
end.
```

Run it:

```bash
nik test
```

`nik` finds the test unit, generates a runner, and reports the results. See [Testing](/docs/testing).

## 6. Use a Package

Add a dependency to `nik.yaml`. This example uses a package from GitHub:

```yaml
dependencies:
  lsp-protocol: https://github.com/nikrun/lsp-protocol@^0.2.0
```

The next `nik build` fetches it and writes `nik.lock`. Commit both files. See [Packages](/docs/packages).

## 7. Open in VS Code

Install the official [Nikrun extension](https://marketplace.visualstudio.com/items?itemName=nikrun.nikrun) and open the project folder:

```bash
code --install-extension nikrun.nikrun
code .
```

The extension reads `nik.yaml` and gives you diagnostics, code navigation, debugging with `F5`, and a Test Explorer. See [VS Code](/docs/vscode).

## Next Steps

- [Project](/docs/projects): profiles, targets, and the rest of `nik.yaml`.
- [Packages](/docs/packages): version constraints and the lockfile.
- [Cross-Compiling](/docs/cross-compiling): build for another CPU or operating system.
- [CI/CD](/docs/ci): run the same commands on GitHub or GitLab.