# Janus OpenUI component showcase

This note exercises every component in the official `openui-official` pack. Each block is a normal `@openui` janus block; edit it and the note rerenders. Local interactions (tabs, accordion, carousel, modal, slider display, chips selection, editable cell typing) work. Actions, field values, defaults, validation and submit call the Janus runtime; without it they are inert. The OpenUI runtime — state, actions, queries, streaming and validation — lives in the Janus plugin; the pack stays renderer-only.

> [!info] Pack
> Install `openui-official` under `Janus/openui/packs/openui-official`. The old `janus-test` pack must not be installed at the same time because component names are globally unique.

## Layout, content and media

```janus
@openui
root = Stack([
  Card([
    CardHeader("Layout and content", "Stack, Card, CardHeader, InlineHeader, TextContent"),
    InlineHeader("InlineHeader", "A compact heading inside a card."),
    TextContent("TextContent renders escaped text. This block also shows Separator, MarkDownRenderer, TextCallout and Callout."),
    Separator(),
    MarkDownRenderer("MarkDownRenderer falls back to escaped plain text in this build.\n\nA blank line starts a new paragraph."),
    TextCallout("info", "TextCallout", "A short informational note."),
    Callout("warning", "Callout", "A warning with a title and description.", true)
  ]),
  Card([
    CardHeader("Media and code", "Image, ImageBlock, ImageGallery, CodeBlock"),
    Image("https://picsum.photos/seed/janus-image/480/240", "A placeholder image"),
    ImageBlock("https://picsum.photos/seed/janus-block/480/220", "ImageBlock caption"),
    ImageGallery([
      { src: "https://picsum.photos/seed/janus-g1/240/160", alt: "Gallery one", details: "First image" },
      { src: "https://picsum.photos/seed/janus-g2/240/160", alt: "Gallery two", details: "Second image" }
    ]),
    CodeBlock("typescript", "// Count the answer\nconst answer: number = 42;\nconst label: string = \"answer\";\nconsole.log(label, answer);")
  ])
])
```

## Card building blocks

```janus
@openui
root = Stack([
  InlineHeader("Card building blocks", "Text, BoldText, IconText, ImageText, ImageTextLarge, metrics and all card blocks."),
  SnippetCardBlock([snippet], "grid", true),
  OverviewCardBlock([overviewOne, overviewTwo], "grid", true),
  ContextCardBlock([contextOne, contextTwo], "grid", true),
  CompositeCardBlock([composite], "grid", true),
  VisualCardBlock([visual], "grid", true)
])
snippet = SnippetCardItem("snippet", snippetLeft, snippetRight)
snippetLeft = IconText(Icon("circle-check", "status"), "success", "m", "SnippetCardItem", "IconText on the left", true, "horizontal")
snippetRight = BoldText(null, "42", "+8%", "metric", "md")
overviewOne = OverviewCardItem("overview-one", overviewTop, MetricIndicatorInline("128", "Open items", { direction: "up", value: 12 }))
overviewTop = IconText(Icon("users", "people"), "neutral", "m", "OverviewCardItem", "KPI card pattern", false, "horizontal")
overviewTwo = OverviewCardItem("overview-two", overviewTopTwo, MetricIndicatorInline("24", "Closed", { direction: "down", value: 22 }))
overviewTopTwo = ImageText("https://picsum.photos/seed/janus-user/64/64", "Avatar", "ImageText", "Image plus text", false, "horizontal", 40)
contextOne = ContextCardItem("context-one", "ContextCardItem", "A compact summary with a gray tint.", "gray")
contextTwo = ContextCardItem("context-two", Tag("Tag title", null, "sm", "info"), "The title can also be a Tag.", "gray")
composite = CompositeCardItem("composite", compositeHeader, [compositeText, compositeMetric], compositeFooter)
compositeHeader = ImageTextLarge("https://picsum.photos/seed/janus-product/480/180", "Product", "CompositeCardItem", "Header, body and footer", true)
compositeText = Text(null, "In stock", "Ready to ship", "text", "sm")
compositeMetric = MetricIndicatorInline("2,410", "Units sold", { direction: "up", value: 12 })
compositeFooter = { price: MetricIndicatorWithStrikethrough("24", "Closed", "31", { direction: "down", value: 22 }), button: compositeButton }
compositeButton = Button("View", null, "secondary")
visual = VisualCardItem(visualBody, "visual", "https://picsum.photos/seed/janus-visual/480/240", visualTag, "Visual card image")
visualBody = BoldText(null, "VisualCardItem", "Image-first card with a tag")
visualTag = Tag("New", null, "sm", "info")
```

## Data display

```janus
@openui
root = Stack([
  Card([
    CardHeader("Table and tags", "Table, Col, Tag, TagBlock"),
    Table([
      Col("Ticket", ["A-1042", "A-1043", "A-1044"]),
      Col("Status", [Tag("Open", null, "sm", "warning"), Tag("In review", null, "sm", "info"), Tag("Planned", null, "sm", "neutral")]),
      Col("Owner", ["Sam", "Alex", "Robin"])
    ]),
    TagBlock(["Open", "In review", "Planned"], "sm")
  ]),
  Card([
    CardHeader("EntityList", "Key/value rows with an optional header and footer."),
    EntityList([
      { left: "Owner", right: "Sam", rightVariant: "text" },
      { left: "Tickets", right: "42", rightVariant: "number" }
    ], "default", { left: "Field", right: "Value", rightVariant: "text" }, { left: "Total", right: "42", rightVariant: "number" })
  ]),
  Card([
    CardHeader("Lists", "ListBlock and ListItem."),
    Stack([
      ListBlock([
        ListItem("Lubrication", "Check the bearing", null, "Open"),
        ListItem("Alignment", "Check the coupling", { src: "https://picsum.photos/seed/janus-list/80/80", alt: "Alignment" }, "Planned")
      ], "number", "default"),
      ListBlock([
        ListItem("Image indicator", "The image variant shows a thumbnail", { src: "https://picsum.photos/seed/janus-list-two/80/80", alt: "Image indicator" })
      ], "image", "default")
    ])
  ]),
  Card([
    CardHeader("EditableTable", "Native inputs; edits stay local until the runtime saves them."),
    EditableTable("roster", [
      { type: "text", key: "name", header: "Name" },
      { type: "select", key: "role", header: "Role", options: [{ value: "eng", label: "Engineering" }, { value: "design", label: "Design" }] }
    ], [
      { id: "1", values: ["Alex", "eng"] },
      { id: "2", values: ["Jamie", "design"] }
    ])
  ])
])
```

## Charts

```janus
@openui
root = Stack([
  Card([
    CardHeader("Cartesian charts", "BarChart, LineChart, AreaChart, HorizontalBarChart, Series."),
    BarChart(["Mon", "Tue", "Wed", "Thu", "Fri"], [Series("Open", [12, 10, 9, 8, 7]), Series("Critical", [3, 2, 2, 1, 1])], "grouped", "Day", "Items", 220),
    LineChart(["Mon", "Tue", "Wed", "Thu", "Fri"], [Series("Open", [12, 10, 9, 8, 7])], "linear", "Day", "Items", 200),
    AreaChart(["Mon", "Tue", "Wed"], [Series("Open", [12, 10, 9])], "linear", "Day", "Items", 200),
    HorizontalBarChart(["Mon", "Tue"], [Series("Open", [12, 10]), Series("Critical", [3, 2])], "stacked", "Items")
  ]),
  Card([
    CardHeader("Radial charts", "PieChart, RadarChart, RadialChart, SingleStackedBarChart."),
    PieChart(["Open", "Closed", "Planned"], [12, 30, 6], "donut"),
    RadarChart(["Speed", "Quality", "Cost", "Risk"], [Series("A", [8, 6, 4, 7]), Series("B", [5, 9, 6, 3])]),
    RadialChart(["Low", "Med", "High"], [12, 8, 4]),
    SingleStackedBarChart(["Open", "Closed"], [12, 30])
  ]),
  Card([
    CardHeader("Scatter chart", "ScatterChart, ScatterSeries, Point."),
    ScatterChart([ScatterSeries("Faults", [Point(1, 2), Point(2, 5), Point(3, 3)])], "Age", "Count"),
    TextContent("Slice is a virtual data container; the next block shows it on its own.")
  ])
])
```

```janus
@openui
root = Stack([
  TextContent("Slice is a virtual data container and renders nothing on its own."),
  Slice("Open", 12)
])
```

## Forms and controls

```janus
@openui
root = Stack([
  Label("Standalone Label component"),
  Form("showcase-form", formButtons, [
    FormControl("Name", Input("name", "Your name", "text", { required: true })),
    FormControl("Notes", TextArea("notes", "Optional notes", 3)),
    FormControl("Status", Select("status", [SelectItem("open", "Open"), SelectItem("planned", "Planned")], "Choose a status", { required: true })),
    FormControl("Date", DatePicker("date", "single")),
    FormControl("Priority", Slider("priority", "discrete", 1, 5, 1, [3], "Priority")),
    FormControl("Checks", CheckBoxGroup("checks", [CheckBoxItem("Lubrication", "Check the bearing", "lubrication", true), CheckBoxItem("Alignment", "Check the coupling", "alignment")])),
    FormControl("Severity", RadioGroup("severity", [RadioItem("Low", "Minor", "low"), RadioItem("High", "Urgent", "high")], "low")),
    FormControl("Tags", Chips("tags", "multiple", [ChipItem("bearing", "Bearing"), ChipItem("coupling", "Coupling")])),
    FormControl("Layout", OptionCards("layout", "single", [OptionCard("compact", "Compact", "Dense layout", null), OptionCard("comfortable", "Comfortable", "More spacing", null)]))
  ]),
  SwitchGroup("notify", [SwitchItem("Email", "Send an email", "email", true), SwitchItem("Mention", "Mention the owner", "mention")], "card")
])
formButtons = Buttons([Button("Save", null, "primary"), Button("Reset", null, "secondary")])
```

## Buttons

```janus
@openui
root = Stack([
  Card([
    CardHeader("Buttons", "Button, Buttons, IconButton."),
    Buttons([
      Button("Primary", null, "primary"),
      Button("Secondary", null, "secondary"),
      Button("Tertiary", null, "tertiary"),
      Button("Destructive", null, "primary", "destructive"),
      Button("Small", null, "secondary", "normal", "small"),
      Button("Large", null, "secondary", "normal", "large")
    ], "row"),
    Buttons([
      IconButton("Refresh", Icon("clock", "time"), null, "secondary", "medium", "circle"),
      IconButton("Star", Icon("star", "shapes"), null, "primary", "medium", "square")
    ], "row"),
    TextContent("Buttons call ctx.openui when the plugin runtime provides it; otherwise they are inert.")
  ])
])
```

## Tabs, accordion, steps, carousel and modal

```janus
@openui
root = Stack([
  Card([
    CardHeader("Tabs", "Tabs and TabItem."),
    Tabs([
      TabItem("chart", "Chart", [BarChart(["Mon", "Tue"], [Series("Open", [12, 10])], "grouped")]),
      TabItem("table", "Table", [Table([Col("Check", ["Lubrication", "Alignment"])])])
    ])
  ]),
  Card([
    CardHeader("Accordion", "Accordion and AccordionItem."),
    Stack([
      Accordion([
        AccordionItem("one", "First section", [TextContent("First section content.")]),
        AccordionItem("two", "Second section", [TextContent("Second section content.")])
      ])
    ])
  ]),
  Card([
    CardHeader("Steps", "Steps and StepsItem."),
    Steps([
      StepsItem("Open", "The report arrives."),
      StepsItem("Triage", "Assign an owner."),
      StepsItem("Close", "Verify the fix.")
    ])
  ]),
  Card([
    CardHeader("Carousel", "Carousel."),
    Carousel([
      [TextContent("Slide one")],
      [TextContent("Slide two")],
      [TextContent("Slide three")]
    ], "card")
  ]),
  Modal("Showcase modal", false, [TextContent("This is a native dialog."), Buttons([Button("Close", null, "secondary")])], "md")
])
```

## Notes

- Change the modal's second argument from `false` to `true` to open it on render. A ready-to-open version is in `Janus OpenUI modal demo.md`.
- Tabs, accordion, carousel, chips, option cards, the slider display and editable cell typing stay local. Save and submit need the plugin runtime; without it they are inert and marked `data-openui-runtime="missing"`.
- `Slice` and the other data containers (`Series`, `ScatterSeries`, `Point`, `Col`, `TabItem`, `AccordionItem`, `StepsItem`, `SelectItem`, `CheckBoxItem`, `RadioItem`, `SwitchItem`, `ChipItem`, `OptionCard`) are building blocks for parent components.
- The image URLs are placeholders; replace them with images you want to keep.
