# Showcase scenes

Each `.mjs` file in this directory exports one showcase scene (a dashboard or a real Obsidian
workflow):

```js
export default {
  id: "maintenance",
  name: "Maintenance Engineer",
  description: "One line describing the audience and decision.",
  program: `root = Stack([
    // OpenUI Lang program using only openui-official components
  ])`
};
```

Rules:

- `id` is lowercase kebab-case and unique.
- `program` must start with `root = Stack([` and parse against `pack.json`.
- Use only components from the official pack; see `examples/component-showcase.md`.
- Build a believable surface, not a component sampler. Vary the layout by use case.
- Include future interaction points: selectable tabs, filters, forms, modals and actions.
- Prefer real operational language over lorem ipsum, but keep the data self-contained.

Validate everything with:

```sh
node scripts/check-dashboards.mjs
node scripts/check-component-coverage.mjs
```
