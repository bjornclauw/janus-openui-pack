export default {
  id: "service-request",
  name: "Service Request Intake",
  description: "Full-page facilities and equipment service request form with validation, choices and a confirmation step.",
  program: `root = Stack([
  headerCard,
  columns,
  confirmModal
])
headerCard = Card([
  CardHeader("Facilities service request — Building Ops", "Request SR-2026 · draft, not yet submitted · Facilities and equipment"),
  TextContent("Tell us what needs attention in your space. Fill in the required fields and choose Submit request — the runtime validates the form and routes it to triage. Nothing is sent until you submit."),
  TagBlock(["Facilities", "Equipment", "Draft — not submitted"], "sm")
])
columns = Stack([formCard, sideCard], "row")
formCard = Card([
  CardHeader("Request details", "Fields marked required are validated by the runtime on submit"),
  TextCallout("info", "How this form works", "Complete every required field, then choose Submit request. Validation, saving and routing call the Janus runtime (ctx.openui); without it the buttons are inert and your entries stay local."),
  Separator(),
  intakeForm,
  Separator(),
  notifyStack
])
intakeForm = Form("service-request", formButtons, [fcTitle, fcDetails, fcLocation, fcWindow, fcUrgency, fcServices, fcAccess, fcSystems, fcWorktype])
fcTitle = FormControl("Work title", Input("title", "e.g. AHU-3 rattling in Level 4 east wing", "text", { required: true, minLength: 8 }), "Required. Include the asset tag when you know it — it routes faster.")
fcDetails = FormControl("What is happening?", TextArea("details", "Describe symptoms, noises, leaks, error codes and who is affected", 4, { required: true, minLength: 20 }), "Required. Two or three sentences help triage; mention safety impact first.")
fcLocation = FormControl("Building and floor", Select("location", [locA, locB, locC], "Choose a building and floor", { required: true }), "Required. Pick the closest match; add the room number in the title.")
locA = SelectItem("meridian-l4", "Meridian Tower — Level 4")
locB = SelectItem("meridian-b1", "Meridian Tower — Basement plant room")
locC = SelectItem("coppershop", "Coppershop Annex — Workshop floor")
fcWindow = FormControl("Needed-by window", DatePicker("neededBy", "range", { required: true }), "Required. Choose a start and end date; emergency work is triaged same-day.")
fcUrgency = FormControl("Urgency", Slider("urgency", "discrete", 1, 5, 1, [3], "Urgency (1 low – 5 critical)"), "Slide to set impact: 1 is cosmetic, 5 means people or operations are stopped.")
fcServices = FormControl("Services needed", CheckBoxGroup("services", [svcHvac, svcElectrical, svcPlumbing]))
svcHvac = CheckBoxItem("HVAC and ventilation", "Air handling, filters, thermostats", "hvac", true)
svcElectrical = CheckBoxItem("Electrical", "Lighting, outlets, breakers", "electrical")
svcPlumbing = CheckBoxItem("Plumbing and leaks", "Sinks, toilets, visible water", "plumbing")
fcAccess = FormControl("Site access", RadioGroup("access", [accHours, accOut], "hours"))
accHours = RadioItem("Business hours", "Engineer may enter 8:00–18:00", "hours")
accOut = RadioItem("Out of hours only", "Coordinate entry with reception first", "out-of-hours")
fcSystems = FormControl("Affected systems", Chips("systems", "multiple", [sysAhu, sysLighting, sysChiller]))
sysAhu = ChipItem("ahu-3", "AHU-3")
sysLighting = ChipItem("lighting-l4", "Level 4 lighting")
sysChiller = ChipItem("chiller-2", "Chiller 2")
fcWorktype = FormControl("Work type", OptionCards("worktype", "single", [wtRepair, wtInstall, wtPreventive]))
wtRepair = OptionCard("repair", "Repair", "Fix something broken or faulty", null)
wtInstall = OptionCard("install", "Install or move", "New kit, moves and changes", null)
wtPreventive = OptionCard("preventive", "Preventive check", "Scheduled inspection or service", null)
formButtons = Buttons([Button("Submit request", null, "primary"), Button("Reset", null, "secondary")], "row")
notifyStack = Stack([
  Label("Notifications"),
  notifySwitches
])
notifySwitches = SwitchGroup("notify", [swEmail, swManager], "card")
swEmail = SwitchItem("Email updates", "Send status changes for SR-2026 to me", "email", true)
swManager = SwitchItem("Copy my manager", "Also notify Dana Whitfield on approval", "manager")
sideCard = Card([
  CardHeader("Request summary", "Live recap of SR-2026 · requester Sam Okafor"),
  EntityList([{ left: "Request", right: "SR-2026", rightVariant: "text" }, { left: "Type", right: "Facilities repair", rightVariant: "text" }, { left: "Location", right: "Meridian Tower L4", rightVariant: "text" }, { left: "SLA", right: "2 business days", rightVariant: "text" }, { left: "Requester", right: "Sam Okafor", rightVariant: "text" }, { left: "Cost centre", right: "CC-4410", rightVariant: "text" }], "default"),
  Separator(),
  TextCallout("warning", "What happens next", "1. Triage reviews SR-2026 within 4 business hours. 2. An engineer is assigned and you get an email with a visit window. 3. Urgency 5 issues are escalated same-day — call ext. 4400 as well."),
  TextCallout("success", "Ready to submit", "Submit request validates the required fields through the runtime, then opens the confirmation. Reset clears the form back to these defaults.")
])
confirmModal = Modal("Request received — SR-2026", false, [TextContent("Thanks — SR-2026 is with Building Ops triage. Expected first response within 4 business hours; urgency 5 issues are escalated same-day.")], "md")`
};
