export default {
  id: "executive",
  name: "Executive Company Health",
  description: "Board-level snapshot for a founder reviewing revenue, spend, teams and decisions.",
  program: `root = Stack([
    Card([
      CardHeader("Company health — February board snapshot", "ARR $18.4M · NRR 118% · Gross margin 81% · Runway 21 months"),
      TextContent("January closed at 102% of plan on strong enterprise expansions. Burn is flat while hiring stays backfilled only. Two decisions need the board this month: the April pricing uplift and the H2 hiring plan.")
    ]),
    OverviewCardBlock([kpiArr, kpiNrr, kpiMargin, kpiRunway], "grid", true),
    Card([
      CardHeader("Revenue vs plan", "Actual recognized revenue against board plan, Jul–Jan ($M)"),
      AreaChart(["Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan"], [seriesActual, seriesPlan], "linear", "Month", "Revenue ($M)", 220)
    ]),
    Card([
      CardHeader("Where the money comes from — and goes", "ARR mix by segment and monthly opex by department"),
      PieChart(["Enterprise", "Mid-market", "SMB", "Services"], [9.8, 4.6, 2.7, 1.3], "donut"),
      HorizontalBarChart(["Engineering", "Sales", "Marketing", "Customer success", "G&A"], [spendActual, spendPlan], "grouped", "Spend ($k/mo)")
    ]),
    Card([
      CardHeader("Department scorecard — January", "Plan vs actual with owner and status"),
      Table([colTeam, colOwner, colPlan, colActual, colStatus])
    ]),
    Card([
      CardHeader("Risks and decisions", "What needs attention before the March board meeting"),
      Callout("warning", "Decision needed: April pricing uplift", "Approve a 7% uplift on enterprise renewals. Worth ~$620k ARR if renewal rates hold; sales wants the answer by Feb 20.", true),
      ListBlock([riskOne, riskTwo, riskThree, riskFour], "number", "default")
    ])
  ])
kpiArr = OverviewCardItem("kpi-arr", IconText(Icon("circle-check", "status"), "neutral", "m", "ARR", "Annualized, Jan close", true, "horizontal"), MetricIndicatorInline("$18.4M", "ARR, +24% YoY", { direction: "up", value: 24 }))
kpiNrr = OverviewCardItem("kpi-nrr", IconText(Icon("users", "people"), "neutral", "m", "Net revenue retention", "Trailing 12 months", true, "horizontal"), MetricIndicatorInline("118%", "NRR, +3 pts YoY", { direction: "up", value: 3 }))
kpiMargin = OverviewCardItem("kpi-margin", IconText(Icon("star", "quality"), "neutral", "m", "Gross margin", "Down on services mix", true, "horizontal"), MetricIndicatorInline("81%", "Gross margin, -1 pt QoQ", { direction: "down", value: 1 }))
kpiRunway = OverviewCardItem("kpi-runway", IconText(Icon("clock", "time"), "neutral", "m", "Runway", "At current burn", true, "horizontal"), MetricIndicatorInline("21 mo", "$740k net burn / mo", { direction: "up", value: 5 }))
seriesActual = Series("Actual", [1.28, 1.31, 1.36, 1.41, 1.47, 1.55, 1.58])
seriesPlan = Series("Plan", [1.28, 1.3, 1.34, 1.4, 1.46, 1.52, 1.55])
spendActual = Series("Actual", [410, 220, 130, 95, 85])
spendPlan = Series("Plan", [420, 235, 140, 90, 85])
colTeam = Col("Team", ["Engineering", "Sales", "Marketing", "Customer success", "G&A"])
colOwner = Col("Owner", ["Priya N.", "Marcus T.", "Lena K.", "Diego R.", "Ava S."])
colPlan = Col("Plan ($k)", ["420", "235", "140", "90", "85"])
colActual = Col("Actual ($k)", ["410", "228", "130", "95", "84"])
colStatus = Col("Status", [Tag("On track, -$10k", null, "sm", "success"), Tag("On track, -$7k", null, "sm", "success"), Tag("Under, -$10k", null, "sm", "info"), Tag("Over, +$5k", null, "sm", "warning"), Tag("On track, -$1k", null, "sm", "success")])
riskOne = ListItem("Acme Corp $480k renewal", "Champion left in January; exec sponsor engaged and close plan is in motion.", null, "At risk")
riskTwo = ListItem("H2 hiring plan: 12 open roles", "Proposal: fill 8 critical roles, pause 4 in Ops to protect runway.", null, "Decision")
riskThree = ListItem("Mid-market churn ticked up", "Logo churn 3.1% in Q4 vs 2.4% target; save plays started with product.", null, "Watch")
riskFour = ListItem("SOC 2 renewal audit in May", "No blockers; evidence collection assigned and on schedule.", null, "On track")`
};
