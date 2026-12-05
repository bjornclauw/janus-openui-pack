export default {
  id: "growth-analytics",
  name: "Growth Analytics Lab",
  description: "Chart-first analysis workspace for the growth team: acquisition, engagement and experiments with data definitions.",
  program: `root = Stack([
  headerCard,
  tabsCard,
  defsCard
])
headerCard = Card([
  headerTitle,
  headerTags,
  headerRow
])
headerTitle = CardHeader("Growth analytics lab", "Paid + lifecycle review · Nov 10 - Dec 7 · all figures in USD")
headerTags = TagBlock(["Q4 · weeks 46-49", "Multi-touch attribution", "Blended CAC $212"], "sm")
headerRow = Stack([headerLead, headerCac, headerActions], "row", "s")
headerLead = Text(null, "Spend is up 9% WoW while pipeline holds at 1.9x target.", "Read top to bottom: acquire, engage, then test.", "text", "sm")
headerCac = MetricIndicatorWithStrikethrough("$212", "Blended CAC", "$238", { direction: "down", value: 11 })
headerActions = Buttons([Button("Export CSV", null, "secondary"), Button("Save view", null, "primary")], "row")
tabsCard = Card([
  tabsTitle,
  labTabs
])
tabsTitle = CardHeader("Performance by motion", "Switch lens: acquisition, engagement, experiments")
labTabs = Tabs([tabAcq, tabEng, tabExp])
tabAcq = TabItem("acquisition", "Acquisition", [acqNote, spendChart, channelBars, searchMix, mixPie])
acqNote = TextContent("Spend and pipeline move together through week 47, then pipeline pulls ahead - the brand-search lift. Paid social buys volume; search buys efficiency.")
spendChart = AreaChart(["W46", "W47", "W48", "W49"], [Series("Spend $k", [42, 45, 48, 52]), Series("Pipeline $k", [180, 196, 224, 248])], "linear", "Week", "$k", 220)
channelBars = HorizontalBarChart(["Paid search", "Paid social", "Email", "Content", "Referral"], [Series("Spend $k", [52, 61, 9, 14, 11]), Series("Pipeline $k", [96, 74, 58, 41, 33])], "stacked", "$k")
searchMix = RadialChart(["Brand", "Non-brand", "Competitor"], [46, 38, 16])
mixPie = PieChart(["Paid search", "Paid social", "Email", "Content", "Referral"], [35, 41, 6, 10, 8], "donut")
tabEng = TabItem("engagement", "Engagement", [engNote, segRadar, funnelBar, segCards])
engNote = TextContent("Power users beat new trials on every axis except activation speed. The funnel leaks between signup and first value - that gap is the onboarding test's target.")
segRadar = RadarChart(["Activation", "Retention", "Referral", "Depth", "Frequency"], [Series("Power", [8, 9, 7, 8, 9]), Series("New trials", [6, 4, 3, 5, 4])])
funnelBar = SingleStackedBarChart(["Visited", "Signed up", "Activated", "Retained"], [12400, 4860, 2310, 1190])
segCards = CompositeCardBlock([segPower, segTrial], "grid", true)
segPower = CompositeCardItem("seg-power", segPowerHead, [segPowerBody, segPowerMetric], segPowerFoot)
segPowerHead = IconText(Icon("zap", "performance"), "success", "m", "Power cohort", "Top quartile by weekly use", true, "horizontal")
segPowerBody = Text(null, "9.2 sessions", "Median per week", "text", "sm")
segPowerMetric = BoldText(null, "68%", "4-week retention", "text", "md")
segPowerFoot = { price: MetricIndicatorWithStrikethrough("$96", "CAC payback", "$121", { direction: "down", value: 21 }) }
segTrial = CompositeCardItem("seg-trial", segTrialHead, [segTrialBody, segTrialMetric], segTrialFoot)
segTrialHead = IconText(Icon("users", "people"), "info", "m", "New trials", "Last 28 days, n=4,860", true, "horizontal")
segTrialBody = Text(null, "3.1 sessions", "Median per week", "text", "sm")
segTrialMetric = BoldText(null, "24%", "4-week retention", "text", "md")
segTrialFoot = { price: MetricIndicatorWithStrikethrough("$212", "CAC payback", "$198", { direction: "up", value: 7 }) }
tabExp = TabItem("experiments", "Experiments", [expNote, expScatter, expTable, expTags])
expNote = TextContent("Each dot is one variant-day. Spend correlates with signups, but variant C breaks the line - creative did the work, not budget.")
expScatter = ScatterChart([expA, expB, expC], "Spend per day ($)", "Signups")
expA = ScatterSeries("Variant A · control", [Point(120, 14), Point(240, 27)])
expB = ScatterSeries("Variant B · new hero", [Point(120, 16), Point(250, 31)])
expC = ScatterSeries("Variant C · video", [Point(130, 22), Point(230, 41)])
expTable = Table([colExp, colOwner, colLift, colStatus])
colExp = Col("Experiment", ["Onboarding checklist", "Checkout in one step", "Winback subject lines", "Pricing page proof"])
colOwner = Col("Owner", ["Jonas", "Priya", "Sam", "Maya"])
colLift = Col("Result", ["+2.1 pts activation", "+0.8 pts checkout", "+3.4 pts open rate", "+0.4 pts conversion"])
colStatus = Col("Status", [Tag("Scaling", null, "sm", "success"), Tag("Reading", null, "sm", "info"), Tag("Ship", null, "sm", "success"), Tag("Paused", null, "sm", "warning")])
expTags = TagBlock(["2 scaling", "1 reading", "1 ship", "1 paused"], "sm")
defsCard = Card([
  defsTitle,
  defsNote,
  defsRow
])
defsTitle = CardHeader("Data definitions", "What each number means · slices feed the mix charts")
defsNote = TextContent("Slice is a virtual data container: it names one segment of a one-dimensional chart and renders nothing on its own. The three slices below power the channel-mix donut in Acquisition.")
defsRow = Stack([slicePaid, sliceSocial, sliceRest], "row", "s")
slicePaid = Slice("Paid search", 35)
sliceSocial = Slice("Paid social", 41)
sliceRest = Slice("Email + content + referral", 24)`
};
