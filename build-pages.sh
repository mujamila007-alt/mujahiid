#!/usr/bin/env bash
set -eu
mkdir -p dist
rm -f dist/_worker.js
cp --parents ocean.css pelajar.webp pelajar-orbit.webp index.html theme.{css,js} ai-web-config.js muja-ai.js muja-*.html logo-{canva,mujahiid}.png admin-{blk,metode-iklan,verifikasi}/index.html admin-blk/supabase-config.js {metode,blk,verifikasi-canva}/index.html verifikasi-canva/logo-mujahiid.png dist/
if grep -rEl 'gsk_[[:alnum:]]{20}|canva\.com/brand/join\?token=|sb_secret_|BEGIN .*PRIVATE KEY' dist; then exit 1; fi
npx --yes esbuild@0.25.12 pages-worker.js --bundle --format=esm --platform=browser --outfile=dist/_worker.js
node --check dist/_worker.js
