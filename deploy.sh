#!/bin/sh
# Собирает папку deploy/ из рабочих файлов. Без интерактивных шагов: работает и локально, и в сборке Cloudflare Pages
# (Build command: sh deploy.sh, Build output directory: deploy). Папка functions/ копироваться не должна —
# Pages берёт её из корня репозитория сам.
set -eu
cd "$(dirname "$0")"
rm -rf deploy
mkdir deploy
cp index.html _headers app.js auth.js space.js trainer.js openings.js assess.js styles.css privacy.html licenses.html redesign.js redesign.css brand.css pz.css redesign-config.js redesign-texts.js deploy/
cp -R fonts audio assets puzzles openings deploy/
rm -rf deploy/assets/src
if [ -d vendor ] && [ -n "$(ls vendor | head -1)" ]; then cp -R vendor deploy/; fi
find deploy -name .DS_Store -delete
echo "deploy/: $(find deploy -type f | wc -l) файлов"
