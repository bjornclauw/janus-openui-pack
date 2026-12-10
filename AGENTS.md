# janus-openui-pack

Official OpenUI component pack for the Janus Obsidian plugin. This repository is
**renderer-only**; the OpenUI runtime lives in `obsidian-janus`.

Read `README.md` and `PORTING.md` before changing anything. `PORTING.md` is the rule set,
source map and done checklist; `contract/openui-runtime-v1.md` is the frozen runtime API.

Renderer work does not need the plugin source or the Obsidian API. Use `pack.json` for exact
props, the upstream `@openuidev/react-ui` source in `node_modules` for behaviour, and
`npm run preview` to render locally (mock runtime), or `npm run screenshot` for the real Janus runtime. Switch to `obsidian-janus` only for contract changes, the
manifest format, prompt integration or runtime behaviour. Real-pair integration is tested
there against a pinned pack artifact; this repository tests against `contract/mock.mjs` and
does not import the plugin.

## Project files

- Before a design or technical choice, check `GLOSSARY.md` and `docs/decisions/`. Follow accepted decisions; if one should change, ask and record the new decision.
- Add a term to `GLOSSARY.md` when its meaning is agreed.
- Release: raise `version`, add a `## x.y.z` section to `CHANGELOG.md`, `npm run build`, tag `vx.y.z`. `npm run check:release` verifies it.
- Never commit or push without the user's explicit approval.

## Non-negotiables

- Edit `src/renderers/<group>.js` and `src/styles/<group>.css`. Never edit `pack.json`,
  `render.js` or `style.css`; run `npm run build`.
- Do not edit `src/renderers/shared.js` for group-specific helpers or another group's files.
- No `import` or `require` in renderer sources; the build concatenates them into one classic
  script.
- Keep the pack id `openui-official`, the root `Stack`, and exact upstream component names and
  props. Do not add Janus-specific components.
- No React, hooks, state store, action executor, query transport, streaming or validation
  service. Contract interactions call `ctx.openui` only; without it they are inert and marked
  `data-openui-runtime="missing"`. There is no DOM-event fallback.
- Do not invent `ctx.openui` methods; contract extensions are a two-repo change.
- Escape every text and attribute with `ctx.escape`; use Obsidian CSS variables only.
- Keep interactivity local to `mount`.
- No runtime npm dependencies.
- After a vocabulary change, run `npm run fixtures`. Then run `npm test`,
  `npm run test:note` and `npm run check` before reporting a change.
