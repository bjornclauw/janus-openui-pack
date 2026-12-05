# Dashboard presets

Each `.mjs` file in this directory exports one dashboard:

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
- Keep the dashboard useful at note width: 3–5 KPI tiles, then charts/tables/lists.
- Prefer real operational language over lorem ipsum, but keep the data self-contained.

Validate everything with:

```sh
node scripts/check-dashboards.mjs
```
