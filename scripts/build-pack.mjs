import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { openuiLibrary } from "@openuidev/react-ui/genui-lib";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const packPath = join(root, "pack.json");
const renderPath = join(root, "render.js");
const stylePath = join(root, "style.css");
const packageJson = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const upstreamVersion = packageJson.devDependencies["@openuidev/react-ui"];

/**
 * Source order matters. shared.js runs first and defines JanusOpenUI; each
 * group module is an IIFE that registers its components on the janus object.
 */
const RENDERER_FILES = [
  "shared.js",
  "layout.js",
  "content.js",
  "data.js",
  "cards.js",
  "charts.js",
  "forms.js",
  "buttons.js"
];

const STYLE_FILES = [
  "layout.css",
  "content.css",
  "data.css",
  "cards.css",
  "charts.css",
  "forms.css",
  "buttons.css"
];

const PREAMBLE =
  "Create a clear, compact dashboard for an Obsidian note. Use only the installed Janus OpenUI components.";

const EXAMPLES = [
  `root = Stack([
  Card([
    CardHeader("Overview", "This month"),
    Stack([
      Card([MetricIndicatorInline("128", "Open items", { direction: "up", value: 12 })]),
      Card([MetricIndicatorInline("4", "Blocked", { direction: "down", value: 8 })])
    ], "row", "s")
  ])
])`,
  `root = Stack([
  Card([
    CardHeader("Throughput", "Last five days"),
    BarChart(["Mon", "Tue", "Wed", "Thu", "Fri"], [Series("Open", [12, 10, 9, 8, 7]), Series("Critical", [3, 2, 2, 1, 1])], "grouped", "Day", "Items", 220)
  ]),
  Card([
    CardHeader("Checks"),
    Table([
      Col("Check", ["Lubrication", "Alignment"]),
      Col("Status", [Tag("Open", null, "sm", "warning"), Tag("Planned", null, "sm", "info")])
    ])
  ])
])`,
  `root = Stack([
  Card([
    CardHeader("Fault mix"),
    PieChart(["Open", "Closed", "Planned"], [12, 30, 6], "donut")
  ]),
  Card([
    CardHeader("Shift notes"),
    TextCallout("warning", "Bearing temperature", "Line 2 has a recurring alarm."),
    TextContent("Check lubrication before the next run.")
  ])
])`,
  `root = Stack([
  Card([
    CardHeader("Operations", "By area"),
    Tabs([
      TabItem("faults", "Faults", [BarChart(["Open", "Closed", "Planned"], [Series("Count", [12, 30, 6])], "grouped")]),
      TabItem("checks", "Checks", [Table([Col("Check", ["Lubrication", "Alignment"]), Col("Status", [Tag("Open", null, "sm", "warning"), Tag("Done", null, "sm", "success")])])])
    ])
  ])
])`,
  `root = Stack([
  Card([
    CardHeader("New check"),
    Form("new-check", Buttons([Button("Save", null, "primary"), Button("Cancel", null, "secondary")]), [
      FormControl("Check", Input("check", "Lubrication", "text", { required: true })),
      FormControl("Status", Select("status", [SelectItem("open", "Open"), SelectItem("planned", "Planned")], "Choose a status", { required: true })),
      FormControl("Notes", TextArea("notes", "Optional notes", 3))
    ])
  ])
])`,
  `root = Stack([
  InlineHeader("Overview", "This month"),
  OverviewCardBlock([
    OverviewCardItem("revenue", IconText(Icon("circle-dollar-sign", "finance"), "neutral", "m", "Revenue", "Month to date", false, "horizontal"), MetricIndicatorInline("$48,200", "Revenue", { direction: "up", value: 8 })),
    OverviewCardItem("users", IconText(Icon("users", "people"), "neutral", "m", "Active users", "This month", false, "horizontal"), MetricIndicatorInline("1,204", "Users", { direction: "up", value: 3 }))
  ], "grid", true)
])`
];

const ADDITIONAL_RULES = [
  'Use Stack with direction "row" and wrap for responsive rows; keep KPI cards in their own row.',
  "Use Tag for status pills in Table cells.",
  "This pack renders static UI only: OpenUI actions, state, queries and mutations are not available. Do not use OpenUI action, state, query or mutation syntax.",
  "MarkDownRenderer renders escaped plain text in this build; do not rely on Markdown formatting.",
  "Use real image URLs; vault-relative image syntax is not resolved by the pack.",
  "Only use components that have their own signature in this prompt."
];

const spec = openuiLibrary.toSpec();
const schema = openuiLibrary.toJSONSchema();
const componentNames = Object.keys(spec.components).sort();

// The upstream notes include query/action examples that Janus cannot run yet.
// Keep the UI guidance and drop notes that teach unsupported syntax.
const UNSUPPORTED_NOTE = /(^|[^\w])@(Set|Reset|Run|ToAssistant|Count|Filter|Sort|First|Each|Map)\b|Query\(|Mutation\(|\bAction\(|\$[A-Za-z]|data\.rows|result\./;
const COMPONENT_GROUPS = spec.componentGroups.map(group => ({
  ...group,
  ...(group.notes ? { notes: group.notes.filter(note => !UNSUPPORTED_NOTE.test(note)) } : {})
}));

const rendererSources = [];
const implemented = new Set();
for (const file of RENDERER_FILES) {
  const source = await readFile(join(root, "src", "renderers", file), "utf8");
  rendererSources.push(source);
  if (file === "shared.js") continue;
  for (const match of source.matchAll(/janus\.openui\.register\(\s*"([^"]+)"/g)) {
    const name = match[1];
    if (implemented.has(name)) throw new Error(`Component "${name}" is registered more than once.`);
    if (!spec.components[name]) throw new Error(`Renderer "${name}" is not in @openuidev/react-ui@${upstreamVersion}.`);
    implemented.add(name);
  }
}

for (const group of spec.componentGroups) {
  for (const name of group.components) {
    if (!spec.components[name]) throw new Error(`Prompt group "${group.name}" names unknown component "${name}".`);
  }
}

const styleSources = [];
for (const file of STYLE_FILES) {
  styleSources.push(await readFile(join(root, "src", "styles", file), "utf8"));
}

const sharedDefs = Object.fromEntries(
  Object.entries(schema.$defs ?? {})
    .filter(([name]) => !spec.components[name])
    .sort(([left], [right]) => left.localeCompare(right))
);

const components = {};
for (const name of componentNames) {
  const component = spec.components[name];
  components[name] = {
    description: component.description,
    signature: component.signature,
    props: schema.$defs[name],
    ...(implemented.has(name) ? { render: name } : {})
  };
}

const manifest = {
  apiVersion: 1,
  id: "openui-official",
  name: "OpenUI official components",
  version: packageJson.version,
  source: `@openuidev/react-ui@${upstreamVersion}`,
  root: spec.root,
  defs: sharedDefs,
  componentGroups: COMPONENT_GROUPS,
  prompt: {
    preamble: PREAMBLE,
    examples: EXAMPLES,
    additionalRules: ADDITIONAL_RULES
  },
  components
};

const generatedHeader = "/* Generated by scripts/build-pack.mjs. Do not edit directly. */\n";
const next = {
  pack: `${JSON.stringify(manifest, null, 2)}\n`,
  render: `"use strict";\n${generatedHeader}\n${rendererSources.map(source => source.trimEnd()).join("\n\n")}\n`,
  style: `${generatedHeader}\n${styleSources.map(source => source.trimEnd()).join("\n\n")}\n`
};

if (process.argv.includes("--check")) {
  const stale = [];
  for (const [label, path, content] of [
    ["pack.json", packPath, next.pack],
    ["render.js", renderPath, next.render],
    ["style.css", stylePath, next.style]
  ]) {
    const current = await readFile(path, "utf8").catch(() => "");
    if (current !== content) stale.push(label);
  }
  if (stale.length) {
    console.error(`Generated files are stale: ${stale.join(", ")}. Run \`npm run build\` and commit the result.`);
    process.exitCode = 1;
  } else {
    console.log("Generated pack files are up to date.");
  }
} else {
  await writeFile(packPath, next.pack);
  await writeFile(renderPath, next.render);
  await writeFile(stylePath, next.style);
  console.log(`Wrote ${relative(root, packPath)}, ${relative(root, renderPath)} and ${relative(root, stylePath)} (${componentNames.length} components, ${implemented.size} native renderers).`);
}
