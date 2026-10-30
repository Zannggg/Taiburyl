#!/bin/sh
# Собирает папку deploy/ из рабочих файлов. Без интерактивных шагов: работает и локально, и в сборке Cloudflare Pages
# (Build command: sh deploy.sh, Build output directory: deploy). Папка functions/ копироваться не должна —
# Pages берёт её из корня репозитория сам.
set -eu
cd "$(dirname "$0")"
rm -rf deploy
mkdir deploy
cp index.html _headers app.js auth.js styles.css privacy.html offer.html licenses.html deploy/
cp -R fonts audio deploy/
if [ -d vendor ] && [ -n "$(ls vendor | head -1)" ]; then cp -R vendor deploy/; fi
find deploy -name .DS_Store -delete
echo "deploy/: $(find deploy -type f | wc -l) файлов"
