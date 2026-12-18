# Impeccable for the DE website

[Upstream](https://github.com/pbakaus/impeccable) · [npm 4.13.16](https://www.npmjs.com/package/impeccable/v/4.13.16) · [Apache 2.0](LICENSE)

## Installation

The stable project installer produced these files in an empty staging directory via `npx --yes impeccable@4.13.16 install -y --providers=claude,codex,opencode --scope=project --channel=stable`. The bundled launchers verify engine 0.1.51 against `scripts/engine-checksums.txt`. The repository contains no engine binary.

DE uses one copy of the Claude project bundle. The relative link at `.agents/skills/impeccable` shares it with Codex and compatible tools. The five Claude reviewers and helpers are under `.claude/agents/`. The OpenCode command uses the shared skill. The upstream project checks are in `.codex/hooks.json` and merged into shared `.claude/settings.json`, retaining the existing session hook. No global trust or user settings are changed. Each editor controls activation. Keep symlinks enabled in the checkout.

The upstream launchers, helpers and skill entry point are unchanged. Local Git attributes preserve both launcher formats. Trailing whitespace is normalized in the extract, harden and optimize references. This provenance file, the license from the npm package, and the project context in root `PRODUCT.md` and `DESIGN.md` accompany them. DE design authority and the user's approved direction govern any design change. For an update, stage a new release separately, check both version pins, review the differences, and preserve the shared link and DE context.

## Use from the repository root

- Codex prompt — `$impeccable critique the homepage and law-firm page for repeated artwork and layouts. Report only.`
- Claude Code or OpenCode — `/impeccable audit the assessment form`
- Verify context — `.agents/skills/impeccable/scripts/impeccable context --target client/src/approved/Homepage.tsx`
- Scan source — `.agents/skills/impeccable/scripts/impeccable detect client/src/approved`

Use the adjacent `impeccable.cmd` launcher on Windows without a POSIX shell. A detector exit of 2 means findings, 1 means the scan could not complete, and 0 means no primary findings. Inspect rendered pages separately. Run the existing gallery check for repeated imagery.

## External services

The launcher can download a verified platform engine from GitHub on first use. Local source detection works with the cached binary and requires no design service or model key. Agent commands use the selected editor's model. Browser, image, reference and other connected tools have separate permissions and costs. Keep secrets and client data out of external requests. The DE website build and runtime do not depend on this tooling.
