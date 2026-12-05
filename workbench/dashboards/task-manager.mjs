export default {
  id: "task-manager",
  name: "Personal Task Manager",
  description: "Daily task workspace: progress, filters, editable task table, today's focus, routines and a new-task modal.",
  program: `root = Stack([
    headerCard,
    progressCard,
    filterCard,
    tasksCard,
    focusCard,
    routineCard,
    viewsCard,
    newTaskModal
  ])
  headerCard = Card([
    CardHeader("My tasks — December week", "Personal workspace · 26 tasks · 3 overdue · next deadline Fri Dec 11"),
    TextContent("Finish the client proposal first, then clear the two overdue reviews. Everything else can wait until Friday."),
    Stack([metricDone, metricWeek], "row", "s", "stretch", "start", true),
    headerActions,
    refreshBtn
  ])
  metricDone = MetricIndicatorInline("18/26", "Done · 69% complete", { direction: "up", value: 6 })
  metricWeek = MetricIndicatorInline("5 due", "Due this week · 3 overdue", { direction: "down", value: 2 })
  headerActions = Buttons([btnNew, btnToday], "row")
  btnNew = Button("New task", null, "primary", "normal", "small")
  btnToday = Button("Today", null, "secondary", "normal", "small")
  refreshBtn = IconButton("Refresh tasks", refreshIcon, null, "secondary", "medium", "circle")
  refreshIcon = Icon("refresh-cw", "actions")
  progressCard = Card([
    CardHeader("Progress", "18 of 26 done · 5 in progress · 3 to do"),
    progressBar,
    Stack([progressMetric], "row", "s", "stretch", "start", true)
  ])
  progressBar = SingleStackedBarChart(["Done", "Doing", "To do"], [18, 5, 3])
  progressMetric = MetricIndicatorInline("69%", "Complete · up 8 pts this week", { direction: "up", value: 8 })
  filterCard = Card([
    CardHeader("Filters", "Chips filter the table · switches control visibility"),
    Stack([statusChips, viewSwitches], "column", "s", "stretch", "start", false)
  ])
  statusChips = Chips("task-filter", "multiple", [chipAll, chipWork, chipPersonal])
  chipAll = ChipItem("all", "All")
  chipWork = ChipItem("work", "Work")
  chipPersonal = ChipItem("personal", "Personal")
  viewSwitches = SwitchGroup("task-toggles", [switchDone, switchMine], "card")
  switchDone = SwitchItem("Show completed", "Include done rows", "show-done", true)
  switchMine = SwitchItem("Only mine", "Hide delegated tasks", "only-mine")
  tasksCard = Card([
    CardHeader("Tasks — editable", "Click any cell to edit · 6 rows · sorted by due date"),
    TextContent("Review order: proposal first, then the two overdue reviews, then Friday deadlines."),
    taskGrid
  ])
  taskGrid = EditableTable("tasks", [{ type: "text", key: "title", header: "Task" }, { type: "text", key: "owner", header: "Owner" }, { type: "date-single", key: "due", header: "Due" }, { type: "select", key: "status", header: "Status", options: [{ value: "todo", label: "To do" }, { value: "doing", label: "Doing" }, { value: "done", label: "Done" }] }], [{ id: "t1", values: ["Finish client proposal draft", "Me", "2026-12-11", "doing"] }, { id: "t2", values: ["Review Q4 invoice batch", "Me", "2026-12-06", "todo"] }, { id: "t3", values: ["Book dentist appointment", "Me", "2026-12-07", "todo"] }, { id: "t4", values: ["Prep sprint demo notes", "Priya", "2026-12-09", "doing"] }, { id: "t5", values: ["File travel expenses", "Me", "2026-12-10", "todo"] }, { id: "t6", values: ["Water plants and tidy desk", "Me", "2026-12-05", "done"] }])
  focusCard = Card([
    CardHeader("Today's focus", "3 items · about 2.5 hours of deep work"),
    focusList
  ])
  focusList = ListBlock([focusOne, focusTwo, focusThree], "number", "default")
  focusOne = ListItem("Finish client proposal draft", "Acme rebrand · due Fri · 90 min deep work block", null, "Start")
  focusTwo = ListItem("Clear overdue invoice reviews", "2 invoices · 45 min · needs receipts from Sam", null, "Open")
  focusThree = ListItem("15-min shutdown ritual", "Plan tomorrow, inbox zero, log wins", null, "Done")
  routineCard = Card([
    CardHeader("Routines and work mode", "Daily checklist plus how today should feel"),
    Stack([dailyChecks, energyPicker], "column", "s", "stretch", "start", false)
  ])
  dailyChecks = CheckBoxGroup("daily-routine", [checkInbox, checkReview])
  checkInbox = CheckBoxItem("Inbox zero", "Process new notes and email", "inbox-zero", true)
  checkReview = CheckBoxItem("Weekly review", "Friday 16:00 · clear stale tasks", "weekly-review")
  energyPicker = RadioGroup("work-mode", [radioDeep, radioAdmin], "deep")
  radioDeep = RadioItem("Deep work", "Two-hour block, notifications off", "deep")
  radioAdmin = RadioItem("Admin sweep", "Small tasks, email, errands", "admin")
  viewsCard = Card([
    CardHeader("Views", "Board status · calendar deadlines · notes"),
    viewsTabs
  ])
  viewsTabs = Tabs([tabBoard, tabCal, tabNotes])
  tabBoard = TabItem("board", "Board", [boardTable])
  boardTable = Table([bTask, bStatus, bOwner])
  bTask = Col("Task", ["Client proposal draft", "Invoice batch review", "Sprint demo notes"])
  bStatus = Col("Status", [Tag("Doing", null, "sm", "info"), Tag("Overdue", null, "sm", "danger"), Tag("To do", null, "sm", "warning")])
  bOwner = Col("Owner", ["Me", "Me", "Priya"])
  tabCal = TabItem("calendar", "Calendar", [calTable])
  calTable = Table([cWhen, cWhat])
  cWhen = Col("When", ["Sat Dec 5", "Sun Dec 6", "Fri Dec 11"])
  cWhat = Col("What", ["Shutdown ritual + tidy desk", "Invoice reviews due", "Client proposal deadline"])
  tabNotes = TabItem("notes", "Notes", [notesText])
  notesText = TextContent("Decisions from Monday: proposal goes out Friday noon, invoices need Sam's receipts, demo moved to Thursday. Keep Friday morning free for overflow.")
  newTaskModal = Modal("New task", false, [modalIntro, newForm], "md")
  modalIntro = TextContent("Draft a task with title, notes, due date and effort. This dialog stays closed until opened from New task.")
  newForm = Form("new-task", newFormActions, [fcTitle, fcNotes, fcDue, fcEffort])
  fcTitle = FormControl("Title", titleInput)
  titleInput = Input("new-title", "e.g. Send invoice follow-up", "text", { required: true })
  fcNotes = FormControl("Notes", notesArea)
  notesArea = TextArea("new-notes", "Context, links, acceptance criteria", 4)
  fcDue = FormControl("Due date", duePicker)
  duePicker = DatePicker("new-due", "single")
  fcEffort = FormControl("Effort", effortSlider)
  effortSlider = Slider("new-effort", "discrete", 1, 5, 1, [3], "Effort 1-5")
  newFormActions = Buttons([btnCreate, btnCancel], "row")
  btnCreate = Button("Create task", null, "primary")
  btnCancel = Button("Cancel", null, "secondary")`
};
