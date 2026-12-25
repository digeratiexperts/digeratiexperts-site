# Canonical local clone

**Use this folder:** `/media/detech/DE_WORK/DE/Repos/digeratiexperts-site` on DEZorin (Zorin OS Linux). The Windows desktop is gone; the old `I:\DE` drive is mounted at `/media/detech/DE_WORK/DE`.

- Remote: `https://github.com/digeratiexperts/digeratiexperts-site.git` (default branch `main`)
- Worktrees hang off this clone, one branch each; see `git worktree list` for where they are (several are under `~/DE/Repos`)
- QA evidence goes under `artifacts/visual-qa/` in the worktree

Known drift (2026-09-16): the main clone was found checked out on `claude/pronunciation-dictionary-card-2026-08-31` with `main` behind `origin/main`. Any agent auditing "the repo" from a folder must first run `git fetch origin && git status` and work from a branch off current `origin/main`; a stale checkout shows a different governance stack (older `AGENTS.md`, no `.claude/skills/`).

Historical paths `C:\Users\Joe\DE\Repos\digeratiexperts-site`, `C:\Users\Joe\Projects\digeratiexperts-site`, `C:\Users\Joe\Projects\Replit-Site*` and the `Replit-Site` remote are obsolete and must not redirect work (`docs/REPOSITORY-AUTHORITY.md`).
