# Quickstart

Go from zero to a compiled native Free Pascal & Object Pascal executable in a few commands.

## 1. Install the `nik` CLI

Install the standalone `nik` CLI strictly into your user directory (`~/.nikrun`) with no administrator or `root` privileges:

::: code-group

```powershell [Windows]
winget install Nikrun.Cli
# or via PowerShell bootstrap script:
irm https://nikrun.dev/install.ps1 | iex
```

```bash [Linux]
curl -fsSL https://nikrun.dev/install.sh | bash
```

```bash [macOS]
curl -fsSL https://nikrun.dev/install.sh | bash
```

:::

*(Open a new terminal session if `nik` is not yet on your session `PATH`. See [Installation](/docs/installation) for WinGet, `insider` pre-release channels, version pinning, manual `.zip` archives, and uninstallation.)*

## 2. Install a Free Pascal Compiler

Download and verify Free Pascal `3.2.4` into `~/.nikrun/sdk/compilers/`:

```bash
nik sdk install 3.2.4
```

*(Optional: if you skip this step, `nik build` automatically downloads and SHA-256-verifies the Free Pascal Compiler version pinned in `nik.yaml`. Installing a Compiler upfront ensures `nik init` picks that version by default—and lets you install trunk `3.3.1` alongside it via `nik sdk install 3.3.1`.)*

## 3. Initialize a Project

Scaffold a new executable project directory:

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

## 4. Build the Project

Compile using the default `debug` profile:

```bash
nik build
```

Compile an optimized `release` binary (smart-linked and stripped):

```bash
nik build -p release
```

Intermediate `.ppu` and `.o` files are isolated in `.nik/cache/`, and the compiled executable is written to `.nik/bin/`:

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

## 5. Open in VS Code

Install the official **[Nikrun — Free Pascal & Object Pascal](https://marketplace.visualstudio.com/items?itemName=nikrun.nikrun)** (`nikrun.nikrun`) extension from the Visual Studio Marketplace and open the project folder:

```bash
code --install-extension nikrun.nikrun
code .
```

`nik lsp` starts automatically using `nik.yaml`—giving you live compiler diagnostics, RTL code navigation, zero-config `F5` debugging, a Test Explorer with code coverage, and Language Status switchers for compiler versions and profiles with zero extra configuration. See [VS Code Extension](/docs/vscode) for details.
