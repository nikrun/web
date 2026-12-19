# Online Presences

Canonical list of official domains, source code namespaces, and marketplace publisher accounts operated by **Nikrun**.

## Official Domains and Accounts

| Service | Official URL | Role |
| :--- | :--- | :--- |
| **Website and Install Scripts** | [https://nikrun.dev](https://nikrun.dev) | Documentation hub, brand assets (`/brand/*`), JSON Schemas (`/schemas/*`), LLM documentation (`/llms.txt`, `/llms-full.txt`), and `nik` CLI bootstrap endpoints (`install.ps1`, `install.sh`). |
| **GitHub Organization** | [https://github.com/nikrun](https://github.com/nikrun) | Primary source repositories, issue tracker, security advisories, CI/CD pipelines, and signed/checksummed release artifacts ([`nikrun/cli`](https://github.com/nikrun/cli), [`nikrun/sdk`](https://github.com/nikrun/sdk), [`nikrun/vscode`](https://github.com/nikrun/vscode), [`nikrun/github-setup`](https://github.com/nikrun/github-setup), [`nikrun/examples`](https://github.com/nikrun/examples)). |
| **GitLab Group** | [https://gitlab.com/nikrun](https://gitlab.com/nikrun) | Official GitLab presence, repository mirrors, [GitLab CI](/docs/ci#gitlab-ci) reference projects, and Free Pascal staging repositories used as SDK build origins for fast-tracked bugfixes. |
| **Visual Studio Marketplace** | [https://marketplace.visualstudio.com/publishers/nikrun](https://marketplace.visualstudio.com/publishers/nikrun) | Official publisher account (`nikrun`) distributing **Nikrun for VS Code** ([`nikrun.nikrun`](https://marketplace.visualstudio.com/items?itemName=nikrun.nikrun)). |
| **Windows Package Manager (WinGet)** | [`Nikrun.Cli`](https://github.com/microsoft/winget-pkgs/tree/master/manifests/n/Nikrun/Cli) | Official WinGet package (`winget install Nikrun.Cli`) installing `nik.exe` (`x64` and `ARM64`) into `~/.nikrun/bin` via `nik self install`. |

## GitHub and GitLab Roles

Primary development of the `nik` CLI, SDK build automation, **Nikrun for VS Code**, and website documentation happens on GitHub under [`github.com/nikrun`](https://github.com/nikrun).

Because upstream Free Pascal and Lazarus are hosted on GitLab (`gitlab.com/freepascal.org`), Nikrun also maintains the official [`gitlab.com/nikrun`](https://gitlab.com/nikrun) group for three purposes:

1. **Ecosystem Presence and Mirrors:** Official Nikrun namespace on GitLab alongside mirrors and [GitLab CI](/docs/ci#gitlab-ci) integration references.
2. **Fast-Tracked Upstream Bugfixes:** Staging forks where critical compiler, RTL, or package bugfixes can land on `main` immediately while upstream merge requests are in flight.
3. **Verified SDK Origins:** When [`nikrun/sdk`](https://github.com/nikrun/sdk) builds a Compiler or Target Units archive from a fast-tracked branch on `gitlab.com/nikrun` instead of `gitlab.com/freepascal.org`, the exact repository URL (`git.repo`), branch/tag (`git.ref`), and 40-character commit SHA (`git.commit`) are recorded transparently in the archive's [`component.json`](/docs/reference/manifest#_3-component-manifest-component-json) and can be inspected via `nik sdk info`.

## Visual Studio Marketplace Publisher

Official Visual Studio Code extensions from Nikrun are published exclusively under the publisher ID **`nikrun`** ([marketplace.visualstudio.com/publishers/nikrun](https://marketplace.visualstudio.com/publishers/nikrun)), associated with [nikrun.dev](https://nikrun.dev):

- **Nikrun for VS Code** (`nikrun.nikrun`): the official [VS Code extension](/docs/vscode) powered by `nik lsp`, `nik dap`, `nik test`, and `nik mcp`.
- Offline `.vsix` packages (both `stable` and `insider` pre-releases) together with CycloneDX SBOMs and SHA-256 manifests are also published on [`nikrun/vscode` GitHub Releases](https://github.com/nikrun/vscode/releases).

## Trust and Verification

Nikrun operates **only** the domain and namespaces listed above. Any other domain, GitHub/GitLab namespace, package registry account, or Marketplace publisher claiming affiliation with Nikrun is unofficial.

Every official download is cryptographically verified before execution or extraction:

- **CLI Installation (WinGet `Nikrun.Cli`, `nikrun.dev/install.ps1` and `install.sh`, and `nik self update`):** Verify downloaded `nik` release archives against SHA-256 checksums published in `manifest.json` on [`nikrun/cli` Releases](https://github.com/nikrun/cli/releases) (see [Installation](/docs/installation)).
- **SDK Components (`nik sdk`):** Verify every Compiler, Target Units, Cross-Tools, Sysroot, and Documentation archive against SHA-256 digests in `index.json` on [`nikrun/sdk` Releases](https://github.com/nikrun/sdk/releases) and validate `component.json` provenance (see [SDK](/docs/sdks)).
- **Packages (`nik pkg`):** Pin exact 40-character Git commits and cross-platform file-tree or archive `sha256` digests in `nik.lock`.
