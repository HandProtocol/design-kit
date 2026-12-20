# Your private profile

The public kit is generic. Your team's specifics (your apps and where they live, which reference fits which
client, voice rules, banned words, worked examples) go in `local/`, which is git-ignored. When `local/`
exists, Claude reads `local/README.md` first.

In a git clone it sits next to SKILL.md. Installed as a plugin, it sits in `~/.claude/design-kit/local`, so an update
can't wipe it. Moving from a clone to the plugin: `export` from the clone, then `import` with the plugin's copy.
That copies it; the old one stays where it is.

```bash
node scripts/profile.mjs status                 # what the profile holds, git-ignore and hook state
node scripts/profile.mjs export                 # → ~/design-kit-profile-YYYYMMDD.json (mode 600)
node scripts/profile.mjs export team.json.gz    # gzipped, wherever you like (refuses un-ignored paths in the repo)
node scripts/profile.mjs import team.json.gz    # → local/; stops if a file would change
node scripts/profile.mjs import team.json.gz --force   # overwrite, after backing local/ up to local-backups/<time>/
node scripts/profile.mjs check                  # the leak guard (exit 1 on any hit)
node scripts/profile.mjs hooks                  # pre-commit runs `check --staged`, pre-push runs `check`
```

An export contains client details: send it to a teammate privately and delete it after they import it.

`check` scans every file git would publish (tracked and untracked-but-not-ignored), every blob in the
history, the commit authors and messages, and your git identity, for the terms in `local/denylist.txt`
(plain words match case-insensitively as whole words; `re:` lines are regexes) and built-in patterns: home
directory paths, personal folders, email addresses (except `example.com` and GitHub noreply), API keys and
tokens (Anthropic/OpenAI, GitHub, AWS, Slack, Google, JWTs, private keys, `secret = "…"` assignments),
internal hostnames and private IP addresses. It also fails if `local/` is not ignored or is tracked.

Start a profile by hand: create `local/README.md` (an index of what's there), plus whichever of
`apps.md`, `surfaces.md`, `rules.md`, `examples.md` and `denylist.txt` you need.

`check` also reads your git name and email, because commits publish them. If it stops you on your own address, use
GitHub's private one: `git config user.email <id>+<name>@users.noreply.github.com`.
