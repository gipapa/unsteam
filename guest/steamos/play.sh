#!/usr/bin/env bash
# SPDX-License-Identifier: GPL-2.0-or-later
# Copyright (C) 2026 unsteam contributors
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd)
if [[ -n ${npm_node_execpath:-} ]]; then
    export PATH="$(dirname "$npm_node_execpath"):$PATH"
fi
export KW_DISTROS="$root/vendor/build/steamos"
if [[ $# != 0 ]]; then
    "$root/guest/steamos/build.sh" "$@"
elif [[ ! -f "$KW_DISTROS/steamos.erofs" ]]; then
    echo "For the first run, use pnpm play /path/to/Steam-Frame-recovery.img.zip" >&2
    echo "Valve's Steam Frame download: https://store.steampowered.com/steamos/download/?ver=steamframe" >&2
    exit 2
fi

# A source build may already have a compatible kernel. For a fresh checkout,
# use the matching upstream release bundle (its initramfs contains kwbox).
export KW_KERNEL="${KW_KERNEL:-$root/vendor/build/bundle/unkernel.wasm}"
if [[ ! -f "$KW_KERNEL" ]]; then
    dir=$(dirname "$KW_KERNEL")
    mkdir -p "$dir"
    temp=$(mktemp "$dir/.kernel.XXXXXXXX")
    trap 'rm -f "$temp"' EXIT
    curl -fL --retry 3 -o "$temp" https://github.com/pithings/unkernel/releases/download/v0.3.0-261130-3ef745b/unkernel.wasm
    sum=$(openssl dgst -sha256 -r "$temp" | cut -d' ' -f1)
    [[ $sum == a0a4efd7c0d321fab7fb1d287659550586fc7aad0cd41c645fe0e3f090ba12ab ]] || { echo "Kernel checksum mismatch" >&2; exit 1; }
    mv "$temp" "$KW_KERNEL"
fi
exec pnpm -C "$root/web" dev --host 127.0.0.1 --port 8090 --strictPort
