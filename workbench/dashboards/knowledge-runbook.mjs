export default {
  id: "knowledge-runbook",
  name: "Knowledge Base Runbook",
  description: "Vault sync outage runbook: triage, five recovery steps, troubleshooting and escalation contacts.",
  program: `root = Stack([
  headerCard,
  triageCard,
  runbookCard,
  troubleshootCard,
  referenceCard,
  appendixCard
])
headerCard = Card([
  CardHeader("RB-114 · Vault sync outage runbook", "Knowledge platform · owner Priya Nair · last reviewed Dec 2, 2026"),
  TagBlock(["kb-operations", "sev-1", "reviewed 2026-12-02"], "sm"),
  TextContent("Use this page when the shared vault stops syncing or the publish pipeline fails. Work top to bottom: triage first, then the five recovery steps, then verify. Escalate after 30 minutes or on any sign of note loss."),
  headerActions
])
headerActions = Buttons([btnRun, btnCopy, btnIncident], "row")
btnRun = Button("Run checklist", null, "primary")
btnCopy = Button("Copy command", null, "secondary")
btnIncident = Button("Open incident", null, "tertiary")
triageCard = Card([
  CardHeader("Triage before you touch anything", "Two minutes that prevent most self-inflicted outages"),
  TextCallout("info", "In scope", "Sync lag over 5 minutes, publish jobs failing, search index stale over 15 minutes, one writer stuck at 0 percent."),
  Callout("warning", "Stop on any data-loss signal", "Overwritten notes, disappearing attachments, or conflicting copies across devices. Freeze the vault and page the incident commander before continuing.", true),
  TextContent("Confirm you have vault admin access and that the #inc-kb-sync channel is open. Steps 1 and 2 are read-only; nothing restarts until step 3."),
  triageMeta
])
triageMeta = Stack([triageOwner, triageSla])
triageOwner = IconText(Icon("shield-check", "status"), "info", "m", "Priya Nair", "Runbook owner · knowledge platform", true, "horizontal")
triageSla = IconText(Icon("timer", "time"), "warning", "m", "30-minute escalation", "Page the commander if sync is still red", true, "horizontal")
runbookCard = Card([
  CardHeader("Recovery procedure", "Follow in order · paste output into the incident thread"),
  InlineHeader("Before you start", "Access, channel, and a frozen snapshot of the vault."),
  MarkDownRenderer("Announce in #inc-kb-sync: starting RB-114 on vault VLT-02, build 1.18.4. Confirm a snapshot exists before step 3, and record command output after every step."),
  InlineHeader("The five steps", "Steps 1-2 observe only. Step 3 restarts sync. Steps 4-5 verify."),
  recoverySteps,
  Separator(),
  InlineHeader("Confirm recovery", "Healthy means lag under 60 seconds and zero dead-letter jobs."),
  verifyCode,
  TextContent("If lag stays high or the dead-letter queue keeps growing, open the troubleshooting section below instead of retrying the restart.")
])
recoverySteps = Steps([stepOne, stepTwo, stepThree, stepFour, stepFive])
stepOne = StepsItem("Check sync health", "Read-only. Record lag, stuck writers, and queue depth as the baseline for the thread.")
stepTwo = StepsItem("Inspect the publish queue", "List failed jobs. Note the oldest failure first; it usually names the stuck note.")
stepThree = StepsItem("Restart the sync worker", "The only disruptive step. Writers pause for about a minute, then resume on their own.")
stepFour = StepsItem("Drain the dead-letter queue", "Requeue one failed job at a time so a single bad note cannot block the rest.")
stepFive = StepsItem("Verify search and publish", "Confirm the index catches up and a test publish lands on the site.")
verifyCode = CodeBlock("bash", "kb sync status --vault VLT-02\nkb publish tail --last 20\nkb index lag --window 15m")
troubleshootCard = Card([
  CardHeader("Troubleshooting and FAQ", "Match the symptom, then follow the fix"),
  Stack([troubleshootAccordion])
])
troubleshootAccordion = Accordion([stallItem, publishItem, indexItem])
stallItem = AccordionItem("sync-stall", "Sync stuck at 0 percent for one writer", [stallText, stallCode, stallCallout])
stallText = TextContent("One device holds a lock the worker will not take away. Ask the writer to close the vault on that device, then clear the stale lock from admin.")
stallCode = CodeBlock("bash", "kb locks list --vault VLT-02\nkb locks clear --writer marcus-laptop --vault VLT-02")
stallCallout = Callout("info", "Never clear all locks at once", "Clearing every lock together can fork the vault. Clear one writer at a time and recheck status between clears.")
publishItem = AccordionItem("publish-fail", "Publish jobs failing with server errors", [publishText, publishCode, publishContacts])
publishText = TextContent("Repeated server errors mean the renderer is down, not the vault. Check the publish service first; vault commands will look healthy and mislead you.")
publishCode = CodeBlock("bash", "kb publish status --last 1h\nkb publish retry --job pb-9921 --once")
publishContacts = EntityList([{ left: "Publish on-call", right: "Jonas Weber · #inc-kb-sync", rightVariant: "text" }, { left: "Renderer dashboard", right: "status.internal / publish", rightVariant: "text" }], "default", { left: "Contact", right: "Details", rightVariant: "text" })
indexItem = AccordionItem("index-stale", "Search results older than 15 minutes", [indexNote, indexText, indexActions])
indexNote = TextCallout("warning", "Reindex is slow", "A full reindex takes about 20 minutes on VLT-02. Warn the channel first so nobody mistakes the gap for data loss.")
indexText = TextContent("Check whether the indexer cursor is moving before forcing a rebuild. A stuck cursor means the indexer crashed; a moving cursor means it is only behind.")
indexActions = Buttons([btnReindex, btnHealth], "row")
btnReindex = Button("Copy reindex command", null, "secondary")
btnHealth = Button("Open search health", null, "tertiary")
referenceCard = Card([
  CardHeader("Commands and contacts", "Copy-paste reference · every command is scoped to vault VLT-02"),
  InlineHeader("Command reference", "Read-only unless marked restart."),
  cmdTable,
  Separator(),
  InlineHeader("Escalation path", "Page after 30 minutes stuck, immediately on data loss."),
  contactList
])
cmdTable = Table([colCommand, colPurpose, colRisk])
colCommand = Col("Command", ["kb sync status", "kb publish tail", "kb locks list", "kb worker restart", "kb index rebuild"])
colPurpose = Col("Purpose", ["Lag, writers, queue depth", "Newest publish jobs", "Writers holding locks", "Restart the sync worker", "Force a full search reindex"])
colRisk = Col("Risk", [Tag("Read-only", null, "sm", "success"), Tag("Read-only", null, "sm", "success"), Tag("Read-only", null, "sm", "success"), Tag("Restart", null, "sm", "warning"), Tag("Slow", null, "sm", "danger")])
contactList = EntityList([{ left: "Incident commander", right: "Amara Diallo · page INC-KB", rightVariant: "text" }, { left: "Vault admin", right: "Priya Nair · #inc-kb-sync", rightVariant: "text" }, { left: "Publish on-call", right: "Jonas Weber · #help-publish", rightVariant: "text" }, { left: "Search owner", right: "Tomas Reyes · #help-search", rightVariant: "text" }], "default", { left: "Role", right: "Contact", rightVariant: "text" }, { left: "Escalation", right: "Page after 30 min", rightVariant: "text" })
appendixCard = Card([
  CardHeader("Appendix: topology and ownership", "How sync, publish, and search fit together"),
  vaultDiagram,
  vaultPhoto,
  TextContent("Sync writes into the vault, publish renders approved notes to the site, and search reads from its own index. Lag in one lane does not mean the others are broken, which is why this runbook checks each lane separately."),
  Separator(),
  InlineHeader("Document ownership", "Who keeps this page honest."),
  ownerStack
])
vaultDiagram = ImageBlock("https://picsum.photos/seed/kb-topology/880/260", "Vault sync topology: writers, vault, publish, search")
vaultPhoto = Image("Vault cabinet in the Oslo office", "https://picsum.photos/seed/kb-vault/480/200")
ownerStack = Stack([ownerLine, reviewLine, sloLine])
ownerLine = IconText(Icon("book-open", "docs"), "neutral", "m", "Priya Nair", "Owner · knowledge platform team", true, "horizontal")
reviewLine = Text(null, "Next review", "Mar 2026 · or after the next sev-1", "text", "sm")
sloLine = BoldText(null, "Sync lag SLO", "Under 60 seconds, 99.5 percent of weeks", "text", "md")`
};
