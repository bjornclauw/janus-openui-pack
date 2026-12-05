# Scene plan and component usage

The testbench showcases real Janus/OpenUI use cases, not a component sampler. Each scene should
look like a complete product surface with realistic language and data.

## Scenes

| File | Scene | Layout |
| --- | --- | --- |
| `maintenance.mjs` | Maintenance shift command | KPI row, trend charts, work-order table, shift list |
| `incident-war-room.mjs` | Incident war room | Split workspace: queue, tabs, timeline, runbook, escalation modal |
| `service-request.mjs` | Service request intake | Full-page form with validation, choices, attachments and actions |
| `deal-room.mjs` | Client deal room | Account page: header, tabs, facts, deal cards, activity, documents |
| `growth-analytics.mjs` | Growth analytics lab | Chart-first analysis with filters, comparisons and data definitions |
| `task-manager.mjs` | Personal task manager | Editable task table, filters, checklist, progress and new-task modal |
| `knowledge-runbook.mjs` | Knowledge base runbook | Markdown article, code, callouts, accordion, steps and tables |
| `media-library.mjs` | Media library | Gallery, carousel, image cards, preview modal and actions |

## Component ownership

Use these as the primary home for the component. A component may appear elsewhere too.

- **Maintenance**: Card, CardHeader, TextContent, TagBlock, OverviewCardBlock,
  OverviewCardItem, MetricIndicatorInline, IconText, Icon, BarChart, LineChart, PieChart,
  Series, Table, Col, EntityList, ListBlock, ListItem, Tag, Callout, Stack.
- **Incident war room**: Tabs, TabItem, Accordion, AccordionItem, Steps, StepsItem, Modal,
  Button, Buttons, Separator, InlineHeader, TextCallout, EntityList, AreaChart, Table,
  IconButton, Callout, ListBlock, ListItem.
- **Service request intake**: Form, FormControl, Label, Input, TextArea, Select, SelectItem,
  DatePicker, Slider, CheckBoxGroup, CheckBoxItem, RadioGroup, RadioItem, SwitchGroup,
  SwitchItem, Chips, ChipItem, OptionCards, OptionCard, Buttons, Button, TextCallout.
- **Deal room**: SnippetCardBlock, SnippetCardItem, OverviewCardBlock, OverviewCardItem,
  ContextCardBlock, ContextCardItem, CompositeCardBlock, CompositeCardItem,
  MetricIndicatorWithStrikethrough, HorizontalBarChart, AreaChart, PieChart, Tabs, TabItem,
  Table, ListBlock, Buttons, ImageText, ImageTextLarge, Text, BoldText.
- **Growth analytics lab**: RadarChart, RadialChart, SingleStackedBarChart, ScatterChart,
  ScatterSeries, Point, Slice, HorizontalBarChart, AreaChart, PieChart, Tabs, TabItem,
  MetricIndicatorWithStrikethrough, Text, BoldText, Table, TagBlock, IconText.
- **Task manager**: EditableTable, CheckBoxGroup, CheckBoxItem, Chips, ChipItem,
  SingleStackedBarChart, DatePicker, Slider, RadioGroup, RadioItem, SwitchGroup, SwitchItem,
  Table, Col, ListBlock, ListItem, Form, FormControl, Buttons, Button, Modal, Tabs, TabItem.
- **Knowledge runbook**: MarkDownRenderer, CodeBlock, TextCallout, Callout, InlineHeader,
  Separator, TextContent, Text, BoldText, Accordion, AccordionItem, Steps, StepsItem, Table,
  Col, EntityList, TagBlock, ImageBlock, IconText, Buttons, Card, CardHeader.
- **Media library**: ImageGallery, Image, ImageBlock, ImageText, ImageTextLarge,
  VisualCardBlock, VisualCardItem, Carousel, Modal, Tag, Buttons, IconButton, Text, BoldText,
  Separator.

## Rules

- Every component in `pack.json` must appear in at least one scene:
  `node scripts/check-component-coverage.mjs`.
- Every scene must parse and render: `node scripts/check-dashboards.mjs`.
- Prefer natural composition; do not add a component at the cost of a believable surface.
- Include future interaction points (open a modal, submit a form, filter a table, select a tab)
  even when the current testbench mocks the runtime.
- Use realistic names, values and copy. No lorem ipsum or placeholder-only panels.
