export default {
  id: "maintenance",
  name: "Maintenance Engineer",
  description: "Shift-start command centre: open work, downtime, asset health and today's priorities.",
  program: `root = Stack([
    Card([
      CardHeader("Shift handover — Plant maintenance", "Tue 5 Dec, day shift · Bottling, Canning and Packaging halls"),
      TagBlock(["11 critical", "9 overdue PMs", "Line 2 down"], "sm"),
      TextContent("Line 2 filler fault from last night is still the pacing item. Safety walkdown at 09:00 comes before any restart attempt.")
    ]),
    OverviewCardBlock([kpiOpen, kpiOverdue, kpiDowntime, kpiCompliance], "grid", true),
    Card([
      CardHeader("Downtime and work-order flow", "Unplanned vs planned hours by line · opened vs closed this week"),
      BarChart(["Line 1 Bottling", "Line 2 Canning", "Line 3 Packaging", "Utilities"], [Series("Unplanned", [6.5, 11.5, 3.0, 2.5]), Series("Planned", [2.0, 1.5, 4.5, 3.0])], "stacked", "Line", "Hours", 220),
      LineChart(["Mon", "Tue", "Wed", "Thu", "Fri"], [Series("Opened", [14, 11, 13, 9, 12]), Series("Closed", [10, 12, 9, 11, 8])], "linear", "Day", "Work orders", 200)
    ]),
    Card([
      CardHeader("Failures and asset health", "This month's failure categories · worst-condition assets"),
      PieChart(["Mechanical wear", "Electrical", "Pneumatic / hydraulic", "Controls / PLC", "Operator / setup"], [18, 11, 7, 5, 4], "donut"),
      EntityList([{ left: "Filler F-201 (Line 2)", right: "Poor — vibration high", rightVariant: "text" }, { left: "Conveyor C-114 (Line 1)", right: "Fair — belt wear", rightVariant: "text" }, { left: "Air compressor AC-02", right: "Fair — seal weep", rightVariant: "text" }, { left: "Labeller L-07 (Line 3)", right: "Good — monitor", rightVariant: "text" }], "default", { left: "Asset", right: "Condition", rightVariant: "text" })
    ]),
    Card([
      CardHeader("Critical work orders", "Oldest and highest-risk jobs first"),
      woTable
    ]),
    Card([
      CardHeader("Today's shift plan", "Do these in order — top item gates the Line 2 restart"),
      Callout("warning", "Line 2 lockout in force", "Filler F-201 stays locked out until vibration is rechecked after the bearing swap. No restart without the supervisor sign-off.", true),
      Stack([shiftList])
    ])
  ])
kpiOpen = OverviewCardItem("kpi-open", kpiOpenTop, MetricIndicatorInline("37", "Open work orders", { direction: "up", value: 8 }))
kpiOpenTop = IconText(Icon("wrench", "tools"), "warning", "m", "Open work", "11 critical · 9 overdue", false, "horizontal")
kpiOverdue = OverviewCardItem("kpi-overdue", kpiOverdueTop, MetricIndicatorInline("9", "Overdue PMs", { direction: "up", value: 29 }))
kpiOverdueTop = IconText(Icon("calendar-clock", "time"), "danger", "m", "Preventive maintenance", "Oldest is 12 days late", false, "horizontal")
kpiDowntime = OverviewCardItem("kpi-downtime", kpiDowntimeTop, MetricIndicatorInline("23.5h", "Unplanned downtime, 7 days", { direction: "down", value: 6 }))
kpiDowntimeTop = IconText(Icon("octagon-pause", "status"), "neutral", "m", "Downtime", "Line 2 is half the total", false, "horizontal")
kpiCompliance = OverviewCardItem("kpi-compliance", kpiComplianceTop, MetricIndicatorInline("82%", "PM compliance", { direction: "down", value: 4 }))
kpiComplianceTop = IconText(Icon("circle-check", "status"), "info", "m", "Compliance", "Target is 95%", false, "horizontal")
woTable = Table([
  Col("WO", ["WO-4481", "WO-4476", "WO-4490", "WO-4469", "WO-4493"]),
  Col("Asset", ["Filler F-201 · Line 2", "Conveyor C-114 · Line 1", "Air compressor AC-02", "Labeller L-07 · Line 3", "Palletiser P-03 · Line 3"]),
  Col("Priority", [Tag("P1", null, "sm", "danger"), Tag("P1", null, "sm", "danger"), Tag("P2", null, "sm", "warning"), Tag("P2", null, "sm", "warning"), Tag("P3", null, "sm", "info")]),
  Col("Status", ["In progress", "Parts waiting", "Open", "Open", "Scheduled"]),
  Col("Owner", ["M. Okafor", "J. Lindqvist", "A. Ferreira", "S. Novak", "R. Patel"]),
  Col("Due", ["Today 10:00", "Today 14:00", "Tomorrow", "Fri", "Fri"])
])
shiftList = ListBlock([
  ListItem("Finish F-201 bearing swap, recheck vibration", "WO-4481 · M. Okafor + J. Lindqvist · sign-off gates restart", null, "First"),
  ListItem("Safety walkdown 09:00, halls 1–3", "Lockout tags, guarding, housekeeping · all leads", null, "09:00"),
  ListItem("Chase C-114 belt kit from stores", "WO-4476 blocked on parts · escalate to buyer if not picked by noon", null, "Before noon"),
  ListItem("AC-02 seal weep inspection", "WO-4490 · A. Ferreira · decide repair vs monitor", null, "Afternoon"),
  ListItem("Close out completed PMs in the system", "9 overdue records skew compliance · 30 min backlog session", null, "End of shift")
], "number", "default")`
};
