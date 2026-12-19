# Project

After this page you can create a Nikrun project, describe it in `nik.yaml`, and adjust it per profile and target. You can also add an icon, file properties, and the version to your program.

Every project is configured by a single Project Manifest named `nik.yaml` (or `nik.yml`) in the project root. You own this file and commit it to version control. `nik` never modifies it behind your back.

<NikDocMedia id="builds" />

## Types

A `nik.yaml` declares `schemaVersion: 1` and exactly one top-level project type:

| Project Type | Scaffold Command | Entry Source | Output |
| :--- | :--- | :--- | :--- |
| **program** | `nik init <dir>` (default) | Required (`program MyApp;`) | Native executable |
| **library** | `nik init <dir> --lib` | Required (`library MyLib;`) | Native shared library (`.dll`, `.so`, or `.dylib`) |
| **package** | `nik init <dir> --pkg` | None | None. Its source units are compiled into the program or library that depends on it. |

```bash
nik init my-app                  # Application (program)
nik init my-plugin --lib         # Shared library (library)
nik init my-utils --pkg          # Reusable unit collection (package)
```

For where the output ends up, see [Building](./builds#output-binaries).

## Example Manifest

```yaml
# yaml-language-server: $schema=https://nikrun.dev/schemas/nik-v1.schema.json
schemaVersion: 1

program:
  name: my-app
  version: 0.1.0
  entry: src/main.pas
  output: bin/my-app

  toolchain:
    fpc: 3.2.4

  build:
    mode: objfpc
    longStrings: true
    cOperators: true
    modeSwitches: [advancedRecords, typeHelpers]
    unitPaths: [src]

  dependencies:
    my-utils: ../my-utils

  targets:
    windows:
      build:
        unitPaths: [src/win]
    unix:
      build:
        unitPaths: [src/unix]
        linkLibraries: [pthread]

  profiles:
    debug:
      build:
        debugInfo: dwarf3
    release:
      build:
        optimization: 3
        warnings:
          asErrors: true
```

Every supported key is listed in the [Manifest Reference](./reference/manifest).

## Profiles

A profile is a named build configuration. Select one with `nik build -p <profile>`. The default is `debug`.

The profiles `debug` and `release` have built-in defaults, even if `nik.yaml` does not mention them:

| Setting | debug | release | Custom profile |
| :--- | :--- | :--- | :--- |
| `defines` | `[DEBUG]` | `[RELEASE]` | `[]` |
| `debugInfo` | `dwarf2` | `none` | `none` |
| `assertions` | `true` | `false` | compiler default |
| `checks` | `[range, overflow, io]` | disabled | disabled |
| `optimization` | compiler default | `2` | compiler default |
| `smartLink` | `false` | `true` | `false` |
| `stripSymbols` | `false` | `true` | `false` |

A profile can also select another compiler version. This example tests your code against Free Pascal trunk:

```yaml
profiles:
  trunk:
    toolchain:
      fpc: "3.3.1"
```

```bash
nik build -p trunk
```

## Targets

The `targets:` section applies settings depending on the CPU and operating system you build for. It accepts these keys:

- **OS family:** `unix` (matches Linux and macOS)
- **OS:** `windows` (or `win64`), `linux`, `macos` (or `darwin`)
- **CPU:** `x86_64`, `aarch64`
- **Exact target:** `x86_64-win64`, `aarch64-win64`, `x86_64-linux`, `aarch64-linux`, `x86_64-darwin`, `aarch64-darwin`

To build for another target, see [Cross-Compiling](./cross-compiling).

## Version, Icon and File Properties

Two features cover what most applications need besides compiling.

**Windows icon and file properties.** Add a `windows:` section to a program or library to give the executable an icon, fill the Details tab of its properties (company, description, copyright, file version), and embed an application manifest (DPI awareness, UTF-8, long paths, UAC level). Values you leave out are derived from `name`, `description`, and `version`. Linux and macOS ignore the section.

```yaml
program:
  name: my-app
  version: 1.4.2
  description: "Sample application"
  entry: src/main.pas
  windows:
    icon: assets/my-app.ico
    info:
      company: Example GmbH
      copyright: "Copyright (c) 2026 Example GmbH"
    manifest:
      dpiAwareness: perMonitorV2
      utf8: true
```

**Project data in your code.** `nik` generates a unit named `nikmanifest` with constants such as `ProjectName`, `ProjectVersion`, `BuildProfile`, and `BuildTarget`. Add it to the `uses` clause of your program. It prints the version from `nik.yaml` without a second copy in the source, and on Windows the same line links the icon and file properties.

```pascal
program my_app;

{$mode objfpc}{$H+}

uses
  nikmanifest;

begin
  WriteLn(ProjectName, ' ', ProjectVersion);
end.
```

In CI, you can put a release tag into the program and its Windows file properties without editing `nik.yaml`:

```bash
nik build -p release --build-version v0.2.0-build.16-channel.stable
```

All keys, defaults, and constants are listed in the [Manifest Reference](./reference/manifest#windows).

## Precedence and List Merging

`nik` layers the settings in this order, from lowest to highest priority:

1. Built-in profile defaults (`debug` or `release`)
2. The base project section (`program`, `library`, or `package`)
3. Matching `targets:` sections, from general to specific: OS family, OS, CPU, exact target
4. The active profile section

List fields such as `unitPaths`, `defines`, `modeSwitches`, `linkLibraries`, and `fpcArgs` append their items across layers. To discard inherited values, put `"$reset"` as the first item:

```yaml
profiles:
  release:
    build:
      defines: ["$reset", RELEASE, NDEBUG]
```

The full list of mergeable fields is in the [Manifest Reference](./reference/manifest).

## Custom Template

To pre-populate your preferred license, authors, dialect switches, or profiles in every new project, create `~/.nikrun/template.yaml`. You can also pass a file with `nik init --template <file>`:

```yaml
schemaVersion: 1

template:
  license: MIT
  authors: ["Jane Doe"]
  toolchain:
    fpc: 3.2.4
  build:
    mode: objfpc
    cOperators: true
    modeSwitches: [advancedRecords, typeHelpers]
```

`nik init` copies these values into the new `nik.yaml` once. Existing projects never read the template, so builds stay reproducible across machines.

`nik init` also writes the schema comment on line 1 of `nik.yaml`. It enables autocomplete, hover documentation, and validation in any editor with YAML support, even without the Nikrun VS Code extension.

## Next Steps

- [Packages](./packages): add dependencies from Git, archives, or local folders.
- [Building](./builds): compile your project and understand the build cache.
- [Manifest Reference](./reference/manifest): every key in `nik.yaml`.
