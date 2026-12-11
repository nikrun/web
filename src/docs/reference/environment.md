# Paths & Environment

Complete reference of filesystem locations and environment variables used by Nikrun.

## Variables

### CLI

| Variable | CLI Equivalent | Default | Description |
| :--- | :--- | :--- | :--- |
| `NIKRUN_HOME` | `--nikrun-home <DIR>` | `~/.nikrun` (`%USERPROFILE%\.nikrun`) | Root directory for `bin/`, `sdks/`, `cache/`, and `template.yaml`. |
| `NIKRUN_SDK_INDEX_URL` | `--index-url <URL>` | `https://github.com/nikrun/sdk/releases/download/latest/index.json` | Remote URL or local file path for the SDK Index (`index.json`). |
| `NIKRUN_SYSROOT` | `--sysroot <DIR>` *(on `nik build` / `nik run`)* | *(managed sysroot pack)* | Custom Linux target sysroot directory override for cross-linking. |
| `NIKRUN_CACHE_MAX_AGE_DAYS` | `--max-age <DAYS>` *(for `nik clean --stale`)* | `14` | Unused age threshold in days for automatic cache pruning and `nik clean --stale` (`0` disables age-based pruning while still removing orphaned SDK caches). |
| `NO_COLOR` | `--no-color` | *(unset)* | Disables ANSI colors and terminal styling when set to any non-empty value. |
| `CI` | *(auto-detected)* | *(unset)* | Switches `nik` to non-interactive headless output when set. `nik run <url>` also treats it as "no terminal" and requires `--trust` for untrusted sources. |

### Installer Scripts (`install.ps1` / `install.sh`)

| Variable | Script Equivalent | Default | Description |
| :--- | :--- | :--- | :--- |
| `NIKRUN_CHANNEL` | `-c`, `--channel` / `-Channel` | `stable` | Release channel to install (`stable` or `insider`). |
| `NIKRUN_VERSION` | `-v`, `--version` / `-Version` | *(latest)* | Specific `nik` CLI version or tag to install. |
| `NIKRUN_BIN_ONLY` | `--bin-only` / `-BinOnly` | *(unset)* | Extract only `nik` (`nik.exe`) into `bin/`, skipping uninstaller, `PATH`, shell profile, and Registry setup. |

## User Directory (`NIKRUN_HOME`)

Default root:
- **Linux / macOS:** `~/.nikrun`
- **Windows:** `%USERPROFILE%\.nikrun` (e.g. `C:\Users\<Name>\.nikrun`)

```text
~/.nikrun/
├── bin/
│   └── nik(.exe)                    # Standalone Nikrun CLI executable
├── sdks/
│   └── nikrun-fpc-sdk-<ver>-<sha>-<hostCpu>-<hostOs>/
│       ├── sdk-manifest.json        # Host SDK Manifest
│       ├── bin/<cpu>-<os>/          # ppc*, ppcross*, fpc, binutils & isolated fpc.cfg
│       ├── units/<cpu>-<os>/        # Precompiled host .ppu & .o units
│       └── source/                  # Clean rtl/ and packages/ Pascal sources
├── targets/
│   └── nikrun-fpc-target-<ver>-<sha>-<targetCpu>-<targetOs>/
│       ├── target-manifest.json     # Target Units Pack Manifest
│       └── units/<cpu>-<os>/        # Precompiled target .ppu & .o units
├── tools/
│   └── nikrun-crosstools-<ver>-linux-<hostTriplet>/
│       ├── tools-manifest.json      # Cross-Tools Pack Manifest
│       └── bin/                     # GNU cross-binutils (<target>-gnu-as/ld)
├── sysroots/
│   └── nikrun-sysroot-<baseline>-<distro>-<targetTriplet>/
│       ├── sysroot-manifest.json    # Target Sysroot Pack Manifest
│       └── sysroot/                 # Minimal Linux target runtime sysroot
├── cache/
│   ├── pkg/                         # Immutable Package Cache (downloaded Git/archive deps)
│   └── run/                         # Work copies and generated manifests for 'nik run' / 'nik build' with a file or URL source
├── trust.json                       # URL sources you trusted for 'nik run' (tree hashes)
├── template.yaml                    # Optional user blueprint applied by 'nik init'
└── uninstall.sh / uninstall.ps1     # Local uninstaller script
```

## Project Directory

```text
<project>/
├── nik.yaml                         # Project Manifest (committed to Git)
├── nik.lock                         # Dependency Lockfile (committed to Git when using remote/archive deps)
├── src/                             # Project Pascal sources (.pas, .pp, .inc)
└── .nik/                            # Project-local working directory (gitignored)
    ├── bin/                         # Native output binaries (and bin/<targetTriplet>/ for cross builds)
    └── cache/
        ├── <sdkId>/
        │   └── <profile>[-<targetTriplet>]/
        │       ├── cli-build/       # Build cache (units/, gen/, including fpc-cross-<target>.cfg)
        │       ├── cli-test/        # Test cache (units/, gen/, runner/)
        │       ├── lsp-build/       # nik lsp main check cache (units/, gen/, project/, overlay/, codetools/)
        │       └── lsp-test/        # nik lsp test check cache
        └── lsp-fallback/            # nik lsp CodeTools cache without nik.yaml
```
