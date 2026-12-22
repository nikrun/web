# Privacy Policy

Privacy policy for the **Nikrun** ecosystem — covering the standalone **`nik` CLI** (`Nikrun.Cli`), **Nikrun for VS Code** (`nikrun.nikrun`), and the **[nikrun.dev](https://nikrun.dev)** website and bootstrap scripts (`install.ps1`, `install.sh`).

## Core Principles

- **No telemetry or analytics:** Neither `nik`, **Nikrun for VS Code**, nor `nikrun.dev` collects telemetry, usage analytics, crash dumps, advertising identifiers, or personal profiles.
- **No background network traffic:** Neither `nik` nor **Nikrun for VS Code** performs automatic background update checks or unprompted outbound network calls.
- **No Nikrun user accounts or servers:** Nikrun operates no user-account system, intermediary download proxy, or data-collection backend.

---

## `nik` CLI (`Nikrun.Cli`)

### Local-by-Default Operation

Project commands and built-in protocol servers operate locally on your machine against local source files and installed Free Pascal SDKs:

- `nik init`, `nik build`, `nik run`, `nik test`, `nik clean`, and `nik inspect` compile, execute, and analyze projects locally without transmitting your source code, compiled binaries, or project metadata over the network.
- `nik lsp` (Language Server Protocol), `nik dap` (Debug Adapter Protocol), and `nik mcp` (Model Context Protocol) communicate locally over standard input/output (`stdio`) with your editor or local coding agent and make no outbound network requests unless an invoked MCP tool explicitly triggers an SDK or package download described below.

### User-Initiated Network Connections and Recipients

Outbound network connections occur **only** when explicitly initiated by a command you run (or when building/running a project whose `nik.yaml` declares remote packages or SDK components not yet present in your local `~/.nikrun` store, unless `--offline` is passed):

| Action | Destination (Recipient / Processor) | Purpose and Technical Request Metadata |
| :--- | :--- | :--- |
| **SDK management** (`nik sdk list`, `nik sdk install`, on-demand SDK installation) | **GitHub** (`github.com/nikrun/sdk` and `objects.githubusercontent.com`), or a custom URL set via `NIKRUN_SDK_INDEX_URL` / `--index-url` | Downloads the public SDK `index.json` catalog and portable Free Pascal SDK archives over HTTPS and verifies SHA-256 digests locally. |
| **CLI self-update** (`nik self update`) | **GitHub** (`github.com/nikrun/cli` and `objects.githubusercontent.com`) | Downloads the public channel `index.json`, release `manifest.json`, and `nik` release archive over HTTPS and verifies SHA-256 digests locally. |
| **Packages and remote targets** (`nik pkg ...`, uncached remote `nik.yaml` dependencies, `nik build` / `nik run` with an `https://` URL) | The exact Git host or HTTPS archive server specified by you or the project's `nik.yaml` (e.g. GitHub, GitLab, or a self-hosted server) | Fetches the requested Git commit or archive (over HTTPS or via your local `git` executable) and verifies cryptographic digests against `nik.lock`. |

When connecting to these endpoints, standard HTTP/TLS metadata (your IP address, requested URL, TLS headers, and `User-Agent: nik-cli/<version>`) is sent directly to that host and processed under the host's own privacy policy (for GitHub, see the [GitHub General Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)).

### Local Persistence, Credentials, and Account Disconnection

- **Local files:** `nik` stores its executable (`bin/`), installed Free Pascal SDKs (`sdk/`), downloaded package and URL-run caches (`cache/pkg/`, `cache/run/`), trusted URL source hashes (`trust.json`), and optional `nik init` blueprint (`template.yaml`) strictly in user scope under `~/.nikrun` (`%USERPROFILE%\.nikrun` on Windows, or `NIKRUN_HOME`; see [Paths & Environment](./environment)), alongside project-local build caches (`.nik/`).
- **Environment and Windows Registry (`nik self install`):**
  - On Windows, `nik self install` adds `%USERPROFILE%\.nikrun\bin` to the current user's `PATH` (`HKCU\Environment`) and creates an *Installed Apps* entry under `HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\Nikrun CLI`.
  - On Linux and macOS, `nik self install` writes a marked `PATH` block (`# >>> nikrun >>>` … `# <<< nikrun <<<`) to your user shell profile.
- **Credentials and tokens:** `nik` has **no** sign-in flow or built-in credential store and never writes passwords or tokens to disk. When `nik` invokes your local `git` executable to access private repositories, authentication is handled solely by your own Git / operating-system credential manager; you can revoke or disconnect repository credentials at any time through your Git credential manager or Git hosting provider.

### Retention and Deletion

All files created by `nik` stay solely on your device until you remove them:

- **Remove project and stale caches:** Run `nik clean` (project `.nik/` directory) or `nik clean --stale` (stale compiler and URL-run caches), or delete `~/.nikrun/cache`.
- **Remove installed SDKs:** Run `nik sdk remove <selector>`.
- **Uninstall the `nik` CLI:** Run `nik self uninstall` (or `winget uninstall Nikrun.Cli` on Windows) to remove the `nik` binary, user `PATH` / shell profile entry, and Windows *Installed Apps* registration. Delete `~/.nikrun` (`%USERPROFILE%\.nikrun`) to remove any remaining SDKs, caches, and `trust.json`.

---

## Nikrun for VS Code (`nikrun.nikrun`)

- **Local execution only:** The **Nikrun for VS Code** extension communicates exclusively over local child processes and `stdio` with your installed `nik` CLI binary (`nik lsp`, `nik dap`, `nik test`, `nik build`, `nik sdk`, `nik pkg`). The extension makes **no** direct network requests and collects **no** extension telemetry.
- **Local state:** The extension stores only your active project/profile selection in VS Code's local `workspaceState` and reads user-configured `nikrun.*` settings from VS Code.
- **User-triggered downloads:** When you trigger an SDK or package action in the VS Code UI (such as installing a missing Free Pascal Compiler), the extension invokes the local `nik` CLI, applying the exact network and verification rules documented under [`nik` CLI](#nik-cli-nikrun-cli) above.
- **Removal:** Uninstalling `nikrun.nikrun` in VS Code removes the extension; clearing your VS Code workspace storage or settings removes stored workspace preferences.

---

## Website and Bootstrap Scripts (`nikrun.dev`)

- **Static hosting (GitHub Pages):** `https://nikrun.dev` (including `/docs/*`, `/schemas/*`, `/llms.txt`, `install.ps1`, and `install.sh`) is a static site hosted on **GitHub Pages** (`nikrun/web`). Fonts are self-hosted within the site bundle; no third-party analytics, tracking pixels, advertising scripts, or cookies are used.
- **Browser `localStorage`:** The documentation UI stores two purely local preference keys in your browser's `localStorage` (`nikrun-os` for your selected Windows/Linux/macOS command tab and `vitepress-theme-appearance` for light/dark appearance). These values never leave your browser and can be cleared at any time via your browser's site data controls.
- **Hosting access logs:** When your browser or terminal (`curl` / `Invoke-RestMethod`) fetches files from `nikrun.dev` or GitHub Releases, GitHub, Inc. processes standard connection data (such as IP address and request headers) to deliver the content and protect service availability under the [GitHub General Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

---

## Contact

For privacy questions regarding **Nikrun**, open an issue in the relevant repository under [`https://github.com/nikrun`](https://github.com/nikrun) (for the CLI: [`https://github.com/nikrun/cli/issues`](https://github.com/nikrun/cli/issues)).
