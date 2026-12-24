#!/usr/bin/env bash
# ขึ้นเว็บ GitHub Pages จาก commit ล่าสุดของ main:  bash publish.sh   (ไม่ใช้บัญชี Google)
set -euo pipefail
cd "$(dirname "$0")"
node test.js >/dev/null
git fetch -q origin gh-pages; OLD="$(git rev-parse FETCH_HEAD)"
export GIT_INDEX_FILE="$(mktemp -u)"; trap 'rm -f "$GIT_INDEX_FILE"' EXIT
# ใช้รายชื่อไฟล์เว็บเดียวกับ Dockerfile
FILES="$(sed -n 's/^COPY \(index.html .*\) \/usr.*/\1/p' Dockerfile)"
git ls-tree -r HEAD -- $FILES vendor README.md | git update-index --add --index-info
git update-index --add --cacheinfo "100644,$(git hash-object -w --stdin </dev/null),.nojekyll"
TREE="$(git write-tree)"
[ "$TREE" = "$(git rev-parse "$OLD^{tree}")" ] && { echo "เว็บเป็นรุ่นล่าสุดอยู่แล้ว"; exit 0; }
git push origin "$(git commit-tree "$TREE" -p "$OLD" -m "Publish $(git rev-parse --short HEAD)" -m "${TRAILER:-}"):refs/heads/gh-pages"
