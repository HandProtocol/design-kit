# What's new

## 1.0.0 (not released yet)

- **See what you have.** `node scripts/doctor.mjs` lists every tool as ready or needing setup, says which cost money,
  and gives the next step. `--level new`, `maker` or `pro` shows what suits you.
- **Smaller install.** `./install.sh` fetches a small core. Add one tool with `--only <name>`, or everything with
  `--all`. It says the size first, and `--dry-run` only shows it.
- **Tested versions by default.** You get the versions this kit was tested with. `--latest` gets the newest.
- **Safer updates.** `--update` moves your tools to the tested versions, leaves files you changed alone and tells you
  when something failed.
- **Fixed:** the browser step now sets up Scout too.
- **Fixed:** the docs no longer call tools "installed" when the kit doesn't install them.
- **Lighter.** The main skill is less than half its old size.
- **Works as a Claude Code plugin**, with your private profile kept outside it so updates can't remove it.
- Licence notes corrected for React Bits and Chrome DevTools, and the Google repos are credited.
