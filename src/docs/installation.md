# Installation

Nikrun installs strictly into your user directory (`~/.nikrun`). It requires no administrator or `root` privileges and never modifies system-wide Free Pascal configurations.

<NikDocMedia id="isolation" />

Releases are published in two channels—available both through the terminal installer and as downloadable archives on [GitHub Releases](https://github.com/nikrun/cli/releases):

- **`stable`** *(default)* — Regular versioned releases recommended for everyday use.
- **`insider`** — Pre-release builds published from the latest verified commits.

## Via Script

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
3. Extracts <NikOs win="nik.exe" unix="nik" /> to `~/.nikrun/bin` and places a local uninstall script in `~/.nikrun/`.
4. Adds `~/.nikrun/bin` to your user `PATH` (and registers `Nikrun CLI` under Windows *Installed Apps* in `HKCU`).

Open a new terminal session and verify the setup:

```bash
nik --version
```

Re-running the script at any time updates an existing `nik` installation in place without affecting installed SDK components or caches.

### Flags & Variables

Use environment variables or script flags to select the `insider` channel, install a specific version, or customize setup behavior:

| Flag / Variable | Platform | Description |
| :--- | :--- | :--- |
| `NIKRUN_CHANNEL`<br>`-c`<br>`--channel` | All | Release channel: `stable` (default) or `insider`. |
| `NIKRUN_VERSION`<br>`-v`<br>`--version` | All | Exact version or Git tag to install (e.g. `0.1.0` or `v0.1.0`). |
| `NIKRUN_HOME` | All | Custom installation root (defaults to `~/.nikrun` or `%USERPROFILE%\.nikrun`). |
| `NIKRUN_BIN_ONLY`<br>`--bin-only` / `-BinOnly` | All | Extract only `nik` (`nik.exe`) into `bin/`—skip uninstaller setup, shell profiles, User `PATH`, and Windows Registry changes (useful in CI runners; see [CI/CD](/docs/ci) for `nikrun/github-setup`). |

::: code-group

```powershell [Windows]
# Install from the insider channel
$env:NIKRUN_CHANNEL = 'insider'; irm https://nikrun.dev/install.ps1 | iex

# Install a specific version
$env:NIKRUN_VERSION = '0.1.0'; irm https://nikrun.dev/install.ps1 | iex
```

```bash [Linux]
# Install from the insider channel
curl -fsSL https://nikrun.dev/install.sh | bash -s -- --channel insider

# Install a specific version (binary only, without shell profile setup)
curl -fsSL https://nikrun.dev/install.sh | bash -s -- --version 0.1.0 --bin-only
```

```bash [macOS]
# Install from the insider channel
curl -fsSL https://nikrun.dev/install.sh | bash -s -- --channel insider

# Install a specific version (binary only, without shell profile setup)
curl -fsSL https://nikrun.dev/install.sh | bash -s -- --version 0.1.0 --bin-only
```

:::

## Manual Archive

If you prefer to download and configure the binary yourself without running a script:

1. Choose a `stable` release or `insider` pre-release on [`github.com/nikrun/cli/releases`](https://github.com/nikrun/cli/releases) and download `nikrun-cli-<version>-<cpu>-<os>.zip` along with `manifest.json`.
2. Verify the archive's SHA-256 checksum against `manifest.json`.
3. Extract <NikOs win="nik.exe" unix="nik" /> into `~/.nikrun/bin` and add that directory to your user `PATH`.

## VS Code Extension

After installing `nik`, install the official **[Nikrun — Free Pascal & Object Pascal](https://marketplace.visualstudio.com/items?itemName=nikrun.nikrun)** (`nikrun.nikrun`) extension from the Visual Studio Marketplace (search for `nikrun.nikrun` in the **Extensions** view, or install from the terminal):

```bash
code --install-extension nikrun.nikrun
```

For `insider` pre-release `.vsix` builds, features, commands, and settings, see [VS Code Extension](/docs/vscode).

## Uninstalling

The uninstaller stops running `nik` processes (such as `nik lsp`), removes `~/.nikrun/bin/nik`, and cleans up your user `PATH`.

::: code-group

```powershell [Windows]
# Interactive (asks whether to keep or delete installed SDK components and caches)
irm https://nikrun.dev/uninstall.ps1 | iex

# Non-interactive: remove everything including %USERPROFILE%\.nikrun\sdk and %USERPROFILE%\.nikrun\cache
& "$env:USERPROFILE\.nikrun\uninstall.ps1" -Purge -NonInteractive
```

```bash [Linux]
# Interactive (asks whether to keep or delete installed SDK components and caches)
curl -fsSL https://nikrun.dev/uninstall.sh | bash

# Non-interactive: remove everything including ~/.nikrun/sdk and ~/.nikrun/cache
~/.nikrun/uninstall.sh --purge --non-interactive
```

```bash [macOS]
# Interactive (asks whether to keep or delete installed SDK components and caches)
curl -fsSL https://nikrun.dev/uninstall.sh | bash

# Non-interactive: remove everything including ~/.nikrun/sdk and ~/.nikrun/cache
~/.nikrun/uninstall.sh --purge --non-interactive
```

:::

| Flag (PowerShell / Bash) | Behavior |
| :--- | :--- |
| `-Purge` / `--purge` | Deletes the entire `~/.nikrun` directory, including all installed SDK components and the package cache. |
| `-KeepData` / `--keep-data` | Removes the `nik` binary and `PATH` entry, keeping `~/.nikrun/sdk` and `~/.nikrun/cache`. |
| `-NonInteractive` / `--non-interactive` | Suppresses interactive confirmation prompts (defaults to keeping data unless `--purge` is passed). |
