# janus-openui-pack

Official OpenUI component pack for the Janus Obsidian plugin. This repository is
**renderer-only**; the OpenUI runtime lives in the `obsidian-janus` plugin.

Read `README.md` and `PORTING.md` before changing anything.

Renderer work does not need the Janus plugin source or the Obsidian API. Use `pack.json`,
`PORTING.md`, the upstream `@openuidev/react-ui` source in `node_modules`, and the local
preview/test scripts. Switch to `obsidian-janus` only for runtime work or contract changes.

Real-pair integration is tested in `obsidian-janus` against a pinned pack artifact. This
repository tests renderers against a contract mock and does not import the plugin.

## Rules

- Edit `src/renderers/<group>.js` and `src/styles/<group>.css`. Never edit `pack.json`,
  `render.js` or `style.css` by hand; run `npm run build` instead.
- Do not edit `src/renderers/shared.js` for group-specific helpers or another group's files.
  Keep helpers in your own group file.
- Do not add `import` or `require` to renderer sources. The build concatenates them into one
  classic script.
- Keep the pack id `openui-official` and the root `Stack`. Do not add a second pack or root.
- Use exact upstream component names and props. Do not rename props or add Janus-specific
  components.
- No React, hooks, providers, state store, action executor, query transport, streaming or
  validation services. Those belong to the Janus plugin.
- The pack-facing contract v1 is frozen in `contract/openui-runtime-v1.md`. Use
  `contract/mock.mjs` in tests; feature-detect `ctx.openui` and keep the DOM-event fallback.
- The current target is local interaction: state, local actions, forms and validation.
  `@ToAssistant`, streaming and Query/Mutation are later host integrations; do not add them.
- Do not invent `ctx.openui` methods in this repository. Contract extensions are coordinated
  with `obsidian-janus`: define the contract there, implement the runtime, then update the
  pack renderers and tests.
- Escape every text and attribute value with `ctx.escape`; use Obsidian CSS variables only.
- Keep interactivity local to `mount`. The current DOM events are the temporary bridge until
  the plugin runtime lands.
- No runtime npm dependencies. `render.js` is plain classic JavaScript.
- Run `npm test`, `npm run test:note` and `npm run check` before reporting a change.
