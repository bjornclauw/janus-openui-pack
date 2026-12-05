export default {
  id: "incident-war-room",
  name: "Incident War Room",
  description: "Incident war room for a support operations team: active SEV header, live queue, tabbed workspace, runbook and escalation modal.",
  program: `root = Stack([headerCard, kpiStrip, workSplit, runbookCard, escalateModal])
headerCard = Card([
  CardHeader("INC-2041 — Checkout latency spike", "SEV-1 · opened 09:12 local · commander Priya N. · elapsed 2h 18m"),
  TagBlock(["SEV-1", "Investigating", "Checkout", "Payments"], "sm"),
  TextContent("Checkout p95 latency breached 2.5s at 09:12 after the 09:04 deploy, and the error rate is holding at 4.8% against a 0.5% SLO. The bridge is open with payments and platform on the call; next update due 12:00."),
  EntityList([rowElapsed, rowOwner, rowBridge, rowUpdate], "default", factHead, factFoot),
  Separator(),
  Buttons([btnAck, btnEscalate, btnResolve]),
  Callout("error", "Error budget burning 14x", "Burn has held above 10x for 40 minutes. If it continues another hour the monthly budget is gone; the status page already shows degraded.", true)
])
rowElapsed = { left: "Elapsed", right: "2h 18m", rightVariant: "text" }
rowOwner = { left: "Commander", right: "Priya N.", rightVariant: "text" }
rowBridge = { left: "Bridge", right: "Open · 14 on call", rightVariant: "text" }
rowUpdate = { left: "Next update", right: "12:00", rightVariant: "text" }
factHead = { left: "Fact", right: "Value", rightVariant: "text" }
factFoot = { left: "Declared", right: "09:12", rightVariant: "text" }
btnAck = Button("Acknowledge", null, "primary")
btnEscalate = Button("Escalate", null, "secondary")
btnResolve = Button("Resolve", null, "tertiary")
kpiStrip = OverviewCardBlock([kpiElapsed, kpiErrors, kpiSla], "grid", true)
kpiElapsed = OverviewCardItem("elapsed", IconText(Icon("clock", "time"), "neutral", "m", "Elapsed", "Since declared 09:12", true, "horizontal"), MetricIndicatorInline("2h 18m", "Open incident", { direction: "up", value: 12 }))
kpiErrors = OverviewCardItem("errors", IconText(Icon("siren", "status"), "danger", "m", "Error rate", "Checkout · last 15 min", true, "horizontal"), MetricIndicatorInline("4.8%", "SLO 0.5%", { direction: "up", value: 32 }))
kpiSla = OverviewCardItem("sla", IconText(Icon("timer", "time"), "warning", "m", "SLA breach", "First breach approaching", true, "horizontal"), MetricIndicatorInline("40 min", "To first breach", { direction: "down", value: 8 }))
workSplit = Stack([queueCard, tabsCard], "row", "m")
queueCard = Card([
  CardHeader("Live queue", "4 incidents · sorted by priority, then age"),
  Table([colId, colIssue, colPri, colStatus, colOwner]),
  Separator(),
  InlineHeader("Needs a human", "Three touches for on-call before the next update"),
  ListBlock([qBridge, qVip, qFlake], "number", "default")
])
colId = Col("ID", ["INC-2041", "INC-2039", "INC-2040", "INC-2036"])
colIssue = Col("Issue", ["Checkout latency spike", "Coupon service 500s", "Refund webhook delays", "Address lookup timeouts"])
colPri = Col("Priority", [Tag("P1", null, "sm", "danger"), Tag("P1", null, "sm", "danger"), Tag("P2", null, "sm", "warning"), Tag("P2", null, "sm", "warning")])
colStatus = Col("Status", [Tag("Investigating", null, "sm", "danger"), Tag("Open", null, "sm", "warning"), Tag("Monitoring", null, "sm", "info"), Tag("Open", null, "sm", "warning")])
colOwner = Col("Owner", ["Priya", "Marcus", "Ana", "Tom"])
qBridge = ListItem("P1 bridge at 11:30 — checkout latency", "Payments and platform join · Priya runs the bridge · decision on full rollback", null, "Join")
qVip = ListItem("Acme Corp escalation — coupon failures", "VIP account · 14 failed checkouts · Marcus to post update by 11:00", null, "Assign")
qFlake = ListItem("Flaky monitor fired twice overnight", "Refund webhook probe · Ana to tune threshold or it pages again", null, "Snooze")
tabsCard = Card([
  CardHeader("INC-2041 workspace", "Summary, timeline and runbook for the active incident"),
  Tabs([tabSummary, tabTimeline, tabRunbook])
])
tabSummary = TabItem("summary", "Summary", [sumSignal, errChart, sumSplit, sumFactsHead, sumFacts, sumNote, sumRefresh])
sumSignal = InlineHeader("Error volume", "Checkout 5xx per minute · last 90 minutes")
errSeries = Series("Errors/min", [4, 6, 9, 22, 41, 58, 64, 61, 55, 49, 44, 38])
errChart = AreaChart(["09:00", "09:08", "09:15", "09:23", "09:30", "09:38", "09:45", "09:53", "10:00", "10:08", "10:15", "10:23"], [errSeries], "linear", "Time", "Errors/min", 200)
sumSplit = Separator()
sumFactsHead = InlineHeader("Impact facts", "Customer and business blast radius so far")
sumFacts = EntityList([impOrders, impUsers, impRegions, impRetry], "default", impHead, impFoot)
impOrders = { left: "Failed checkouts", right: "1,900", rightVariant: "number" }
impUsers = { left: "Customers affected", right: "1,240", rightVariant: "number" }
impRegions = { left: "Regions", right: "EU + US-East", rightVariant: "text" }
impRetry = { left: "Retry success", right: "61%", rightVariant: "text" }
impHead = { left: "Fact", right: "Value", rightVariant: "text" }
impFoot = { left: "Updated", right: "10:25", rightVariant: "text" }
sumNote = TextCallout("warning", "Peak impact window", "Most failures cluster between 09:40 and 10:05. Retry success is climbing since the canary rollback started.")
sumRefresh = IconButton("Refresh chart", Icon("clock", "time"), null, "secondary", "medium", "circle")
tabTimeline = TabItem("timeline", "Timeline", [tlHead, tlSteps, tlSplit, tlNote, tlActions])
tlHead = InlineHeader("Incident lifecycle", "Declared 09:12 · all times local")
tlSteps = Steps([stDetect, stTriage, stMitigate, stResolve])
stDetect = StepsItem("Detected 09:12", "Latency monitor paged on-call; p95 over 2.5s on checkout.")
stTriage = StepsItem("Triaged 09:20", "Commander declared SEV-1; bridge opened with payments and platform.")
stMitigate = StepsItem("Mitigating now", "Canary rollback to build 4182 at 50%; watching the error rate.")
stResolve = StepsItem("Resolve next", "Full rollback needs approval, then verify and close.")
tlSplit = Separator()
tlNote = TextContent("Acknowledge to take the commander baton, or request approval to finish the rollback. Both post to the bridge channel when the runtime is connected.")
tlActions = Buttons([Button("Acknowledge", null, "primary"), Button("Request approval", null, "secondary")])
tabRunbook = TabItem("runbook", "Runbook", [rbHead, rbSteps, rbSplit, rbNote, rbActions])
rbHead = InlineHeader("Mitigation path", "RB-114 checkout latency · condensed for the bridge")
rbSteps = Steps([rbIsolate, rbRollback, rbVerify])
rbIsolate = StepsItem("Isolate", "Confirm the deploy correlation and freeze further releases.")
rbRollback = StepsItem("Roll back", "Roll back checkout to build 4182; page payments before draining.")
rbVerify = StepsItem("Verify", "Watch the error rate under 1% for 15 minutes, then close.")
rbSplit = Separator()
rbNote = TextCallout("info", "Full procedure below", "The complete runbook with commands and guardrails sits in the section under this workspace.")
rbActions = Buttons([Button("Open full runbook", null, "secondary")])
runbookCard = Card([
  CardHeader("Runbook RB-114 — checkout latency", "Full procedure · commands verified in staging 06:10"),
  TextContent("Work the sections in order and page the payments on-call before step 2. Each action posts to the bridge channel when the runtime is connected."),
  Accordion([accIsolate, accRollback, accVerify])
])
accIsolate = AccordionItem("isolate", "1 · Confirm and isolate", [isoNote, isoFacts, isoButtons])
isoNote = TextContent("Compare the 09:04 deploy against the latency cliff at 09:12, freeze the release train, and pin the bridge notes to this incident before touching traffic.")
isoFacts = EntityList([isoScope, isoFreeze, isoPin], "default", isoHeadRow, isoFootRow)
isoScope = { left: "Scope", right: "Checkout only", rightVariant: "text" }
isoFreeze = { left: "Release train", right: "Frozen", rightVariant: "text" }
isoPin = { left: "Bridge notes", right: "Pinned", rightVariant: "text" }
isoHeadRow = { left: "Check", right: "State", rightVariant: "text" }
isoFootRow = { left: "Owner", right: "Priya N.", rightVariant: "text" }
isoButtons = Buttons([Button("Freeze releases", null, "secondary")])
accRollback = AccordionItem("rollback", "2 · Roll back checkout", [rbNoteFull, rbStepsFull, rbButtons])
rbNoteFull = TextContent("Roll back checkout to build 4182 in 25% steps. Page payments before draining traffic; halt if the error rate rises for two consecutive minutes.")
rbStepsFull = Steps([rbS1, rbS2, rbS3])
rbS1 = StepsItem("Drain 25%", "Shift a quarter of traffic and watch errors for five minutes.")
rbS2 = StepsItem("Drain 50% and 75%", "Continue only while the error rate keeps falling.")
rbS3 = StepsItem("Full rollback", "Needs commander approval from the timeline tab first.")
rbButtons = Buttons([Button("Page payments on-call", null, "primary"), Button("Start canary rollback", null, "secondary")])
accVerify = AccordionItem("verify", "3 · Verify and close", [verNote, verButtons])
verNote = TextContent("Exit criteria: error rate under 1% for 15 minutes, p95 under 800ms, status page back to operational. Then schedule the blameless review within 48 hours.")
verButtons = Buttons([Button("Mark verified", null, "primary"), Button("Schedule review", null, "secondary")])
escalateModal = Modal("Escalate INC-2041 to VP Engineering", false, [escNote, escFacts, escSplit, escButtons], "md")
escNote = TextContent("Escalation pages the VP Engineering and the payments director, opens a private bridge, and posts this summary. Change the second argument to true to open it. Use it when the SEV-1 outgrows the current commander or a second P1 lands.")
escFacts = EntityList([escBurn, escEta], "default", escHead, escFoot)
escBurn = { left: "Burn rate", right: "14x", rightVariant: "text" }
escEta = { left: "Breach in", right: "40 min", rightVariant: "text" }
escHead = { left: "Fact", right: "Value", rightVariant: "text" }
escFoot = { left: "On-call", right: "Priya N.", rightVariant: "text" }
escSplit = Separator()
escButtons = Buttons([Button("Page VP Engineering", null, "primary", "destructive"), Button("Cancel", null, "secondary")])`
};
