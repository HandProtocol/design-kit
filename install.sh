#!/usr/bin/env bash
# install.sh: set up the design kit's third-party tools.
#
#   ./install.sh                 clone the vendored repos (shallow) and apply the no-sandbox patch
#   ./install.sh --pinned        same, but check out the commits this kit was tested with
#   ./install.sh --patch         only (re-)apply the no-sandbox patch, e.g. after `getdesign.mjs update`
#   ./install.sh --link-skills   also link this kit and the vendored skills into ~/.claude/skills
#   ./install.sh --playwright    also prepare ~/.cache/design-kit with Playwright + Chromium (for /jury)
#   ./install.sh --nano-banana   also install the nano-banana-parallax pipeline's packages (sharp, @google/genai)
#                                so scripts/unstack.mjs and the vendored layer_pipeline.mjs can run
#
# Vendored repos go to $DESIGN_KIT (default ~/.claude/design-kit/vendor), the path the scripts expect.
# Nothing is cloned into this repo. Each repo keeps its own licence (see README.md).
set -euo pipefail

KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VENDOR="${DESIGN_KIT:-$HOME/.claude/design-kit/vendor}"
SKILLS="${CLAUDE_SKILLS:-$HOME/.claude/skills}"

# folder | repo | commit tested with (2026-12-02)
REPOS=(
  "awesome-design-md|https://github.com/VoltAgent/awesome-design-md|fcc7028"
  "site-clone|https://github.com/cth9191/site-clone|f01d396"
  "awwwards-jury|https://github.com/juliobsz/skills|65131d3"
  "taste-skill|https://github.com/Leonxlnx/taste-skill|952435f"
  "hallmark|https://github.com/Nutlope/hallmark|04977e1"
  "oil-motion|https://github.com/oil-oil/oil-motion|ac8e5a9"
  "animate|https://github.com/cth9191/animate|7e5eb56"
  "impeccable|https://github.com/pbakaus/impeccable|b539465"
  "chrome-devtools-mcp|https://github.com/ChromeDevTools/chrome-devtools-mcp|df9c241"
  "modern-web-guidance|https://github.com/GoogleChrome/modern-web-guidance|583b65a"
  "gemini-demolab|https://github.com/google-gemini/demolab|482f4ef"
  "stitch-skills|https://github.com/google-labs-code/stitch-skills|7a82e1b"
  "design-md-spec|https://github.com/google-labs-code/design.md|a99ad14"
  # films in code (tested 2026-12-11)
  "cinecode|https://github.com/sarpstar/cinecode|610a850"
  "every-frame-is-code|https://github.com/kiselas/every-frame-is-code|603357f"
  "marketing-videos|https://github.com/sub-level/marketing-videos|696073f"
  "cinematic-video-skill|https://github.com/mylxsw/cinematic-video-skill|0fbcccc"
  "video-motion-craft|https://github.com/vibegameengine/video-motion-craft|c17ab30"
  "escapement|https://github.com/Leonxlnx/escapement|02cf7a4"
  # AI search visibility (tested 2026-12-13)
  "openaeo|https://github.com/wespreadjam/openaeo|c2ceed6"
)

PINNED=0 PATCH_ONLY=0 LINK=0 PW=0 NB=0
for a in "$@"; do
  case "$a" in
    --pinned) PINNED=1 ;;
    --patch) PATCH_ONLY=1 ;;
    --link-skills) LINK=1 ;;
    --playwright) PW=1 ;;
    --nano-banana) NB=1 ;;
    -h|--help) sed -n '2,14p' "$0"; exit 0 ;;
    *) echo "unknown option: $a" >&2; exit 1 ;;
  esac
done

clone_all() {
  mkdir -p "$VENDOR"
  for row in "${REPOS[@]}"; do
    IFS='|' read -r dir url sha <<<"$row"
    if [ -d "$VENDOR/$dir/.git" ]; then
      echo "ok      $dir (already cloned)"
      continue
    fi
    if [ "$PINNED" = 1 ]; then
      # A short sha can't be fetched by itself, so take the full history and check the commit out.
      git clone --quiet "$url" "$VENDOR/$dir"
      git -C "$VENDOR/$dir" -c advice.detachedHead=false checkout --quiet "$sha"
      echo "cloned  $dir @ $sha"
    else
      git clone --quiet --depth 1 "$url" "$VENDOR/$dir"
      echo "cloned  $dir @ $(git -C "$VENDOR/$dir" rev-parse --short HEAD) (tested with $sha)"
    fi
  done
}

# The no-sandbox patch.
# awwwards-jury's browser.mjs launches Playwright's Chromium with its default sandbox. On machines where
# Chromium's own sandbox can't start (common on Linux without unprivileged user namespaces, in containers,
# and inside Claude Code's command sandbox) every /jury and /awwwards script then fails. The patch adds
# `--no-sandbox` and `chromiumSandbox: false` to each launch call, so the browser runs without Chromium's
# process sandbox. Only point these tools at sites you are willing to load in an unsandboxed browser.
# The edit is local to the vendored copy; `git -C "$VENDOR/awwwards-jury" diff` shows it, and
# `git -C "$VENDOR/awwwards-jury" checkout -- .` removes it.
patch_browser() {
  local n=0
  for f in "$VENDOR"/awwwards-jury/{awwwards,jury}/scripts/browser.mjs; do
    [ -f "$f" ] || continue
    node - "$f" <<'NODE'
const fs = require('fs');
const f = process.argv[2];
let s = fs.readFileSync(f, 'utf8');
if (s.includes('chromiumSandbox: false')) { console.log(`ok      ${f} (already patched)`); process.exit(0); }
const before = s;
s = s.replace("const args = ['--enable-unsafe-swiftshader'", "const args = ['--no-sandbox', '--enable-unsafe-swiftshader'")
     .replace('chromium.launch({ args })', 'chromium.launch({ args, chromiumSandbox: false })')
     .replace('chromium.launch({ executablePath, args })', 'chromium.launch({ executablePath, args, chromiumSandbox: false })')
     .replace('chromium.launch({ channel, args })', 'chromium.launch({ channel, args, chromiumSandbox: false })');
const launches = (s.match(/chromiumSandbox: false/g) || []).length;
if (s === before || !s.includes("'--no-sandbox'") || launches < 3) {
  console.error(`WARN    ${f}: upstream changed, patch not applied. Add --no-sandbox and chromiumSandbox: false to its chromium.launch calls by hand.`);
  process.exit(0);
}
s = s.replace("'--ignore-gpu-blocklist'];", "'--ignore-gpu-blocklist']; // design-kit patch: Chromium sandbox off (see install.sh)");
fs.writeFileSync(f, s);
console.log(`patched ${f}`);
NODE
    n=$((n + 1))
  done
  [ "$n" -gt 0 ] || echo "WARN    awwwards-jury not found under $VENDOR; nothing to patch"
}

link_skills() {
  mkdir -p "$SKILLS"
  local pairs=(
    "design-kit|$KIT_DIR"
    "clone-site|$VENDOR/site-clone/skills/clone-site"
    "dom-clone|$VENDOR/site-clone/skills/dom-clone"
    "shader-extract|$VENDOR/site-clone/skills/shader-extract"
    "remix-site|$VENDOR/site-clone/skills/remix-site"
    "jury|$VENDOR/awwwards-jury/jury"
  )
  for p in "${pairs[@]}"; do
    IFS='|' read -r name target <<<"$p"
    if [ -e "$SKILLS/$name" ] || [ -L "$SKILLS/$name" ]; then echo "skip    $SKILLS/$name (exists)"; continue; fi
    ln -s "$target" "$SKILLS/$name" && echo "linked  $SKILLS/$name -> $target"
  done
}

setup_playwright() {
  local dir="$HOME/.cache/design-kit"
  mkdir -p "$dir"
  if [ -d "$dir/node_modules/playwright" ]; then echo "ok      $dir/node_modules/playwright"; return; fi
  (cd "$dir" && npm init -y >/dev/null && npm install --silent playwright && npx playwright install chromium)
  echo "ready   $dir (run the jury scripts from here)"
}

setup_nano_banana() {
  local dir="$VENDOR/gemini-demolab/skills/nano-banana-parallax/scripts"
  [ -f "$dir/package.json" ] || { echo "WARN    $dir not found; clone gemini-demolab first"; return; }
  if [ -d "$dir/node_modules/sharp" ] && [ -d "$dir/node_modules/@google/genai" ]; then echo "ok      $dir/node_modules"; return; fi
  # --ignore-scripts: sharp ships prebuilt binaries; Playwright's browser comes from --playwright, not here.
  (cd "$dir" && npm install --silent --ignore-scripts --no-audit --no-fund)
  echo "ready   $dir (unstack.mjs and layer_pipeline.mjs; the API key stays in your env, never here)"
}

command -v git >/dev/null || { echo "git is required" >&2; exit 1; }
command -v node >/dev/null || { echo "node (18+) is required" >&2; exit 1; }

[ "$PATCH_ONLY" = 1 ] || clone_all
patch_browser
[ "$LINK" = 1 ] && link_skills
[ "$PW" = 1 ] && setup_playwright
[ "$NB" = 1 ] && setup_nano_banana
echo "done. Try: node \"$KIT_DIR/scripts/getdesign.mjs\" list"
