# Installation

Install the standalone `nik` CLI with WinGet or from the terminal. Everything runs in user scope, needs no administrator or root privileges, and never changes system-wide Free Pascal configuration. This page covers three parts: the CLI, the VS Code extension, and AI agents. Each part explains installation and, where it applies, update and uninstall.

<NikDocMedia id="isolation" />

Releases of the CLI and the VS Code extension come in two channels:

- **stable** (default): regular versioned releases for everyday use.
- **insider**: pre-release builds from the latest verified commits.

## CLI

### Install

`nik` installs into your user directory (`~/.nikrun`) and has no runtime dependencies.

#### Package Manager

On Windows 10 and 11 (x64 and ARM64), install the latest stable release with the Windows Package Manager:

```powershell
winget install Nikrun.Cli
```

#### Terminal

The install command detects your OS and CPU architecture, downloads the matching archive from [nikrun/cli](https://github.com/nikrun/cli/releases), verifies its SHA-256 checksum, and runs `nik self install`. That copies <NikOs win="nik.exe" unix="nik" /> to `~/.nikrun/bin` and adds it to your user `PATH`. On Windows it also registers Nikrun CLI under *Installed Apps*.

::: code-group

```powershell [Windows]
irm https://nikrun.dev/install.ps1 | iex
```

```bash [Linux]
curl -fsSL https://nikrun.dev/install.sh | bash
```

```bash [macOS]
curl -fsSL https://nikrun.dev/install.sh | bash
```

:::

Open a new terminal and verify the setup:

```bash
nik self version
```

To install the insider channel or a specific version, set a variable or pass a flag:

::: code-group

```powershell [Windows]
# Insider channel
$env:NIKRUN_CHANNEL = 'insider'; irm https://nikrun.dev/install.ps1 | iex

# Specific version
$env:NIKRUN_VERSION = '0.12.0'; irm https://nikrun.dev/install.ps1 | iex
```

```bash [Linux]
# Insider channel
curl -fsSL https://nikrun.dev/install.sh | bash -s -- --channel insider

# Specific version, binary only (no shell profile setup)
curl -fsSL https://nikrun.dev/install.sh | bash -s -- --version 0.12.0 --bin-only
```

```bash [macOS]
# Insider channel
curl -fsSL https://nikrun.dev/install.sh | bash -s -- --channel insider

# Specific version, binary only (no shell profile setup)
curl -fsSL https://nikrun.dev/install.sh | bash -s -- --version 0.12.0 --bin-only
```

:::

| Flag / Variable | Platform | Description |
| :--- | :--- | :--- |
| `NIKRUN_CHANNEL`<br>`-c`<br>`--channel` | All | Release channel: `stable` (default) or `insider`. |
| `NIKRUN_VERSION`<br>`-v`<br>`--version` | All | Exact version or Git tag to install, for example `0.12.0` or `v0.12.0`. |
| `NIKRUN_HOME` | All | Custom installation root. Defaults to `~/.nikrun` or `%USERPROFILE%\.nikrun`. |
| `NIKRUN_BIN_ONLY`<br>`--bin-only` / `-BinOnly` | All | Only extract `nik` into `bin/` and skip `nik self install` (no `PATH`, shell profile, or Registry changes). Useful on CI runners, see [CI/CD](/docs/ci). |

#### Manual Download

To skip the script, download `nikrun-cli-<version>-<cpu>-<os>.zip` and `manifest.json` from the [releases page](https://github.com/nikrun/cli/releases). Verify the archive against the SHA-256 checksum in `manifest.json`, unpack it, and run `nik self install` from the extracted binary:

::: code-group

```powershell [Windows]
.\nik.exe self install
```

```bash [Linux]
chmod +x ./nik && ./nik self install
```

```bash [macOS]
chmod +x ./nik && ./nik self install
```

:::

### Update

Updating `nik` does not affect installed SDK components or caches.

```bash
nik self update --check            # Check whether a newer release is available
nik self update                    # Update on your current channel
nik self update --channel insider  # Switch to the insider channel
```

On Windows, an installation made with WinGet can also be updated with `winget upgrade Nikrun.Cli`.

### Uninstall

`nik self uninstall` stops running `nik` processes such as the language server, removes `~/.nikrun/bin/nik`, and cleans up your user `PATH` (and the Windows *Installed Apps* entry).

```bash
nik self uninstall                  # Asks whether to keep installed SDK components and caches
nik self uninstall --purge --quiet  # Remove all of ~/.nikrun without prompting
```

| Flag | Behavior |
| :--- | :--- |
| `--purge` | Delete the entire `~/.nikrun` directory, including SDK components and the package cache. |
| `--keep-data` | Remove only `nik` and the `PATH` entry, and keep `~/.nikrun/sdk` and `~/.nikrun/cache`. |
| `-q`, `--quiet` | Suppress prompts and status output. Data is kept unless `--purge` is given. |
| `--json` | Emit machine-readable JSON. |

On Windows, you can also uninstall from *Installed Apps* or with `winget uninstall Nikrun.Cli`.

## VS Code Extension

### Install

Install `nik` first, then add the extension (`nikrun.nikrun`) in one of these ways.

#### Terminal

```bash
code --install-extension nikrun.nikrun
```

#### Marketplace

Open the [Nikrun extension](https://marketplace.visualstudio.com/items?itemName=nikrun.nikrun) page on the Visual Studio Marketplace and click **Install**. VS Code opens and installs the extension.

#### Extensions View

In VS Code, open the Extensions view (<NikOs win="Ctrl+Shift+X" linux="Ctrl+Shift+X" macos="Cmd+Shift+X" />), search for **nikrun.nikrun**, and click **Install**.

#### Manual Download

For offline use or insider pre-releases, download a `.vsix` file from [nikrun/vscode releases](https://github.com/nikrun/vscode/releases). Install it with **Extensions: Install from VSIX...** in the Command Palette, or from the terminal:

```bash
code --install-extension nikrun-vscode-<version>.vsix
```

### Update

VS Code updates a Marketplace installation automatically. A `.vsix` installation is updated by installing the newer file the same way.

### Uninstall

Remove the extension in the Extensions view, or from the terminal:

```bash
code --uninstall-extension nikrun.nikrun
```

For features and settings, see [VS Code](/docs/vscode).

## AI Agent

### Install

A coding agent such as Claude Code, Codex, Gemini CLI, Cursor, or OpenCode can install Nikrun from the LLM-ready documentation at [nikrun.dev/llms.txt](/llms.txt):

```text
Read https://nikrun.dev/llms.txt and install the nik CLI and VS Code extension.
```

To give the agent Nikrun's conventions and code-intelligence tools, install the official Nikrun Agent Skill ([nikrun/skills](https://github.com/nikrun/skills)) and register the MCP server. Nikrun for VS Code registers the MCP server with VS Code Chat automatically.

```bash
npx skills add nikrun/skills
claude mcp add nik -- nik mcp
```

See [AI Agents](/docs/ai-agents) for MCP configurations, `llms-full.txt`, and headless `--json` workflows.

## Next Steps

- [Quickstart](/docs/quickstart): build and run your first program.
- [Project](/docs/projects): the project manifest, profiles, and targets.
- [SDK](/docs/sdks): install and update Free Pascal Compilers.
