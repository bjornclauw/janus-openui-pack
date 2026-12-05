export default {
  id: "deal-room",
  name: "Client deal room",
  description: "Account workspace for Helios Manufacturing: facts, open deals, activity and documents for the B2B sales team.",
  program: `root = Stack([
  heroBrand,
  tierTags,
  headerActions,
  accountTabs,
  interactionsCard
])
heroBrand = ImageTextLarge("https://picsum.photos/seed/helios-brand/640/200", "Helios logo", "Helios Manufacturing", "Enterprise account · Owner Priya Nair · Q4 focus: expansion and renewal", true)
tierTags = TagBlock(["Enterprise", "Strategic", "Expansion", "Renewal Mar 12"], "sm")
headerActions = Buttons([Button("Schedule QBR", null, "primary"), Button("Open in CRM", null, "secondary")], "row")
accountTabs = Tabs([overviewTab, activityTab, documentsTab])
overviewTab = TabItem("overview", "Overview", [factBlock, kpiBlock, oppBlock, buyingBlock, revTrend, spendMix])
factBlock = SnippetCardBlock([factArr, factRenewal, factHealth], "grid", true)
factArr = SnippetCardItem("arr", factArrLeft, BoldText(null, "$486k", "ARR · +12% YoY", "metric", "md"))
factArrLeft = IconText(Icon("dollar-sign", "money"), "success", "m", "Annual revenue", "Contracted ARR", true, "horizontal")
factRenewal = SnippetCardItem("renewal", factRenewalLeft, Text(null, "Mar 12", "Base renewal · 97 days out", "text", "sm"))
factRenewalLeft = ImageText("https://picsum.photos/seed/helios-team/80/80", "Team", "Renewal", "Base contract", false, "horizontal", 40)
factHealth = SnippetCardItem("health", factHealthLeft, BoldText(null, "62", "Health score · Green", "metric", "md"))
factHealthLeft = IconText(Icon("heart", "status"), "success", "m", "Account health", "NPS plus support trend", true, "horizontal")
kpiBlock = OverviewCardBlock([kpiPipe, kpiWeighted, kpiClose], "grid", true)
kpiPipe = OverviewCardItem("pipe", IconText(Icon("filter", "sales"), "info", "m", "Open pipeline", "Two expansion opps", true, "horizontal"), MetricIndicatorInline("$812k", "Open pipeline", { direction: "up", value: 9 }))
kpiWeighted = OverviewCardItem("weighted", ImageText("https://picsum.photos/seed/helios-priya/64/64", "Priya", "Weighted value", "Commit plus upside", false, "horizontal", 40), MetricIndicatorInline("$445k", "Probability weighted", { direction: "up", value: 14 }))
kpiClose = OverviewCardItem("close", Text(null, "Target close", "Mutual action plan", "text", "sm"), MetricIndicatorInline("Dec 20", "Expansion decision", { direction: "up", value: 2 }))
oppBlock = CompositeCardBlock([oppExpand, oppAddon], "grid", true)
oppExpand = CompositeCardItem("expand", oppExpandHead, [oppExpandBody, oppExpandMetric], oppExpandFoot)
oppExpandHead = ImageTextLarge("https://picsum.photos/seed/helios-plant/480/180", "Plant", "Platform expansion — 240 seats", "Negotiation · Decision Dec 20", true)
oppExpandBody = Text(null, "Procurement review", "Legal redlines due Wednesday", "text", "sm")
oppExpandMetric = MetricIndicatorInline("$410k", "Expansion ARR", { direction: "up", value: 6 })
oppExpandFoot = { price: MetricIndicatorWithStrikethrough("$410k", "Negotiated", "$438k", { direction: "down", value: 6 }), button: Button("Open opportunity", null, "primary") }
oppAddon = CompositeCardItem("addon", oppAddonHead, [oppAddonBody], oppAddonFoot)
oppAddonHead = ImageText("https://picsum.photos/seed/helios-analytics/160/120", "Analytics", "Analytics add-on", "Proposal · Decision Jan 10", false, "horizontal", 56)
oppAddonBody = BoldText(null, "$402k", "Proposal value · 3-year term", "metric", "sm")
oppAddonFoot = { price: BoldText(null, "$402k", "List · volume discount applied", "metric", "sm"), button: Button("View quote", null, "secondary") }
buyingBlock = ContextCardBlock([buyChampion, buyFinance], "grid", true)
buyChampion = ContextCardItem("champion", Tag("Champion · Dana Reyes", null, "sm", "success"), "VP Operations backs the expansion; wants the ROI one-pager by Friday.", "gray")
buyFinance = ContextCardItem("finance", "CFO sign-off — Tomas Lindqvist", "Needs the 3-year TCO against the Riverside quote before Dec 13.", "gray")
revTrend = AreaChart(["Q1", "Q2", "Q3", "Q4"], [Series("Recognized", [96, 112, 121, 138]), Series("Target", [100, 110, 120, 130])], "linear", "Quarter", "$k", 200)
spendMix = HorizontalBarChart(["Operations", "Engineering", "Logistics"], [Series("License spend", [210, 164, 98])], "grouped", "$k")
activityTab = TabItem("activity", "Activity", [activityIntro, contactTable, budgetPie, activityActions])
activityIntro = TextContent("Buying-centre touches from the last 30 days. The full thread lives in the CRM.")
contactTable = Table([colContact, colRole, colStatus])
colContact = Col("Contact", ["Dana Reyes", "Tomas Lindqvist", "Mei Chen", "Jonas Weber"])
colRole = Col("Role", ["VP Operations", "CFO", "Security Lead", "Plant Manager"])
colStatus = Col("Status", [Tag("Champion", null, "sm", "success"), Tag("Approver", null, "sm", "info"), Tag("Security review", null, "sm", "warning"), Tag("End user", null, "sm", "neutral")])
budgetPie = PieChart(["Licenses", "Services", "Support"], [472, 194, 146], "donut")
activityActions = Buttons([Button("Log interaction", null, "primary"), Button("Schedule follow-up", null, "secondary")], "row")
documentsTab = TabItem("documents", "Documents", [docBlock, docNext])
docBlock = CompositeCardBlock([docProposal, docSecurity, docContract], "grid", true)
docProposal = CompositeCardItem("proposal", docProposalHead, [docProposalBody, docProposalTags], docProposalFoot)
docProposalHead = ImageText("https://picsum.photos/seed/helios-doc1/160/120", "Proposal", "Proposal v3", "Sent Dec 2 · viewed 4 times", false, "horizontal", 56)
docProposalBody = Text(null, "With procurement", "Awaiting redlines · due Wednesday", "text", "sm")
docProposalTags = TagBlock(["Pricing", "MSA"], "sm")
docProposalFoot = { price: MetricIndicatorWithStrikethrough("$410k", "Proposed ARR", "$438k", { direction: "down", value: 6 }), button: Button("Send update", null, "primary") }
docSecurity = CompositeCardItem("security", docSecurityHead, [docSecurityBody], docSecurityFoot)
docSecurityHead = ImageText("https://picsum.photos/seed/helios-doc2/160/120", "Security", "Security review", "6 follow-ups open · reply by Wed", false, "horizontal", 56)
docSecurityBody = BoldText(null, "6 open", "Questionnaire follow-ups · Lena owns", "metric", "sm")
docSecurityFoot = { price: BoldText(null, "Included", "Covered by support plan", "metric", "sm"), button: Button("Upload answers", null, "secondary") }
docContract = CompositeCardItem("contract", docContractHead, [docContractBody], docContractFoot)
docContractHead = ImageText("https://picsum.photos/seed/helios-doc3/160/120", "Contract", "MSA redlines", "Legal round 2 · 4 clauses left", false, "horizontal", 56)
docContractBody = Text(null, "With legal", "Liability cap still open · call Thursday", "text", "sm")
docContractFoot = { price: MetricIndicatorWithStrikethrough("$486k", "Renewal base", "$502k", { direction: "down", value: 3 }), button: Button("Request approval", null, "secondary") }
docNext = TextContent("Next step: Lena uploads the security answers by Wednesday, then Priya sends the revised MSA to unblock the Dec 20 close.")
interactionsCard = Card([interactionsHead, interactionsStack, nextBody, nextActions])
interactionsHead = CardHeader("Recent interactions", "Last three touches · full thread in the CRM")
interactionsStack = Stack([interactionsList])
interactionsList = ListBlock([touchOne, touchTwo, touchThree], "number", "default")
touchOne = ListItem("ROI call with Dana Reyes", "Dec 4 · 30 min · expansion business case agreed, one-pager due Friday", null, "View notes")
touchTwo = ListItem("Security Q and A with Mei Chen", "Dec 3 · 6 questionnaire follow-ups taken away by Lena", null, "View notes")
touchThree = ListItem("TCO review with Tomas Lindqvist", "Dec 2 · 3-year comparison vs Riverside requested before Dec 13", null, "View notes")
nextBody = TextContent("Next step: Priya sends the revised MSA to procurement by Wednesday 10:00, keeping the Dec 20 close.")
nextActions = Buttons([Button("Assign follow-up", null, "primary")], "row")`
};
