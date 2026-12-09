param (
    [ValidateSet("stable", "insider")]
    [string]$Channel = $(if ($env:NIKRUN_CHANNEL) { $env:NIKRUN_CHANNEL } else { "stable" }),
    [string]$Version = $(if ($env:NIKRUN_VERSION) { $env:NIKRUN_VERSION } else { "" }),
    [Alias("NoModifyPath")]
    [switch]$BinOnly = $(if ($env:NIKRUN_BIN_ONLY -match '^(1|true|yes)$' -or $env:NIKRUN_NO_MODIFY_PATH -match '^(1|true|yes)$') { $true } else { $false })
)

$ErrorActionPreference = "Stop"

try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
} catch {}

$Repo = "nikrun/cli"
$ReleaseBaseUrl = "https://github.com/$Repo/releases/download"
$SiteBaseUrl = "https://nikrun.dev"
$RawFallbackBaseUrl = "https://raw.githubusercontent.com/nikrun/web/main/src/public"

# 1. Resolve native Windows host architecture (handles x64 PowerShell running under ARM64 emulation)
$IsArm64 = $false
try {
    $OsArch = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString()
    if ($OsArch -eq "Arm64") {
        $IsArm64 = $true
    }
} catch {}

if (-not $IsArm64) {
    if ($env:PROCESSOR_ARCHITEW6432 -match "ARM64" -or $env:PROCESSOR_ARCHITECTURE -match "ARM64") {
        $IsArm64 = $true
    }
}

$Cpu = if ($IsArm64) { "aarch64" } else { "x86_64" }
$Triplet = "$Cpu-win64"

# 2. Resolve target release tag from the static channel index (no GitHub REST API calls)
$Headers = @{
    "User-Agent" = "nikrun-installer"
}

Write-Host "Resolving Nikrun CLI release ($Channel channel, $Triplet)..."
$ReleaseTag = $null

try {
    $Index = Invoke-RestMethod -Uri "$ReleaseBaseUrl/channels/index.json" -Headers $Headers -UseBasicParsing

    if (-not [string]::IsNullOrWhiteSpace($Version)) {
        $TrimmedVer = $Version.Trim()
        $CleanVer = $TrimmedVer -replace '^v', ''
        $NormPrefix = "v$CleanVer"

        $ReleasesProp = $Index.PSObject.Properties["releases"]
        $AllReleases = if ($ReleasesProp -and $null -ne $ReleasesProp.Value) { @($ReleasesProp.Value) } else { @() }

        # Priority 1: exact tag match across all channels
        $MatchedRelease = $AllReleases | Where-Object { $_.tag -eq $TrimmedVer } | Select-Object -First 1

        # Priority 2: version/prefix match in the selected channel
        if (-not $MatchedRelease) {
            $MatchedRelease = $AllReleases | Where-Object {
                $_.channel -eq $Channel -and (
                    $_.tag -eq $NormPrefix -or
                    $_.version -eq $CleanVer -or
                    ([string]$_.tag).StartsWith("$NormPrefix-")
                )
            } | Select-Object -First 1
        }

        # Priority 3: version/prefix match across any channel
        if (-not $MatchedRelease) {
            $MatchedRelease = $AllReleases | Where-Object {
                $_.tag -eq $NormPrefix -or
                $_.version -eq $CleanVer -or
                ([string]$_.tag).StartsWith("$NormPrefix-")
            } | Select-Object -First 1
        }

        if ($MatchedRelease) {
            $ReleaseTag = [string]$MatchedRelease.tag
        } elseif ($TrimmedVer -notmatch '[/\\]') {
            # Allow direct resolution of an exact tag that is not listed in index.json
            $ReleaseTag = $TrimmedVer
        } else {
            throw "Release version '$Version' was not found in github.com/$Repo/releases."
        }
    } else {
        $ChannelsProp = $Index.PSObject.Properties["channels"]
        $ChannelsNode = if ($ChannelsProp) { $ChannelsProp.Value } else { $null }
        $ChannelProp = if ($ChannelsNode) { $ChannelsNode.PSObject.Properties[$Channel] } else { $null }
        if ($ChannelProp -and -not [string]::IsNullOrWhiteSpace([string]$ChannelProp.Value)) {
            $ReleaseTag = ([string]$ChannelProp.Value).Trim()
        }
        if (-not $ReleaseTag) {
            throw "No release found for '$Channel' channel in github.com/$Repo/releases."
        }
    }
} catch {
    Write-Error "Failed to resolve Nikrun CLI release: $($_.Exception.Message)"
    exit 1
}

# 3. Resolve platform archive URL & expected SHA-256 from release manifest.json
$ExpectedSha256 = $null
$AssetName = "nikrun-cli-$ReleaseTag-$Triplet.zip"
$DownloadUrl = $null

try {
    $Manifest = Invoke-RestMethod -Uri "$ReleaseBaseUrl/$ReleaseTag/manifest.json" -Headers $Headers -UseBasicParsing
} catch {
    if (-not [string]::IsNullOrWhiteSpace($Version)) {
        Write-Error "Release version '$Version' was not found in github.com/$Repo/releases."
    } else {
        Write-Error "Failed to download manifest.json for release '$ReleaseTag': $($_.Exception.Message)"
    }
    exit 1
}

$ProductProp = $Manifest.PSObject.Properties["nikrun-cli"]
$ProductNode = if ($ProductProp) { $ProductProp.Value } else { $null }
$DownloadsProp = if ($ProductNode) { $ProductNode.PSObject.Properties["downloads"] } else { $null }
if ($DownloadsProp -and $DownloadsProp.Value) {
    $TargetProp = $DownloadsProp.Value.PSObject.Properties[$Triplet]
    $TargetInfo = if ($TargetProp) { $TargetProp.Value } else { $null }
    if ($TargetInfo -and -not ($TargetInfo -is [string])) {
        $UrlProp = $TargetInfo.PSObject.Properties["url"]
        $ShaProp = $TargetInfo.PSObject.Properties["sha256"]
        if ($UrlProp -and -not [string]::IsNullOrWhiteSpace([string]$UrlProp.Value)) {
            $AssetName = ([string]$UrlProp.Value).Trim()
        }
        if ($ShaProp -and -not [string]::IsNullOrWhiteSpace([string]$ShaProp.Value)) {
            $ExpectedSha256 = ([string]$ShaProp.Value).Trim().ToLowerInvariant()
        }
    }
}

if ([string]::IsNullOrWhiteSpace($ExpectedSha256) -or $ExpectedSha256 -notmatch '^[0-9a-f]{64}$') {
    Write-Error "Missing or invalid SHA-256 checksum for target '$Triplet' in release '$ReleaseTag' manifest.json."
    exit 1
}

if ($AssetName -match '^https?://') {
    $DownloadUrl = $AssetName
} else {
    $DownloadUrl = "$ReleaseBaseUrl/$ReleaseTag/$AssetName"
}

# 4. Resolve Nikrun Home (~/.nikrun or $env:NIKRUN_HOME, matching nik.paths.pas)
$UserHome = if ($env:USERPROFILE) { $env:USERPROFILE } else { $HOME }
$NikrunHome = if (-not [string]::IsNullOrWhiteSpace($env:NIKRUN_HOME)) {
    [System.IO.Path]::GetFullPath($env:NIKRUN_HOME.Trim())
} else {
    Join-Path $UserHome ".nikrun"
}
$InstallDir = Join-Path $NikrunHome "bin"
New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null

# 5. Download, verify SHA-256, and extract in isolated temp directory
$TempWorkDir = Join-Path ([System.IO.Path]::GetTempPath()) ("nikrun-install-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force -Path $TempWorkDir | Out-Null

try {
    $TempZip = Join-Path $TempWorkDir "nik.zip"
    $ExtractDir = Join-Path $TempWorkDir "extracted"

    Write-Host "Downloading Nikrun CLI $ReleaseTag ($Triplet)..."
    Invoke-WebRequest -Uri $DownloadUrl -OutFile $TempZip -Headers $Headers -UseBasicParsing

    $ActualSha256 = (Get-FileHash -Path $TempZip -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($ActualSha256 -ne $ExpectedSha256) {
        throw "SHA-256 checksum mismatch! Expected $ExpectedSha256, got $ActualSha256."
    }
    Write-Host "Verified SHA-256 checksum ($($ActualSha256.Substring(0, 12))...)."

    Expand-Archive -Path $TempZip -DestinationPath $ExtractDir -Force
    $ExtractedExe = Get-ChildItem -Path $ExtractDir -Filter "nik.exe" -Recurse | Select-Object -First 1
    if (-not $ExtractedExe) {
        throw "Archive did not contain nik.exe."
    }

    # Stop running nik.exe instances (e.g. nik lsp in VS Code) to release binary lock
    $CurrentPid = $PID
    Get-Process -Name "nik" -ErrorAction SilentlyContinue |
        Where-Object { $_.Id -ne $CurrentPid } |
        Stop-Process -Force -ErrorAction SilentlyContinue

    $TargetExe = Join-Path $InstallDir "nik.exe"
    $OldExe = Join-Path $InstallDir "nik.exe.old"
    if (Test-Path $TargetExe) {
        Remove-Item -Path $OldExe -Force -ErrorAction SilentlyContinue
        Rename-Item -Path $TargetExe -NewName "nik.exe.old" -Force -ErrorAction SilentlyContinue
    }

    $Moved = $false
    for ($i = 0; $i -lt 5; $i++) {
        try {
            Move-Item -Path $ExtractedExe.FullName -Destination $TargetExe -Force
            $Moved = $true
            break
        } catch {
            Start-Sleep -Milliseconds 500
        }
    }

    if (-not $Moved) {
        throw "Failed to install nik.exe into $InstallDir. Ensure no process is locking nik.exe."
    }

    Remove-Item -Path $OldExe -Force -ErrorAction SilentlyContinue
} finally {
    Remove-Item -Path $TempWorkDir -Recurse -Force -ErrorAction SilentlyContinue
}

# 6. Store local uninstall.ps1, register in Windows Installed Apps (HKCU), and update PATH unless -BinOnly is set
$AlreadyInUserPath = $false
if (-not $BinOnly) {
    $LocalUninstallScript = Join-Path $NikrunHome "uninstall.ps1"
    if ($PSScriptRoot -and (Test-Path (Join-Path $PSScriptRoot "uninstall.ps1"))) {
        Copy-Item -Path (Join-Path $PSScriptRoot "uninstall.ps1") -Destination $LocalUninstallScript -Force
    } else {
        try {
            Invoke-WebRequest -Uri "$SiteBaseUrl/uninstall.ps1" -OutFile $LocalUninstallScript -UseBasicParsing
        } catch {
            try {
                Invoke-WebRequest -Uri "$RawFallbackBaseUrl/uninstall.ps1" -OutFile $LocalUninstallScript -UseBasicParsing
            } catch {
                Write-Warning "Could not save local uninstall.ps1 for offline Windows Settings uninstallation."
            }
        }
    }

    try {
        $RegPath = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Nikrun CLI"
        if (-not (Test-Path $RegPath)) {
            New-Item -Path $RegPath -Force | Out-Null
        }

        $TargetExe = Join-Path $InstallDir "nik.exe"
        Set-ItemProperty -Path $RegPath -Name "DisplayName" -Value "Nikrun CLI"
        Set-ItemProperty -Path $RegPath -Name "DisplayVersion" -Value $ReleaseTag
        Set-ItemProperty -Path $RegPath -Name "Publisher" -Value "Nikrun"
        Set-ItemProperty -Path $RegPath -Name "URLInfoAbout" -Value $SiteBaseUrl
        Set-ItemProperty -Path $RegPath -Name "DisplayIcon" -Value "$TargetExe,0"
        Set-ItemProperty -Path $RegPath -Name "InstallLocation" -Value $NikrunHome
        Set-ItemProperty -Path $RegPath -Name "UninstallString" -Value "powershell.exe -ExecutionPolicy Bypass -NoProfile -File `"$LocalUninstallScript`""
        Set-ItemProperty -Path $RegPath -Name "QuietUninstallString" -Value "powershell.exe -ExecutionPolicy Bypass -NoProfile -File `"$LocalUninstallScript`" -NonInteractive"
        Set-ItemProperty -Path $RegPath -Name "NoModify" -Value 1 -Type DWord
        Set-ItemProperty -Path $RegPath -Name "NoRepair" -Value 1 -Type DWord
    } catch {
        Write-Warning "Could not register Nikrun CLI under Windows Installed Apps: $($_.Exception.Message)"
    }

    # 7. Ensure ~/.nikrun/bin is on User PATH (segment-exact, no leading semicolons) and current session PATH
    $NormalizedInstallDir = $InstallDir.TrimEnd('\')
    $RawUserPath = [Environment]::GetEnvironmentVariable("PATH", "User")
    $UserPathEntries = @()
    if (-not [string]::IsNullOrWhiteSpace($RawUserPath)) {
        $UserPathEntries = @($RawUserPath -split ';' | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
    }

    foreach ($Entry in $UserPathEntries) {
        if ($Entry.Trim().TrimEnd('\') -ieq $NormalizedInstallDir) {
            $AlreadyInUserPath = $true
            break
        }
    }

    if (-not $AlreadyInUserPath) {
        Write-Host "Adding $InstallDir to User PATH..."
        $UpdatedUserPath = ($UserPathEntries + $InstallDir) -join ';'
        [Environment]::SetEnvironmentVariable("PATH", $UpdatedUserPath, "User")
    }

    $SessionEntries = @($env:Path -split ';' | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
    $AlreadyInSession = $false
    foreach ($Entry in $SessionEntries) {
        if ($Entry.Trim().TrimEnd('\') -ieq $NormalizedInstallDir) {
            $AlreadyInSession = $true
            break
        }
    }
    if (-not $AlreadyInSession) {
        $env:Path = "$InstallDir;$env:Path"
    }
}

$TargetExe = Join-Path $InstallDir "nik.exe"
Write-Host ""
if ($BinOnly) {
    Write-Host "Nikrun CLI ($ReleaseTag) installed to $TargetExe." -ForegroundColor Green
} elseif (-not $AlreadyInUserPath) {
    Write-Host "Nikrun CLI ($ReleaseTag) installed to $TargetExe." -ForegroundColor Green
    Write-Host "The 'nik' command is ready in this session (restart other open terminals to pick up PATH)."
} else {
    Write-Host "Nikrun CLI updated to $ReleaseTag ($TargetExe)." -ForegroundColor Green
}
