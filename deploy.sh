#!/bin/sh
# собирает папку deploy/ из рабочих файлов
cd "$(dirname "$0")" && rm -rf deploy && mkdir deploy && cp index.html _headers app.js styles.css deploy/ && cp -R fonts audio deploy/ && { [ -d vendor ] && [ -n "$(ls vendor | head -1)" ] && cp -R vendor deploy/; true; } && find deploy -name .DS_Store -delete
