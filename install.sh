#!/usr/bin/env bash
# install.sh: fetch the outside tools the design kit uses. It says what it will download first.
#
#   ./install.sh                     the small core set, at the versions this kit was tested with
#   ./install.sh --only taste,scout  only these tools (names: node scripts/doctor.mjs)
#   ./install.sh --all               everything, films included
#   ./install.sh --dry-run           show what would be downloaded and its size, then stop (add to any of these)
#   ./install.sh --link-skills       with any of the above: also add the tools' own commands (/jury, /clone-site)
#   ./install.sh --playwright        the browser the capture and scoring tools use (about 350 MB)
#   ./install.sh --nano-banana       what the photo-layers tool needs
#   ./install.sh --update            move the tools you already have to this kit's tested versions
#   ./install.sh --patch             re-apply the no-sandbox patch
#   --latest                         with an install or --update: the newest version instead of the tested one
#
# --playwright, --nano-banana, --update and --patch used alone do only that.
# Tools go to $DESIGN_KIT (default ~/.claude/design-kit/vendor). Nothing is copied into this repo.
# Each one keeps its own licence (catalog.json). If anything fails, the rest still runs and the exit code is 1.
set -euo pipefail

KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VENDOR="${DESIGN_KIT:-$HOME/.claude/design-kit/vendor}"
SKILLS="${CLAUDE_SKILLS:-$HOME/.claude/skills}"
LIB="$KIT_DIR/scripts/lib"
export GIT_TERMINAL_PROMPT=0

WANT="" ALONE=0 LATEST=0 DRY=0 LINK=0 PW=0 NB=0 UPDATE=0 PATCH=0
while [ $# -gt 0 ]; do
  case "$1" in
    --all) WANT=all ;;
    --only) shift; WANT="${1:-}"; [ -n "$WANT" ] || { echo "--only needs a tool name" >&2; exit 1; } ;;
    --only=*) WANT="${1#--only=}" ;;
    --dry-run) DRY=1 ;;
    --latest) LATEST=1 ;;
    --pinned) ;; # the default now; kept so older instructions still work
    --link-skills) LINK=1 ;;
    --playwright) PW=1 ALONE=1 ;;
    --nano-banana) NB=1 ALONE=1 ;;
    --update) UPDATE=1 ALONE=1 ;;
    --patch) PATCH=1 ALONE=1 ;;
    -h|--help) sed -n '2,19p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "unknown option: $1 (see ./install.sh --help)" >&2; exit 1 ;;
  esac
  shift
done
# Nothing named: the core set, unless only single jobs were asked for.
if [ -z "$WANT" ] && { [ "$ALONE" = 0 ] || [ "$LINK" = 1 ]; } && [ "$UPDATE" = 0 ]; then WANT=core; fi

command -v git >/dev/null || { echo "git is required" >&2; exit 1; }
command -v node >/dev/null || { echo "Node 18 or newer is required: https://nodejs.org" >&2; exit 1; }

FAILED=()
fail() { echo "FAILED  $1" >&2; FAILED+=("$1"); }

# fetch_into <folder> <url> <commit>: downloads that one version only, not the history.
fetch_into() {
  local dir="$1" url="$2" ref="$3"
  [ "$LATEST" = 1 ] && ref=HEAD
  git -C "$dir" fetch --quiet --depth 1 "$url" "$ref" &&
    git -C "$dir" -c advice.detachedHead=false checkout --quiet FETCH_HEAD
}

install_one() {
  local name="$1" url="$2" commit="$3" dest="$VENDOR/$1" tmp have
  if [ -d "$dest/.git" ]; then
    have="$(git -C "$dest" rev-parse HEAD)"
    if [ "$have" = "$commit" ]; then echo "ok      $name"
    else echo "ok      $name (you have ${have:0:7}, this kit was tested with ${commit:0:7}: ./install.sh --update)"; fi
    return
  fi
  # Build it beside the final folder, so an interrupted download never looks like an installed tool.
  tmp="$VENDOR/.new-$name"; rm -rf "$tmp"; mkdir -p "$tmp"
  if git -C "$tmp" init --quiet && git -C "$tmp" remote add origin "$url" && fetch_into "$tmp" "$url" "$commit" && mv "$tmp" "$dest"; then
    echo "added   $name @ $(git -C "$dest" rev-parse --short HEAD)"
  else rm -rf "$tmp"; fail "$name: could not download $url"; fi
}

JURY_FILES=(awwwards/scripts/browser.mjs jury/scripts/browser.mjs)

# Put the jury's two patched files back to their originals, but only when our patch is their only change.
unpatch_jury() {
  local dir="$VENDOR/awwwards-jury" f orig
  orig="$(mktemp)"
  for f in "${JURY_FILES[@]}"; do
    git -C "$dir" show "HEAD:$f" > "$orig" 2>/dev/null || continue
    if node "$LIB/patch-browser.mjs" --only-ours "$dir/$f" "$orig"; then git -C "$dir" checkout --quiet -- "$f"; fi
  done
  rm -f "$orig"
}

update_one() {
  local name="$1" url="$2" commit="$3" dest="$VENDOR/$1" before after
  [ -d "$dest/.git" ] || return 0
  before="$(git -C "$dest" rev-parse HEAD)"
  if [ "$LATEST" = 0 ] && [ "$before" = "$commit" ]; then echo "ok      $name"; return 0; fi
  [ "$name" = awwwards-jury ] && unpatch_jury
  if [ -n "$(git -C "$dest" status --porcelain --untracked-files=no)" ]; then
    fail "$name: you changed files in $dest, so it was left alone"; return 0
  fi
  if fetch_into "$dest" "$url" "$commit"; then
    after="$(git -C "$dest" rev-parse HEAD)"
    if [ "$before" = "$after" ]; then echo "ok      $name"; else echo "updated $name ${before:0:7} → ${after:0:7}"; fi
  else fail "$name: could not update from $url"; fi
}

# The no-sandbox patch.
# awwwards-jury's browser.mjs starts Chromium with its own sandbox. That can't start on many Linux setups,
# in containers or inside Claude Code's command sandbox, and every /jury and /awwwards script then fails.
# The patch adds `--no-sandbox` and `chromiumSandbox: false` to each launch call. Only point these tools at
# sites you are willing to load in an unsandboxed browser. `git -C "$VENDOR/awwwards-jury" diff` shows the
# edit and `git -C "$VENDOR/awwwards-jury" checkout -- .` removes it.
patch_jury() {
  local f files=()
  for f in "${JURY_FILES[@]}"; do [ -f "$VENDOR/awwwards-jury/$f" ] && files+=("$VENDOR/awwwards-jury/$f"); done
  if [ ${#files[@]} -eq 0 ]; then
    if [ "$PATCH" = 1 ]; then fail "patch: awwwards-jury is not installed (./install.sh --only jury)"; fi
    return 0
  fi
  node "$LIB/patch-browser.mjs" "${files[@]}" || fail "patch: awwwards-jury"
}

link_one() {
  local name="$1" target="$2"
  if [ -e "$SKILLS/$name" ]; then echo "skip    /$name (you already have one)"; return; fi
  if [ -L "$SKILLS/$name" ]; then fail "/$name: $SKILLS/$name points to a folder that is gone. Remove it, then run this again"; return; fi
  ln -s "$target" "$SKILLS/$name" && echo "linked  /$name"
}

link_skills() {
  mkdir -p "$SKILLS"
  # Installed as a plugin, Claude Code already loads the kit: linking it too would load it twice.
  if [ -e "$KIT_DIR/.git" ]; then link_one design-kit "$KIT_DIR"; fi
  local folder name sub
  while IFS='|' read -r folder name sub; do
    if [ -d "$VENDOR/$folder/$sub" ]; then link_one "$name" "$VENDOR/$folder/$sub"; fi
  done < <(node "$LIB/catalog.mjs" links)
}

setup_playwright() {
  local dir="$HOME/.cache/design-kit"
  mkdir -p "$dir"
  if [ ! -d "$dir/node_modules/playwright" ]; then
    (cd "$dir" && { [ -f package.json ] || echo '{"private":true}' > package.json; } && npm install --silent --no-audit --no-fund playwright) ||
      { fail "Playwright: npm install did not work in $dir"; return 0; }
  fi
  if (cd "$dir" && node node_modules/playwright/cli.js install chromium); then echo "ready   browser ($dir)"
  else fail "Playwright: could not download Chromium"; fi
}

setup_nano_banana() {
  local dir="$VENDOR/gemini-demolab/skills/nano-banana-parallax/scripts"
  [ -f "$dir/package.json" ] || { fail "photo layers: $dir is missing"; return 0; }
  if [ -d "$dir/node_modules/sharp" ] && [ -d "$dir/node_modules/@google/genai" ]; then echo "ok      photo layers"; return 0; fi
  # --ignore-scripts: sharp ships prebuilt binaries, and the browser comes from --playwright.
  if (cd "$dir" && npm install --silent --ignore-scripts --no-audit --no-fund); then
    echo "ready   photo layers (the paid step reads GEMINI_API_KEY from your environment; never put it here)"
  else fail "photo layers: npm install did not work in $dir"; fi
}

if [ "$NB" = 1 ]; then WANT="${WANT:+$WANT,}photo-layers"; fi

if [ -n "$WANT" ]; then
  rows="$(node "$LIB/catalog.mjs" rows "$WANT")"
  new="" total=0
  while IFS='|' read -r name url commit mb; do
    [ -n "$name" ] || continue
    if [ ! -d "$VENDOR/$name/.git" ]; then new="$new  $name (${mb} MB)"$'\n'; total="$(node -p "($total + $mb).toFixed(1)")"; fi
  done <<<"$rows"
  if [ -n "$new" ]; then printf 'To download, about %s MB in all:\n%s' "$total" "$new"
  elif [ -n "$rows" ]; then echo "Nothing to download: you already have these."
  else echo "Nothing to download for that choice: node scripts/doctor.mjs shows what it needs."; fi
fi
if [ "$DRY" = 1 ]; then echo "Dry run: nothing was changed."; exit 0; fi

if [ -n "$WANT" ]; then
  mkdir -p "$VENDOR"
  while IFS='|' read -r name url commit mb; do [ -z "$name" ] || install_one "$name" "$url" "$commit"; done <<<"$rows"
fi
if [ "$UPDATE" = 1 ]; then
  while IFS='|' read -r name url commit mb; do update_one "$name" "$url" "$commit"; done < <(node "$LIB/catalog.mjs" rows all)
fi
if [ -n "$WANT" ] || [ "$UPDATE" = 1 ] || [ "$PATCH" = 1 ]; then patch_jury; fi
if [ "$LINK" = 1 ]; then link_skills; fi
if [ "$PW" = 1 ]; then setup_playwright; fi
if [ "$NB" = 1 ]; then setup_nano_banana; fi

if [ ${#FAILED[@]} -gt 0 ]; then
  echo; echo "${#FAILED[@]} thing(s) did not work:" >&2; printf '  %s\n' "${FAILED[@]}" >&2; exit 1
fi
echo "Done. See what is ready: node \"$KIT_DIR/scripts/doctor.mjs\""
