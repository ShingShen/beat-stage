#!/bin/sh
# 重新產生根目錄的網站檔案。用法：sh src/build.sh
# 需要 npm、Python 3，以及 pip install fonttools brotli
set -e
cd "$(dirname "$0")"
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
(cd "$T" && npm pack @fontsource/wdxl-lubrifont-tc@6.0.1 --silent >/dev/null && tar xzf ./*.tgz)
python3 join.py "$T/page.html"
python3 make_local.py "$T/page.html" "$T/base.html" "$T/package/files" make_pwa.py
python3 make_pwa.py "$T/base.html" ..
