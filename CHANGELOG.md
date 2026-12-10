# Changelog

## 1.0.1

- Added `GLOSSARY.md`, `CONTRIBUTING.md`, a pull request template and decision records under
  `docs/decisions/`.
- Rewrote `README.md` around installing, building, testing and previewing the pack.
- Added `npm run check:release`, which keeps `package.json`, `pack.json`, the changelog and the
  release tag in agreement; CI and the release workflow now run it.
- Added `npm run screenshot`, which renders `examples/preview.openui` through the real Janus
  runtime.
- CI builds and uploads the `openui-official.zip` artifact, and an optional `janus-compat` job
  renders the example against a pinned `obsidian-janus` ref.
- No renderer or CSS changes.

## 1.0.0

- All 82 components of the `@openuidev/react-ui` `openuiLibrary` have native renderers.
- Pack id `openui-official`, root `Stack`, runtime contract v1.
- Generated `pack.json`, `render.js` and `style.css` are committed and checked in CI.
- Released as `openui-official.zip` and as the three pack files.
