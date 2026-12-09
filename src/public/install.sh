#!/usr/bin/env bash
set -euo pipefail

CHANNEL="${NIKRUN_CHANNEL:-stable}"
VERSION="${NIKRUN_VERSION:-}"
BIN_ONLY=0
case "${NIKRUN_BIN_ONLY-${NIKRUN_NO_MODIFY_PATH:-}}" in
    1|true|TRUE|yes|YES) BIN_ONLY=1 ;;
esac

while [ $# -gt 0 ]; do
    case "$1" in
        -c|--channel)
            CHANNEL="${2:-}"
            shift 2
            ;;
        -v|--version)
            VERSION="${2:-}"
            shift 2
            ;;
        --bin-only|--no-modify-path)
            BIN_ONLY=1
            shift
            ;;
        -h|--help)
            echo "Usage: install.sh [-c|--channel <stable|insider>] [-v|--version <version>] [--bin-only]"
            exit 0
            ;;
        *)
            echo "Error: Unknown option '$1'" >&2
            exit 1
            ;;
    esac
done

if [ "$CHANNEL" != "stable" ] && [ "$CHANNEL" != "insider" ]; then
    echo "Error: Invalid channel '$CHANNEL' (expected 'stable' or 'insider')." >&2
    exit 1
fi

REPO="nikrun/cli"
RELEASE_BASE_URL="https://github.com/$REPO/releases/download"
SITE_BASE_URL="https://nikrun.dev"
RAW_FALLBACK_BASE_URL="https://raw.githubusercontent.com/nikrun/web/main/src/public"

# 1. Detect host OS & CPU (including Apple Silicon running under Rosetta 2)
RAW_OS="$(uname -s)"
case "$RAW_OS" in
    Linux*)  TARGET_OS="linux" ;;
    Darwin*) TARGET_OS="darwin" ;;
    *)
        echo "Error: Unsupported operating system '$RAW_OS'." >&2
        exit 1
        ;;
esac

RAW_ARCH="$(uname -m)"
if [ "$TARGET_OS" = "darwin" ] && [ "$RAW_ARCH" = "x86_64" ]; then
    if sysctl -n hw.optional.arm64 2>/dev/null | grep -q '^1$'; then
        RAW_ARCH="arm64"
    fi
fi

case "$RAW_ARCH" in
    x86_64|amd64)   TARGET_CPU="x86_64" ;;
    aarch64|arm64)  TARGET_CPU="aarch64" ;;
    *)
        echo "Error: Unsupported CPU architecture '$RAW_ARCH'." >&2
        exit 1
        ;;
esac

TRIPLET="${TARGET_CPU}-${TARGET_OS}"

# HTTP helper supporting curl or wget
fetch_url() {
    local url="$1"
    if command -v curl >/dev/null 2>&1; then
        curl -fsSL -H "User-Agent: nikrun-installer" "$url"
    elif command -v wget >/dev/null 2>&1; then
        wget -qO- --header="User-Agent: nikrun-installer" "$url"
    else
        echo "Error: Either 'curl' or 'wget' is required." >&2
        exit 1
    fi
}

download_file() {
    local url="$1"
    local dest="$2"
    if command -v curl >/dev/null 2>&1; then
        curl -fsSL -H "User-Agent: nikrun-installer" "$url" -o "$dest"
    elif command -v wget >/dev/null 2>&1; then
        wget -qO "$dest" --header="User-Agent: nikrun-installer" "$url"
    else
        echo "Error: Either 'curl' or 'wget' is required." >&2
        exit 1
    fi
}

# 2. Resolve target release tag from the static channel index (no GitHub REST API calls)
echo "Resolving Nikrun CLI release ($CHANNEL channel, $TRIPLET)..."

INDEX_JSON="$(fetch_url "${RELEASE_BASE_URL}/channels/index.json" 2>/dev/null || true)"
if [ -z "$INDEX_JSON" ]; then
    echo "Error: Failed to fetch Nikrun CLI channel index from ${RELEASE_BASE_URL}/channels/index.json." >&2
    exit 1
fi

TRIMMED_VER="$(printf '%s' "$VERSION" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
RELEASE_TAG=""

if command -v python3 >/dev/null 2>&1; then
    RELEASE_TAG="$(printf '%s' "$INDEX_JSON" | python3 -c '
import json, sys

data = json.load(sys.stdin)
channel = sys.argv[1]
version = sys.argv[2].strip()

if version:
    clean = version[1:] if version.startswith("v") else version
    norm = "v" + clean
    releases = data.get("releases") or []

    # Priority 1: exact tag match across all channels
    for rel in releases:
        if rel.get("tag") == version:
            print(rel["tag"])
            sys.exit(0)

    # Priority 2: version/prefix match in the selected channel
    for rel in releases:
        tag = rel.get("tag", "")
        if rel.get("channel") == channel and (
            tag == norm or rel.get("version") == clean or tag.startswith(norm + "-")
        ):
            print(tag)
            sys.exit(0)

    # Priority 3: version/prefix match across any channel
    for rel in releases:
        tag = rel.get("tag", "")
        if tag == norm or rel.get("version") == clean or tag.startswith(norm + "-"):
            print(tag)
            sys.exit(0)
else:
    tag = (data.get("channels") or {}).get(channel) or ""
    if tag:
        print(tag)
' "$CHANNEL" "$TRIMMED_VER" 2>/dev/null || true)"
else
    # Pure POSIX awk fallback when python3 is unavailable (compatible with GNU, mawk, BusyBox, and BSD awk)
    RELEASE_TAG="$(printf '%s' "$INDEX_JSON" | awk -v channel="$CHANNEL" -v version="$TRIMMED_VER" '
    function json_str(s, key,    pat, p, rest, q) {
        pat = "\"" key "\""
        p = index(s, pat)
        while (p > 0) {
            rest = substr(s, p + length(pat))
            sub(/^[ \t\r\n]*/, "", rest)
            if (substr(rest, 1, 1) == ":") {
                rest = substr(rest, 2)
                sub(/^[ \t\r\n]*/, "", rest)
                if (substr(rest, 1, 1) == "\"") {
                    rest = substr(rest, 2)
                    q = index(rest, "\"")
                    if (q > 0) return substr(rest, 1, q - 1)
                }
                return ""
            }
            s = rest
            p = index(s, pat)
        }
        return ""
    }
    function extract_block(s, key, open_ch, close_ch,    pat, p, rest, b_start, b_end) {
        pat = "\"" key "\""
        p = index(s, pat)
        while (p > 0) {
            rest = substr(s, p + length(pat))
            sub(/^[ \t\r\n]*/, "", rest)
            if (substr(rest, 1, 1) == ":") {
                rest = substr(rest, 2)
                b_start = index(rest, open_ch)
                if (b_start > 0) {
                    rest = substr(rest, b_start + 1)
                    b_end = index(rest, close_ch)
                    if (b_end > 0) return substr(rest, 1, b_end - 1)
                }
                return ""
            }
            s = rest
            p = index(s, pat)
        }
        return ""
    }
    {
        doc = doc " " $0
    }
    END {
        gsub(/[\r\n]/, " ", doc)
        if (version == "") {
            ch_block = extract_block(doc, "channels", "{", "}")
            if (ch_block != "") {
                tag = json_str(ch_block, channel)
                if (tag != "") print tag
            }
            exit 0
        }

        clean = version
        if (substr(clean, 1, 1) == "v") clean = substr(clean, 2)
        norm = "v" clean

        rel_block = extract_block(doc, "releases", "[", "]")
        n = split(rel_block, objs, "}")
        exact = ""; pref = ""; any = ""
        for (i = 1; i <= n; i++) {
            obj = objs[i]
            tag = json_str(obj, "tag")
            if (tag == "") continue
            ver = json_str(obj, "version")
            ch = json_str(obj, "channel")
            if (tag == version) {
                exact = tag
                break
            }
            is_match = (tag == norm || ver == clean || index(tag, norm "-") == 1)
            if (is_match) {
                if (ch == channel && pref == "") pref = tag
                if (any == "") any = tag
            }
        }
        if (exact != "") print exact
        else if (pref != "") print pref
        else if (any != "") print any
    }
    ' 2>/dev/null || true)"
fi

if [ -z "$RELEASE_TAG" ] && [ -n "$TRIMMED_VER" ]; then
    case "$TRIMMED_VER" in
        */*|*\\*) ;;
        *) RELEASE_TAG="$TRIMMED_VER" ;;
    esac
fi

if [ -z "$RELEASE_TAG" ]; then
    if [ -n "$TRIMMED_VER" ]; then
        echo "Error: Release version '$VERSION' was not found in github.com/$REPO/releases." >&2
    else
        echo "Error: No release found for '$CHANNEL' channel in github.com/$REPO/releases." >&2
    fi
    exit 1
fi

# 3. Fetch per-release manifest.json for archive URL & mandatory SHA-256 checksum
MANIFEST_JSON="$(fetch_url "${RELEASE_BASE_URL}/${RELEASE_TAG}/manifest.json" 2>/dev/null || true)"
if [ -z "$MANIFEST_JSON" ]; then
    if [ -n "$TRIMMED_VER" ]; then
        echo "Error: Release version '$VERSION' was not found in github.com/$REPO/releases." >&2
    else
        echo "Error: Failed to download manifest.json for release '$RELEASE_TAG'." >&2
    fi
    exit 1
fi

ASSET_NAME="nikrun-cli-${RELEASE_TAG}-${TRIPLET}.zip"
EXPECTED_SHA256=""

if command -v python3 >/dev/null 2>&1; then
    PARSED_MANIFEST="$(printf '%s' "$MANIFEST_JSON" | python3 -c '
import json, sys
data = json.load(sys.stdin)
dl = (data.get("nikrun-cli") or {}).get("downloads") or {}
info = dl.get(sys.argv[1])
if isinstance(info, dict):
    print((info.get("url") or "").strip())
    print((info.get("sha256") or "").strip().lower())
' "$TRIPLET" 2>/dev/null || true)"
    if [ -n "$PARSED_MANIFEST" ]; then
        PARSED_URL="$(printf '%s\n' "$PARSED_MANIFEST" | sed -n '1p')"
        EXPECTED_SHA256="$(printf '%s\n' "$PARSED_MANIFEST" | sed -n '2p')"
        if [ -n "$PARSED_URL" ]; then
            ASSET_NAME="$PARSED_URL"
        fi
    fi
else
    PARSED_MANIFEST="$(printf '%s' "$MANIFEST_JSON" | awk -v triplet="$TRIPLET" '
    function json_str(s, key,    pat, p, rest, q) {
        pat = "\"" key "\""
        p = index(s, pat)
        while (p > 0) {
            rest = substr(s, p + length(pat))
            sub(/^[ \t\r\n]*/, "", rest)
            if (substr(rest, 1, 1) == ":") {
                rest = substr(rest, 2)
                sub(/^[ \t\r\n]*/, "", rest)
                if (substr(rest, 1, 1) == "\"") {
                    rest = substr(rest, 2)
                    q = index(rest, "\"")
                    if (q > 0) return substr(rest, 1, q - 1)
                }
                return ""
            }
            s = rest
            p = index(s, pat)
        }
        return ""
    }
    {
        doc = doc " " $0
    }
    END {
        gsub(/[\r\n]/, " ", doc)
        pat = "\"" triplet "\""
        p = index(doc, pat)
        while (p > 0) {
            rest = substr(doc, p + length(pat))
            sub(/^[ \t\r\n]*/, "", rest)
            if (substr(rest, 1, 1) == ":") {
                rest = substr(rest, 2)
                b_start = index(rest, "{")
                if (b_start > 0) {
                    rest = substr(rest, b_start + 1)
                    b_end = index(rest, "}")
                    if (b_end > 0) {
                        obj = substr(rest, 1, b_end - 1)
                        print json_str(obj, "url")
                        print tolower(json_str(obj, "sha256"))
                    }
                }
                exit 0
            }
            doc = rest
            p = index(doc, pat)
        }
    }
    ' 2>/dev/null || true)"
    if [ -n "$PARSED_MANIFEST" ]; then
        PARSED_URL="$(printf '%s\n' "$PARSED_MANIFEST" | sed -n '1p')"
        EXPECTED_SHA256="$(printf '%s\n' "$PARSED_MANIFEST" | sed -n '2p')"
        if [ -n "$PARSED_URL" ]; then
            ASSET_NAME="$PARSED_URL"
        fi
    fi
fi

if ! printf '%s' "$EXPECTED_SHA256" | grep -Eq '^[0-9a-f]{64}$'; then
    echo "Error: Missing or invalid SHA-256 checksum for target '$TRIPLET' in release '$RELEASE_TAG' manifest.json." >&2
    exit 1
fi

case "$ASSET_NAME" in
    http://*|https://*) DOWNLOAD_URL="$ASSET_NAME" ;;
    *) DOWNLOAD_URL="${RELEASE_BASE_URL}/${RELEASE_TAG}/${ASSET_NAME}" ;;
esac

# 4. Download, verify SHA-256, and extract in temporary workspace
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

TMP_ZIP="$TMP_DIR/nik.zip"
EXTRACT_DIR="$TMP_DIR/extracted"
mkdir -p "$EXTRACT_DIR"

echo "Downloading Nikrun CLI $RELEASE_TAG ($TRIPLET)..."
download_file "$DOWNLOAD_URL" "$TMP_ZIP"

ACTUAL_SHA256=""
if command -v sha256sum >/dev/null 2>&1; then
    ACTUAL_SHA256="$(sha256sum "$TMP_ZIP" | awk '{print tolower($1)}')"
elif command -v shasum >/dev/null 2>&1; then
    ACTUAL_SHA256="$(shasum -a 256 "$TMP_ZIP" | awk '{print tolower($1)}')"
elif command -v openssl >/dev/null 2>&1; then
    ACTUAL_SHA256="$(openssl dgst -sha256 "$TMP_ZIP" | awk '{print tolower($NF)}')"
else
    echo "Error: One of 'sha256sum', 'shasum', or 'openssl' is required to verify SHA-256 checksums." >&2
    exit 1
fi

if [ -z "$ACTUAL_SHA256" ] || [ "$ACTUAL_SHA256" != "$EXPECTED_SHA256" ]; then
    echo "Error: SHA-256 checksum mismatch! Expected $EXPECTED_SHA256, got $ACTUAL_SHA256." >&2
    exit 1
fi
echo "Verified SHA-256 checksum (${ACTUAL_SHA256:0:12}...)."

if command -v unzip >/dev/null 2>&1; then
    unzip -q "$TMP_ZIP" -d "$EXTRACT_DIR"
elif command -v python3 >/dev/null 2>&1; then
    python3 -m zipfile -e "$TMP_ZIP" "$EXTRACT_DIR"
elif command -v bsdtar >/dev/null 2>&1; then
    bsdtar -xf "$TMP_ZIP" -C "$EXTRACT_DIR"
else
    echo "Error: 'unzip' (or 'python3') is required to extract the CLI archive." >&2
    exit 1
fi

EXTRACTED_BIN="$(find "$EXTRACT_DIR" -type f -name "nik" | head -n 1)"
if [ -z "$EXTRACTED_BIN" ]; then
    echo "Error: Archive did not contain the 'nik' executable." >&2
    exit 1
fi

# 5. Install to ~/.nikrun/bin (or $NIKRUN_HOME/bin)
NIKRUN_HOME_DIR="${NIKRUN_HOME:-$HOME/.nikrun}"
INSTALL_DIR="$NIKRUN_HOME_DIR/bin"
mkdir -p "$INSTALL_DIR"

if command -v pkill >/dev/null 2>&1; then
    pkill -x "nik" >/dev/null 2>&1 || true
elif command -v killall >/dev/null 2>&1; then
    killall "nik" >/dev/null 2>&1 || true
fi

mv -f "$EXTRACTED_BIN" "$INSTALL_DIR/nik"
chmod +x "$INSTALL_DIR/nik"

# Save local uninstall.sh copy for interactive user installs
if [ "$BIN_ONLY" -eq 0 ]; then
    LOCAL_UNINSTALL="$NIKRUN_HOME_DIR/uninstall.sh"
    if ! download_file "$SITE_BASE_URL/uninstall.sh" "$LOCAL_UNINSTALL" 2>/dev/null; then
        download_file "$RAW_FALLBACK_BASE_URL/uninstall.sh" "$LOCAL_UNINSTALL" 2>/dev/null || true
    fi
    if [ -f "$LOCAL_UNINSTALL" ]; then
        chmod +x "$LOCAL_UNINSTALL"
    fi
fi

# 6. Idempotent user shell PATH configuration
PATH_EXPORT_PATH="$INSTALL_DIR"
if [ "$NIKRUN_HOME_DIR" = "$HOME/.nikrun" ]; then
    PATH_EXPORT_PATH="\$HOME/.nikrun/bin"
fi

UPDATED_PROFILES=()
if [ "$BIN_ONLY" -eq 0 ]; then
    case ":$PATH:" in
        *":$INSTALL_DIR:"*) ;;
        *)
            MARKER_START="# >>> nikrun >>>"
            MARKER_END="# <<< nikrun <<<"
            PROFILE_TARGETS=("$HOME/.zshrc" "$HOME/.bashrc" "$HOME/.profile")
            TOUCHED_ANY=0

            for rc in "${PROFILE_TARGETS[@]}"; do
                if [ -f "$rc" ]; then
                    TOUCHED_ANY=1
                    if ! grep -Fq "$MARKER_START" "$rc" 2>/dev/null; then
                        printf '\n%s\nexport PATH="%s:$PATH"\n%s\n' "$MARKER_START" "$PATH_EXPORT_PATH" "$MARKER_END" >> "$rc"
                        UPDATED_PROFILES+=("$rc")
                    fi
                fi
            done

            if [ "$TOUCHED_ANY" -eq 0 ]; then
                printf '%s\nexport PATH="%s:$PATH"\n%s\n' "$MARKER_START" "$PATH_EXPORT_PATH" "$MARKER_END" >> "$HOME/.profile"
                UPDATED_PROFILES+=("$HOME/.profile")
            fi
            ;;
    esac
fi

echo ""
echo "Nikrun CLI ($RELEASE_TAG) installed to $INSTALL_DIR/nik."
if [ "${#UPDATED_PROFILES[@]}" -gt 0 ]; then
    echo "Added $INSTALL_DIR to PATH in: ${UPDATED_PROFILES[*]}"
    echo "Restart your shell or run: export PATH=\"$INSTALL_DIR:\$PATH\""
fi
