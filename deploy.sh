#!/bin/sh
# Собирает папку deploy/ из рабочих файлов. Без интерактивных шагов: работает и локально, и в сборке Cloudflare Pages
# (Build command: sh deploy.sh, Build output directory: deploy). Папка functions/ копироваться не должна —
# Pages берёт её из корня репозитория сам.
set -eu
cd "$(dirname "$0")"
rm -rf deploy
mkdir deploy
cp index.html _headers app.js clock.js auth.js space.js trainer.js openings.js assess.js styles.css privacy.html licenses.html redesign.js redesign.css brand.css pz.css redesign-config.js redesign-texts.js deploy/
# v2: дизайн-система, лендинг, тарифы, отдельные страницы (/pricing, /admin, /admin/stats), иконки и превью ссылок
cp ui.css v2.css v2.js nicks.js landing.js plans.json pricing.html pages.js favicon.svg favicon-32.png apple-touch-icon.png icon-192.png icon-512.png manifest.webmanifest og-image.png og-image-ru.png robots.txt deploy/
# реклама /?src=…: лёгкая страница с одной задачей (functions/index.js отдаёт её вместо приложения)
cp screen.html screen.js deploy/
cp -R fonts audio assets puzzles openings admin deploy/
rm -rf deploy/assets/src
if [ -d vendor ] && [ -n "$(ls vendor | head -1)" ]; then cp -R vendor deploy/; fi
find deploy -name .DS_Store -delete
# старый сервис-воркер (если где-то остался) удаляет сам себя: sw.js и service-worker.js
cp sw.js deploy/sw.js && cp sw.js deploy/service-worker.js
# версия по хешу: ссылки на js/css в HTML получают ?v=<хеш файла>, данные — <meta name="tb-data">
node scripts/stamp_build.mjs deploy
echo "deploy/: $(find deploy -type f | wc -l) файлов"
