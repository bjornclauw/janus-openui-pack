# Contributing

Renderer changes follow [`PORTING.md`](PORTING.md) and [`AGENTS.md`](AGENTS.md). In short:

1. Edit `src/renderers/<group>.js` and `src/styles/<group>.css`, never the generated files.
2. `npm run build`, then `npm run fixtures` if the vocabulary changed.
3. `npm test`, `npm run test:note` and `npm run check` must pass.
4. A new or changed component needs a block in `examples/component-showcase.md`.
5. To see the result as a note shows it: `JANUS_REPO=<obsidian-janus> npm run screenshot -- <program> out.png`.

A change to the `ctx.openui` contract needs a matching change in `obsidian-janus`; open an issue first.
