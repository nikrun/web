# Installation

Set up the standalone `nik` CLI and **Nikrun for VS Code** (`nikrun.nikrun`) in seconds—via WinGet, your terminal, the Visual Studio Marketplace, or through an AI coding agent. Everything runs strictly in user scope with no administrator or `root` privileges and never modifies system-wide Free Pascal configurations.

<NikDocMedia id="isolation" />

Releases for both the CLI and the VS Code extension are published in two channels:

- **`stable`** *(default)* — Regular versioned releases recommended for everyday use.
- **`insider`** — Pre-release builds published from the latest verified commits.

## Install CLI

`nik` installs directly into your user directory (`~/.nikrun`) with zero external runtime dependencies.

### Via WinGet (Windows)

On Windows 10 and Windows 11 (`x64` and `ARM64`), install the latest `stable` release via the Windows Package Manager (`winget`):

```powershell
winget install Nikrun.Cli
```

### Via Script

Run the one-line installer in your terminal to set up the latest `stable` release automatically:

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

The script performs four steps:

1. Detects your native OS and CPU architecture (including Windows ARM64 and Apple Silicon under Rosetta).
2. Downloads the matching `nik` archive from [`nikrun/cli`](https://github.com/nikrun/cli/releases) and verifies its SHA-256 checksum.
3. Extracts <NikOs win="nik.exe" unix="nik" /> to a temporary folder and runs `nik self install` to set up `~/.nikrun/bin`.
4. Adds `~/.nikrun/bin` to your user `PATH` (and registers `Nikrun CLI` under Windows *Installed Apps* in `HKCU`).

Open a new terminal session and verify the setup:

```bash
nik self version
```

#### Flags & Variables

Use environment variables or script flags to select the `insider` channel, install a specific version, or customize setup behavior:

| Flag / Variable | Platform | Description |
| :--- | :--- | :--- |
| `NIKRUN_CHANNEL`<br>`-c`<br>`--channel` | All | Release channel: `stable` (default) or `insider`. |
| `NIKRUN_VERSION`<br>`-v`<br>`--version` | All | Exact version or Git tag to install (e.g. `0.12.0` or `v0.12.0`). |
| `NIKRUN_HOME` | All | Custom installation root (defaults to `~/.nikrun` or `%USERPROFILE%\.nikrun`). |
| `NIKRUN_BIN_ONLY`<br>`--bin-only` / `-BinOnly` | All | Extract only `nik` (`nik.exe`) into `bin/`—skip `nik self install` (`PATH`, shell profile, and Windows Registry changes; useful in CI runners, see [CI/CD](/docs/ci) for `nikrun/github-setup`). |

::: code-group

```powershell [Windows]
# Install from the insider channel
$env:NIKRUN_CHANNEL = 'insider'; irm https://nikrun.dev/install.ps1 | iex

# Install a specific version
$env:NIKRUN_VERSION = '0.12.0'; irm https://nikrun.dev/install.ps1 | iex
```

```bash [Linux]
# Install from the insider channel
curl -fsSL https://nikrun.dev/install.sh | bash -s -- --channel insider

# Install a specific version (binary only, without shell profile setup)
curl -fsSL https://nikrun.dev/install.sh | bash -s -- --version 0.12.0 --bin-only
```

```bash [macOS]
# Install from the insider channel
curl -fsSL https://nikrun.dev/install.sh | bash -s -- --channel insider

# Install a specific version (binary only, without shell profile setup)
curl -fsSL https://nikrun.dev/install.sh | bash -s -- --version 0.12.0 --bin-only
```

:::

### Manual Archive

If you prefer to download the release archive yourself without running a bootstrap script:

1. Choose a `stable` release or `insider` pre-release on [`github.com/nikrun/cli/releases`](https://github.com/nikrun/cli/releases) and download `nikrun-cli-<version>-<cpu>-<os>.zip` along with `manifest.json`.
2. Verify the archive's SHA-256 checksum against `manifest.json` and unpack the archive.
3. Run `nik self install` from the extracted binary to copy <NikOs win="nik.exe" unix="nik" /> into `~/.nikrun/bin` and configure your user `PATH`:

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

### Updating

Update `nik` in place at any time without affecting installed Free Pascal SDK components or caches:

```bash
# Check whether a newer release is available
nik self update --check

# Update to the latest release on your active channel
nik self update

# Switch to (or update on) the insider channel
nik self update --channel insider
```

On Windows, installations managed via WinGet can also be updated with `winget upgrade Nikrun.Cli`.

### Uninstalling

`nik self uninstall` stops running `nik` background processes (such as `nik lsp`), removes `~/.nikrun/bin/nik`, and cleans up your user `PATH` (and Windows *Installed Apps* entry):

```bash
# Interactive (asks whether to keep or delete installed SDK components and caches)
nik self uninstall

# Remove everything including ~/.nikrun/sdk and ~/.nikrun/cache without prompting
nik self uninstall --purge --quiet
```

On Windows, you can also uninstall from Windows *Installed Apps* or via `winget uninstall Nikrun.Cli`.

| Flag | Behavior |
| :--- | :--- |
| `--purge` | Deletes the entire `~/.nikrun` directory, including all installed SDK components and the package cache. |
| `--keep-data` | Removes the `nik` binary and `PATH` entry, keeping `~/.nikrun/sdk` and `~/.nikrun/cache` without prompting. |
| `-q`, `--quiet` | Suppresses prompts and status output (defaults to keeping data unless `--purge` is passed). |
| `--json` | Emits machine-readable JSON output. |

## Install VS Code

After installing `nik`, add the official **[Nikrun — Free Pascal & Object Pascal](https://marketplace.visualstudio.com/items?itemName=nikrun.nikrun)** (`nikrun.nikrun`) extension for Visual Studio Code:

- **Terminal (`code` CLI):**
  ```bash
  code --install-extension nikrun.nikrun
  ```
- **Visual Studio Marketplace / VS Code UI:** Open the **Extensions** view (<NikOs win="Ctrl+Shift+X" linux="Ctrl+Shift+X" macos="Cmd+Shift+X" />), search for **`nikrun.nikrun`**, and click **Install** — or install directly from the [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=nikrun.nikrun).
- **Offline `.vsix` & `insider` Pre-Releases:** Download `.vsix` packages from [`github.com/nikrun/vscode/releases`](https://github.com/nikrun/vscode/releases) and install via `code --install-extension nikrun-vscode-<version>.vsix` or **Extensions: Install from VSIX...**.

For features, debugging, Test Explorer, coverage, commands, and settings, see [VS Code Extension](/docs/vscode).

## Install via AI Agents

You can let any coding agent (Claude Code, Codex, Gemini CLI, Cursor, OpenCode, and others) install and configure Nikrun using the LLM-ready documentation at [`https://nikrun.dev/llms.txt`](/llms.txt):

```text
Read https://nikrun.dev/llms.txt and install the nik CLI and VS Code extension.
```

To equip your coding agent with Nikrun's conventions, `--json` workflows, and built-in MCP code-intelligence tools (`nik mcp`):

1. **Install the official Agent Skill ([`nikrun/skills`](https://github.com/nikrun/skills)):**
   ```bash
   npx skills add nikrun/skills
   ```
2. **Register the MCP server (`nik mcp`):**
   *(In Visual Studio Code, **Nikrun for VS Code** registers `nik mcp` automatically with VS Code Chat.)*
   ```bash
   claude mcp add nik -- nik mcp
   ```

See [AI Agents](/docs/ai-agents) for full MCP configurations, `llms-full.txt`, and headless `--json` workflows.
