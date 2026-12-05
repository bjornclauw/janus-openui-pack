export default {
  id: "marketing",
  name: "Growth Marketing",
  description: "Campaign and funnel performance for a growth lead reviewing weekly spend decisions.",
  program: `root = Stack([
  OverviewCardBlock([kpiLeads, kpiCac, kpiCvr, kpiPipe], "grid", true),
  Card([
    CardHeader("Lead trend", "Leads vs qualified, last 8 weeks"),
    trendChart
  ]),
  Card([
    CardHeader("Spend mix", "Share of spend by channel, MTD"),
    mixChart
  ]),
  Card([
    CardHeader("Campaigns", "Spend, conversion and owner"),
    campaignTable
  ]),
  Card([
    CardHeader("Next actions", "Agreed in the growth review"),
    nextSteps
  ])
])
kpiLeads = OverviewCardItem("kpi-leads", IconText(Icon("users", "people"), "neutral", "m", "Qualified leads", "Last 8 weeks", false, "horizontal"), MetricIndicatorInline("486", "Qualified leads", { direction: "up", value: 12 }))
kpiCac = OverviewCardItem("kpi-cac", IconText(Icon("circle-dollar-sign", "finance"), "neutral", "m", "CAC", "Blended, trailing 30 days", false, "horizontal"), MetricIndicatorInline("$212", "CAC", { direction: "down", value: 6 }))
kpiCvr = OverviewCardItem("kpi-cvr", IconText(Icon("percent", "conversion"), "neutral", "m", "Trial conversion", "Trial to paid", false, "horizontal"), MetricIndicatorInline("3.2%", "Trial conversion", { direction: "up", value: 9 }))
kpiPipe = OverviewCardItem("kpi-pipe", IconText(Icon("trending-up", "pipeline"), "neutral", "m", "Pipeline created", "Marketing sourced, MTD", false, "horizontal"), MetricIndicatorInline("$842k", "Pipeline created", { direction: "up", value: 14 }))
trendChart = LineChart(["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"], [Series("Leads", [92, 104, 98, 118, 126, 121, 138, 146]), Series("Qualified", [22, 26, 24, 31, 33, 32, 38, 41])], "linear", "Week", "Count", 220)
mixChart = PieChart(["Paid search", "Paid social", "Email", "Content", "Referral"], [38, 27, 15, 12, 8], "donut")
campaignTable = Table([Col("Campaign", ["Spring launch", "Winback email", "ABM fintech", "Funnel clinic"]), Col("Channel", ["Paid search", "Email", "Paid social", "Content"]), Col("Spend", ["$18.2k", "$2.4k", "$12.6k", "$3.1k"]), Col("CVR", [Tag("3.4% scale", null, "sm", "success"), Tag("4.1% scale", null, "sm", "success"), Tag("1.8% watch", null, "sm", "warning"), Tag("2.2% test", null, "sm", "info")]), Col("Owner", ["Maya", "Jonas", "Priya", "Sam"])])
nextSteps = ListBlock([ListItem("Shift $3k to brand search", "Brand CPC up 18% WoW, trial CVR holding steady. Owner: Maya", null, "This week"), ListItem("Roll out onboarding test B", "Signup to activation up 2.1 pts in the A/B test. Owner: Jonas", null, "This week"), ListItem("Fix webinar UTM gaps", "About 30% of content spend is unattributed. Owner: Sam", null, "Next week")], "number", "default")`
};
