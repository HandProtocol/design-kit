#!/usr/bin/env bash
# A real first run, as a new person: empty home folder, the README's commands, then one page captured.
# Needs the network and downloads about 350 MB. Everything goes in a temporary folder that is removed after.
#   bash tests/first-run.sh [url]
set -euo pipefail
KIT="$(cd "$(dirname "$0")/.." && pwd)"
H="$(mktemp -d)"; trap 'rm -rf "$H"' EXIT
run() { env -i PATH="$PATH" HOME="$H" LANG=C.UTF-8 ${https_proxy:+https_proxy="$https_proxy"} "$@"; }
cd "$H"
run bash "$KIT/install.sh" --link-skills --playwright
run node "$KIT/scripts/getdesign.mjs" list fintech > brands.txt
grep -q stripe brands.txt
run node "$KIT/scripts/scout.mjs" capture "${1:-https://example.com}" --pages 1
shots="$(find "$H/design-library" -type f \( -name '*.png' -o -name '*.jpg' \) | wc -l)"
[ "$shots" -ge 2 ] || { echo "expected a desktop and a phone picture, found $shots" >&2; exit 1; }
run node "$KIT/scripts/doctor.mjs" --level new
run node "$KIT/scripts/doctor.mjs" --json | node -e 'const r=JSON.parse(require("fs").readFileSync(0,"utf8")).filter(t=>t.set==="core"&&t.status!=="ready");if(r.length){console.error("core not ready:",r);process.exit(1)}'
echo "First run works."
