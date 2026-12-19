#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIST_DIR="$(dirname "$SCRIPT_DIR")/dist"
mkdir -p "$DIST_DIR" "$SCRIPT_DIR/embed"

cd "$SCRIPT_DIR"

echo "[1/4] Generating 100% offline standalone HTML..."
node build_offline_html.mjs

echo "[2/4] Generating multi-resolution solaris-viper icon..."
node gen_icon.mjs

echo "[3/4] Embedding Windows manifest + icon resource..."
./tools/rsrc -arch amd64 -manifest solaris_viper.exe.manifest -ico solaris_viper.ico -o rsrc_windows_amd64.syso

echo "[4/4] Cross-compiling standalone 64-bit Windows GUI executable..."
GOPROXY=off CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -ldflags="-H windowsgui -s -w" -o "$DIST_DIR/solaris-viper.exe" .

echo "BUILD_COMPLETE: $DIST_DIR/solaris-viper.exe"
ls -lh "$DIST_DIR/solaris-viper.exe"
