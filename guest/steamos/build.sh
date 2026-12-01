#!/usr/bin/env bash
# SPDX-License-Identifier: GPL-2.0-or-later
# Copyright (C) 2026 unsteam contributors
# Import a personal Steam Frame disk. Keep the image outside the release tree.
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd)
out="$root/vendor/build/steamos"
if [[ $# != 1 || ! -f $1 ]]; then
    echo "Usage: $0 /path/to/Steam-Frame-recovery.img[.zip|.bz2]" >&2
    exit 2
fi
source_image=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
mkdir -p "$out"
tmp=$(mktemp -d "$out/.build.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
docker build --platform linux/arm64 -f "$root/guest/steamos/Dockerfile" --iidfile "$tmp/builder" "$root/guest"
digest=$(openssl dgst -sha256 -r "$source_image" | cut -d' ' -f1)
docker run --rm --platform linux/arm64 --network none \
    -v "$source_image:/input:ro" -v "$tmp:/output" "$(cat "$tmp/builder")" "$digest"
mv "$tmp/image.erofs" "$out/steamos.erofs"
echo "Built $out/steamos.erofs"
