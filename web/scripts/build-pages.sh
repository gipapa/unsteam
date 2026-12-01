#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Copyright (C) 2026 unsteam contributors
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd)
cd "$root"

mkdir -p "$root/vendor/build"
work=$(mktemp -d "$root/vendor/build/.pages.XXXXXXXX")
trap 'rm -r "$work"' EXIT
docker build --platform linux/arm64 --target games -f guest/steamos/Dockerfile --iidfile "$work/builder" guest
docker run --rm --network none --platform linux/arm64 --entrypoint tar "$(cat "$work/builder")" \
    -C /opt/game-build -cf - 2048 LICENSE | tar -xf - -C "$work"

# The published page reads Alpine and its matched kernel from the release mirror.
unset KW_KERNEL KW_DISTROS
export KW_KERNEL_RELEASE=v0.3.0-261130-3ef745b
export KW_PAGES_BASE="${KW_PAGES_BASE:-/unsteam/}" VITE_GAMES_PREVIEW=1
VITE_PAGES_2048_SHA=$(shasum -a 256 "$work/2048" | cut -d ' ' -f 1)
export VITE_PAGES_2048_SHA
pnpm build:web

site=$(mktemp -d "$root/vendor/build/pages-site.XXXXXXXX")
cp -R web/.output/public/. "$site/"
mkdir "$site/games"
cp "$work/2048" "$site/games/"
cp "$work/LICENSE" "$site/games/2048-LICENSE"
touch "$site/.nojekyll"
node --input-type=module - "$site" <<'JS'
import { readFileSync, writeFileSync } from "node:fs";
import render from "./web/.output/server/_chunks/renderer-template.mjs";

const response = render({ req: new Request(new URL(process.env.KW_PAGES_BASE, "http://localhost")) });
const html = response.body.replace(/<title>[^<]*<\/title>/, "<title>unsteam · Game library</title>");
writeFileSync(`${process.argv[2]}/index.html`, html);
const manifestFile = `${process.argv[2]}/manifest.webmanifest`;
const manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
manifest.id = manifest.start_url = manifest.scope = process.env.KW_PAGES_BASE;
manifest.name = manifest.short_name = "unsteam";
for (const icon of manifest.icons) icon.src = process.env.KW_PAGES_BASE + icon.src.slice(1);
writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + "\n");
JS
echo "GitHub Pages files: $site"
