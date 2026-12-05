export default {
  id: "sales",
  name: "Sales Performance",
  description: "Q4 revenue, pipeline and top deals for the sales leader's weekly review.",
  program: `root = Stack([
  pageHeader,
  kpiBlock,
  trendCard,
  pipeCard,
  dealsCard,
  riskCallout,
  focusList
])
pageHeader = CardHeader("Q4 sales performance", "Enterprise North America · through Dec 8 · all figures in USD")
kpiBlock = OverviewCardBlock([kpiBooked, kpiPipeline, kpiWin, kpiDeal], "grid", true)
kpiBooked = OverviewCardItem("booked", kpiBookedTop, MetricIndicatorInline("$4.82M", "68% of $7.1M quota", { direction: "up", value: 12 }))
kpiBookedTop = IconText(Icon("dollar-sign", "money"), "success", "m", "Booked revenue", "Q4 to date", true, "horizontal")
kpiPipeline = OverviewCardItem("pipeline", kpiPipelineTop, MetricIndicatorInline("$6.4M", "3.1x open coverage", { direction: "up", value: 8 }))
kpiPipelineTop = IconText(Icon("filter", "sales"), "info", "m", "Open pipeline", "Excludes closed", true, "horizontal")
kpiWin = OverviewCardItem("winrate", kpiWinTop, MetricIndicatorInline("31%", "Trailing 90 days", { direction: "down", value: 3 }))
kpiWinTop = IconText(Icon("target", "sales"), "warning", "m", "Win rate", "Stage 2 to close", true, "horizontal")
kpiDeal = OverviewCardItem("dealsize", kpiDealTop, MetricIndicatorInline("$86k", "Average closed-won", { direction: "up", value: 5 }))
kpiDealTop = IconText(Icon("users", "people"), "neutral", "m", "Avg deal size", "Enterprise segment", true, "horizontal")
trendCard = Card([
  CardHeader("Revenue trend", "Booked vs target, Jul to Dec ($k)"),
  AreaChart(["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], [Series("Booked", [520, 610, 580, 690, 740, 810]), Series("Target", [550, 580, 610, 640, 670, 700])], "linear", "Month", "$k", 220)
])
pipeCard = Card([
  CardHeader("Pipeline by stage", "Open opportunities, $k"),
  PieChart(["Discovery", "Demo", "Proposal", "Negotiation", "Commit"], [1850, 1420, 1210, 980, 640], "donut")
])
dealsCard = Card([
  CardHeader("Top deals this quarter", "Five largest open opportunities by value"),
  Table([colAccount, colOwner, colStage, colValue, colClose])
])
colAccount = Col("Account", ["Bluefin Logistics", "Meridian Health", "Copperline Manufacturing", "Northgate Insurance", "Vantage Retail"])
colOwner = Col("Owner", ["Priya Nair", "Marcus Webb", "Sofia Almeida", "Daniel Okafor", "Lena Fischer"])
colStage = Col("Stage", [Tag("Commit", null, "sm", "success"), Tag("Negotiation", null, "sm", "info"), Tag("Commit", null, "sm", "success"), Tag("Proposal", null, "sm", "warning"), Tag("At risk", null, "sm", "danger")])
colValue = Col("Value", ["$410k", "$365k", "$298k", "$240k", "$185k"])
colClose = Col("Close", ["Dec 13", "Dec 20", "Dec 18", "Jan 10", "Dec 16"])
riskCallout = Callout("warning", "Close watch: Vantage Retail", "Champion went quiet after the security review. Lena re-engaged the CIO; keep the Dec 16 date only if legal redlines land this week.", true)
focusList = ListBlock([focusOne, focusTwo, focusThree], "number", "default")
focusOne = ListItem("Send revised MSA to Bluefin Logistics", "Priya Nair · decision Friday · unblock procurement sign-off")
focusTwo = ListItem("Confirm Copperline business case with CFO", "Sofia Almeida · joint call Thursday · 298k commit")
focusThree = ListItem("Push Vantage security redlines through legal", "Lena Fischer · due Wednesday · decides Dec 16 close")`
};
