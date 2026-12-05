export default {
  id: "support-operations",
  name: "Support Operations",
  description: "Shift snapshot for a support operations lead: queue health, demand trend, live tickets and escalations.",
  program: `root = Stack([
  InlineHeader("Support operations", "Tuesday shift snapshot · data to 14:30 · all times local"),
  OverviewCardBlock([kpiOpen, kpiSla, kpiFrt, kpiCsat], "grid", true),
  Card([
    CardHeader("Demand and channel mix", "New vs resolved tickets · last 7 days · share by channel"),
    AreaChart(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], [Series("New", [38, 44, 41, 52, 47, 22, 18]), Series("Resolved", [34, 40, 45, 48, 50, 26, 21])], "linear", "Day", "Tickets", 200),
    PieChart(["Email", "Chat", "Phone", "Portal"], [96, 74, 41, 33], "donut")
  ]),
  Card([
    CardHeader("Live queue — oldest and hottest first", "4 tickets need attention · sorted by priority, then age"),
    Table([colTicket, colSubject, colPriority, colStatus, colOwner, colAge])
  ]),
  Card([
    CardHeader("Escalations and focus", "What the shift lead should act on before 16:00"),
    ListBlock([escBridge, escVip, escMacro], "number", "default")
  ])
])
kpiOpen = OverviewCardItem("open", IconText(Icon("inbox", "status"), "info", "m", "Open tickets", "Across all channels", true, "horizontal"), MetricIndicatorInline("187", "Open tickets", { direction: "up", value: 6 }))
kpiSla = OverviewCardItem("sla", IconText(Icon("timer", "time"), "warning", "m", "SLA at risk", "Breach within 4 hours", true, "horizontal"), MetricIndicatorInline("23", "SLA at risk", { direction: "up", value: 18 }))
kpiFrt = OverviewCardItem("frt", IconText(Icon("gauge", "performance"), "success", "m", "First response", "Median · last 7 days", true, "horizontal"), MetricIndicatorInline("1h 42m", "First response", { direction: "down", value: 9 }))
kpiCsat = OverviewCardItem("csat", IconText(Icon("smile", "satisfaction"), "neutral", "m", "CSAT", "Last 7 days · 412 ratings", true, "horizontal"), MetricIndicatorInline("4.6/5", "CSAT score", { direction: "up", value: 3 }))
colTicket = Col("Ticket", ["SUP-4821", "SUP-4817", "SUP-4830", "SUP-4796"])
colSubject = Col("Subject", ["SSO login loop after password reset", "Invoice PDF export shows wrong totals", "Slack notifications delayed ~20 min", "Add regional holiday calendar"])
colPriority = Col("Priority", ["P1", "P1", "P2", "P3"])
colStatus = Col("Status", [Tag("Escalated", null, "sm", "danger"), Tag("In review", null, "sm", "info"), Tag("Open", null, "sm", "warning"), Tag("Planned", null, "sm", "neutral")])
colOwner = Col("Owner", ["Priya", "Marcus", "Ana", "Tom"])
colAge = Col("Age", ["3h", "6h", "1h", "2d"])
escBridge = ListItem("P1 bridge at 15:00 — checkout latency spike", "4 linked tickets · owner Priya · first SLA breach in 40 min", null, "Join bridge")
escVip = ListItem("VIP backlog: 6 tickets from Acme Corp", "Oldest waiting 2 days · owner Marcus · reply due today", null, "Review")
escMacro = ListItem("Deflection win: password-reset macro", "Cut chat volume 11% this week · owner Ana · propose wider rollout", null, "Approve")`
};
