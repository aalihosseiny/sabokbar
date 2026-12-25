#!/usr/bin/env bash
# فایل‌های وب پروژه را به داخل نسخه اندروید می‌آورد.
set -e
cd "$(dirname "$0")"; rm -rf www; mkdir -p www/css www/js
cp ../index.html ../quick.html ../manifest.webmanifest www/; cp ../css/app.css www/css/; cp ../js/*.js www/js/; cp -r ../fonts ../icons www/
