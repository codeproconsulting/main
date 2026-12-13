# ProConsulting • Mobile interface specification

13 December 2026 · UI-M · Decision draft for review · No implementation approved here

**Design for the minute between calls.** A counsellor unlocks the phone, sees the next obligation, finds the right enquiry and leaves with an unambiguous record of what happened. An owner can check a month's spending with the same confidence. The visual signature is a slim column of times or amounts aligned beside a legible list of people and work. Reserve colour for the current action and exceptions. Avoid a compressed desktop dashboard.

## Evidence and limits

Source baseline `Proconsulting-App` at `405c75f`. Inventory covers 34 Expo entries plus the layout, and the embedded modes below. Read `index.ts` → `src/app/_layout.tsx` → `src/NativeWorkspace.tsx` → `src/WorkspaceRoute.tsx` with `workspace-router.ts`. The route files commonly re-export the same view. Editing those wrappers alone will miss the UI. The local StaffWorkspace inside NativeWorkspace is distinct from the separate `src/StaffWorkspace.tsx` WebView implementation. Do not rebuild the latter as the app. Keep intentional browser exits clearly labelled.

I inspected the 22 repository preview images together at reduced scale in `docs/previews`, plus routes, components and styles. These are historical synthetic examples. They establish composition, not current pixel sizes, clipping on a specific device or live behaviour. No live staff accounts or fresh device session were used. Component presence does not establish access. Verify reachability under the intended role before changing gated content.

| Preview set (PNG stems) | What is visible | Decision to test |
|---|---|---|
| navigation-signin-compact, navigation-counselor, navigation-owner, navigation-offline | Brand and connection text repeat above every destination. More groups are legible but management grows vertically. | Reserve the logo for sign-in and account, allow title to own the bar. Keep offline age visible. |
| today-populated, role-reminders | A boxed count, boxed task and separate open buttons compete. Empty reminders still show paging controls. | Let one overdue line and dated rows carry urgency. Keep page context when empty. |
| discovery-compact, manual-lead-discovery-compact, saved-views-discovery-compact, leads-long-name | Adding views and creation pushes results down. Edit occupies an entire row within a result. | Collapse utility controls, expose first result and preserve long names. |
| lead-owner-filters, saved-lead-views, lead-assignment, contact-enquiries | Similar blue rectangles mean a value, navigation, selection and submission. | Give each a distinct shape and interaction. Keep entered and applied values separate. |
| manual-enquiry-retry, follow-up-snooze | Important recovery copy competes with a dense form. Short time choices read like independent submits. | Pin the outcome to the affected form. Show selected time and the existing commit behaviour. |
| application-time, appointment-time | Date, time and status controls repeat across consecutive rows. | Group date and time with timezone. Separate status transitions from editing. |
| role-finance, role-finance-compact | Back, year, month text, load and mode controls precede the ledger. Compact view barely reaches the modes. | Treat the period as one control and move entry into a focused form. |
| role-report, account-updates | Reports lead with explanation and buttons. Update and restart have near-equal treatment. | Lead with scope and result. Show one relevant update action for the current state. |

Source scan of 138 top-level src TSX modules found 59 containing StyleSheet.create and 85 with inline object styles. Counts overlap. Replace duplicated presentation at the point each family is migrated. A wholesale style rewrite risks changing mount lifetimes and losing drafts.

## Product research and decisions

Primary sources reviewed on the date above. These are documented workflows, not an app-store ranking or claims about measured conversion. Each decision below is a proposal.

| Product and source | Useful behaviour | Application and limit |
|---|---|---|
| [HubSpot mobile records](https://knowledge.hubspot.com/records/work-with-records-in-the-hubspot-mobile-app) | Saved views, quick filters and record tabs separate choosing a record from working on it. Attachments have activity context. | Put the current view beside the list title, with filters beneath. Keep a stable lead identity across subviews. Do not add default-tab preferences or persist search history. |
| [Linear Mobile](https://linear.app/mobile) | Inbox gives immediate work a short path and lets users defer interruptions. | Open an actionable row directly. Keep snooze discoverable as text. No swipe-only controls, destructive swipe or assumed write success. |
| [Stripe Dashboard mobile](https://docs.stripe.com/dashboard/mobile) | Balances and transaction history have distinct reading and action paths. | Make period, spend and ledger primary. Recording an expense is deliberate. Do not imply banking or processing a payment. |
| [Android list and detail](https://developer.android.com/develop/ui/compose/layouts/adaptive/list-detail) | Available width determines whether selection and detail coexist. | Keep one active surface on phones. At tablet width allow a read-only list beside detail only if selection, Back and draft guards remain equivalent. No Compose dependency. |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Contrast, predictable focus, visible labels and alternatives to dragging are testable. | Use these as a baseline plus native screen reader and font scaling checks. A screenshot cannot certify accessibility. |

## Shared construction rules

Use `assets/proconsulting.png` after comparison to web `public/Logo_main.png`. Preserve its aspect ratio. Existing navy #0B1B3A for principal text, blue #2B4EAE for action, pink #E91E8C only for brand detail or a 3-unit marker paired with text. White surface, #F7F8FC grouped background, #EEF3FB selected fill, #40516E secondary text, #E5E7EB decorative divider. Use a high-contrast labelled outline for invalid fields and an explicit Error prefix. Never rely on pink text on white. No green brand, gradients, decorative avatars, new icon fonts or shadows on rows.

All sizes are logical units and minimums. System family, regular and semibold. 14/20 metadata, 16/24 fields and row names, 20/28 titles, 28/36 amount or priority figure. Tabular numbers. At increased font scale allow line height to grow and move trailing values below the label before truncation. Use 4 within a label, 8 between related elements, 12 row padding, 16 screen gutter, 24 between groups, 32 between major sections. At 360 width content is 328. A 64 time column and 12 gap leave 252 for content. At 320 or 150% text move time above the subject. At 600+ centre forms up to 560. At 840+ permit a 320 list, 24 gap and flexible detail with 24 outside. If either side cannot fit, fall back to a single pane. Never mount two live editors.

| Proposed primitive under src/ui | Contract and states |
|---|---|
| Screen, TopBar, TabBar | One safe-area owner. 56 minimum bar with 48 Back, flexible title, one 48 labelled action or menu. Root has no Back. 64 bottom bar plus inset, equal columns, 20–24 consistent outline icons from available assets with text. Blue selected text and small indicator plus selected semantics. Keep Today, Leads, Tasks, More and the existing two-item editorial subset. Hide tabs exactly where the editor guard does today. |
| WorkRow, MoneyRow, Section | White list, inset hairline after leading column, no enclosing box per item. Minimum 64 for two lines, 84 for three. Subject then secondary data then exception if needed. One press target with chevron for navigation. Separate sibling action for independent selection. No nested presses. Align amounts to trailing edge by decimal precision. |
| Action, Choice, Field | 48 minimum target including icons. Filled blue and white label only for the active form submit. Text action for cancel, radio/checkmark for choice, chevron for drill-in. Radius 8 controls, 12 group, 20 top of sheet. Label stays above 52 minimum input, helper or error below. Leave date format and validation intact. |
| SelectionSheet, EditScreen | Short single choice uses bottom sheet with title, selected item, close, scroll and safe inset. Long or multi-field work uses full screen with Cancel, title, Save. Keep focus in sheet, return it to opener. Back closes keyboard, transient surface then guarded route. No drag required. |
| StateLine, Outcome | Online is quiet. Show last sync and expiry when stale, item-specific saved/queued state, explicit reason if blocked. Announce change once. Keep unresolved results visible after scroll. Never map a generic error to permission loss or a failed write to a safe retry. |

One scroll owner per vertical area. Keep virtualized lists and stable keys. Put the action bar above the keyboard with matching bottom padding and scroll the active input into view. Use existing transitions, 100 ms pressed tint, 180–220 ms sheet entry, no number animation or bouncing. With reduced motion use immediate state changes. Support TalkBack and VoiceOver in visual order. Announce selected tab, result scope, full amount and currency, due date and timezone. Require 4.5:1 for normal text, 3:1 for meaningful boundaries and large text. Use visible focus on external keyboards.

## M1 Foundations, access and Today

Start with tokens and WorkRow in a synthetic Today example, then migrate bar and navigation around it. At 390 × 844 the first read should be title, one due summary, first dated item and next section. Keep the restrained time column even when no icon is available.

    Today                                     Reminders
    3 overdue follow-ups                         Review
    Next 24 hours
    09:30   Follow-up title                           ›
            Destination · current stage
    11:00   Appointment title                         ›
            Office time
    Application deadlines
    …
    Today          Leads          Tasks          More

Numbers are layout examples only. Use existing values and original partial-list qualifications. No inferred totals.

| Entry | Source | Current pressure → replacement and proof |
|---|---|---|
| `_layout (shell)` | `src/app/_layout.tsx` → `src/NativeWorkspace.tsx` | Shared shell wraps every route. Keep Navigator, route context, session and foreground ownership mounted. Sign-in gets a single logo at 160 wide, persistent email and password labels, one submit, error beneath title and offline recovery only when permitted. Verify keyboard and expired access. |
| `/` | `src/app/index.tsx` → `src/NativeWorkspace.tsx` | Today repeats identity and cards. Use the timeline above, retain explicit overdue count scope, meeting limits, expiry review and reminder links. With no work show the next available destination. Editorial users see only current entitlements. |
| `/more` | `src/app/more.tsx` → `src/NativeWorkspace.tsx` | Management links compete with sign-out. Separate work, reporting, configuration, account and destructive rows with small headings. Preserve role order within groups and show external browser indicator. Check owner, restricted manager, counsellor and editorial menus. |
| `/account` | `src/app/account.tsx` → `src/AccountUpdates.tsx` | Update controls and saved data share a scroll. Separate installed version, available action, saved workspace age and removal. Show restart consequences alongside restart. Verify pending drafts survive cancellation. |

### Paths that bypass ordinary tabs

In NativeWorkspace the teamCalendarOnly branch returns its own shell. Keep sign-out and a labelled team context at the top. Present only the currently permitted calendar, applications, review reminders, document expiry and lost reasons in a clearly labelled chooser. Start with the existing default. Check the calendar-only variant as well as the multi-tool variant. Do not import the owner menu or expose disabled staff modules. For editorial Today, make Open blog studio the prominent action and put refresh beneath it. For interrupted startup, distinguish loading a saved workspace from authenticating. An expired snapshot must never flash a previous person’s work.

## M2 Finance and payment evidence

**First priority after the shared shell.** The month is a lens on spending, the expense is a record, and a draft is neither. Keep those three visually distinct. Work inside Finance.tsx, ExpenseReceipt.tsx, SavedFinanceDraft.tsx, PaymentReferences.tsx and PaymentRecoveryQueue.tsx. Keep existing owner checks, background concealment and access recheck above every new view. Never render a cached total while access is unresolved.

| Entry | Source | Current pressure → replacement and proof |
|---|---|---|
| `/finance` | `src/app/finance.tsx` → `src/Finance.tsx` | A manual month, year navigation and three modes push spending down. Use one period row, spend total, budget sentence, ledger heading with Filters and a visible Record expense action. Keep year and budget as labelled destinations. At 360 × 740 show first expense without scrolling in the normal populated state. |

    ‹ Finance                              Year
    December 2026 ▾                         GBP
    £1,240.00
    £260.00 left of £1,500.00
    ───────────────────────────────────────────
    Expenses                            Filters
    08 Dec   Office supplies             £42.00
             Cash · Office
    06 Dec   Utilities                  £108.00
             Bank transfer
    [             Record expense              ]

Use synthetic values for review only. Place action above tabs in browse mode, in the same foreground layer as its form in entry mode. Ensure last row can scroll fully above both. With unresolved drafts or stale access, safety copy takes precedence over row count.

| Mode | Layout and behaviour | Exit proof |
|---|---|---|
| Month and year | Month control opens a focused period selector, retains accepted YYYY-MM input and explicit load. Year view shows year, total, then twelve aligned periods only where supplied, month labels left and values right. Saved figures show saved time before amount. Keep existing share scope visible. | Distinguish missing periods from zero, clear stale labels on successful reload, keep previous period if selector cancelled. |
| Spending | Use description and amount on line one, date, category and method below. Keep void status as text adjacent to amount. Filter sheet groups search, category, method, status, reset and apply according to current update semantics. Show filtered count and subtotal separately from month spend. Category and method breakdowns follow the list with aligned amounts. | Filter to zero and reset. Total for month does not silently become subtotal. Large amount moves to own line. |
| Entry, copy, change or void where offered | Single column, amount with persistent GBP, description, date, payee, category, method, reference, notes as supported. Preserve original required fields. Show copied origin and new-record intent. Keep reason and consequence inside the existing change flow. Never reuse the source identity as a new entry. | Test invalid decimals, long payee, cancelled copy, keyboard on last field and unconfirmed save. Disable duplicate submit. |
| Budget | Period and current value first, proposed amount below, then save. Above budget show the excess in words. Any bar clamps only its visual width. | Missing, zero, exactly met and overspent produce distinct labels. No division by zero. |
| Receipt | Show linked expense and file state above choose, preview and removal. Separate local selection from uploaded file. Keep preview within private flow, replace/remove away from navigation. | Cancel picker, deny access and return from background. No previous image remains visible when access changes. |
| Device drafts | Visible saved count and capacity from existing rules, date and amount per draft. Label saved on device. Distinguish editing a draft from recording spend. | Draft alone never changes totals. Return preserves edits or invokes existing discard guard. |
| Customer references and recovery | Inside authorised lead show reference, current status, history and attempted-write outcome. Recovery queue rows show event state and available inspection. Use read-only styling for evidence. | No implied settlement, receipt amount, retry, unlock or marker dismissal. Unknown stays unresolved. Keep all unavailable capabilities hidden. |

## M3 Leads and contact work

| Entry | Source | Current pressure → replacement and proof |
|---|---|---|
| `/leads` | `src/app/leads.tsx` → `src/NativeWorkspace.tsx` | Search, saved views, priority and pagination compete. Use title with New, 48 search with clear and existing submit, single applied-view line and Filters. Preserve server page and local subset messages. Verify a wrapped long name, stage, destination and next due item remain legible. |
| `/lead-views` | `src/app/lead-views.tsx` → `src/SavedLeadViews.tsx` | Saved and current controls look alike. Show active selection with check, private scope under heading, exclusions beside save, removal in separate row action. Failed update retains the selected filters. |
| `/create-lead` | `src/app/create-lead.tsx` → `src/ManualLeadCreate.tsx` | A long form can hide the recovery instruction. Group identity, contact, service, destination and notes, keep required format visible. Unknown creation pins existing same-attempt recovery above the action. No second create. |
| `/pipeline` | `src/app/pipeline.tsx` → `src/Pipeline.tsx` | Column concepts on a phone consume width. Use stage selector above vertical results with stage count and existing paging. Preserve per-stage position. OfflinePipeline must label subset and available saved edits. |
| `/contact-enquiries` | `src/app/contact-enquiries.tsx` → `src/ContactEnquiries.tsx` | Linked enquiries can be mistaken for possible matches. Show shared identity then confirmed records with individual service and stage. Keep duplicate review separate. Return to source lead without losing page. |
| `/csv-review` | `src/app/csv-review.tsx` → `src/CsvReview.tsx` | Local checks and server jobs can appear interchangeable. Put file validation and server references under distinct headings with job state, source and last check. Forget local reference must never read as cancel import. Test with fictitious columns only. |

**Lead workspace** in NativeWorkspace LeadEditor and LeadTimeline. Keep five existing destinations Overview, Activity, Tasks, Documents, Edit. At standard scale use an accessible horizontal tab strip with the selected label brought into view and a visible continuation edge. At large scale use a labelled section selector listing all five. Keep enquiry name and short service/destination line above it. Back returns to the same filtered page. Never force a fresh page on a local tab change.

| Embedded components in src | Design decision | Check |
|---|---|---|
| LeadOwnerFilter, LeadTeamFilter, RoutingSpecialties, ClaimQueue | Place owner/team in filter sheet, specialties in management, available claims in a separate queue. Applied filters remain visible outside. | Restricted users cannot infer hidden names. A lost claim shows changed availability. |
| BulkLeadUpdates, BulkLeadTags, BulkFollowUps | Selection mode replaces primary bar with count, exit and one action chooser. Put reason, due time or tags in a focused review. | Explicit page scope, partial outcomes retained, no select-all implication. |
| ContactProfile, SharedContact, DuplicateReview | Distinguish facts on this enquiry from shared corrections. Stack source and survivor with labels repeated over differences, linked work and archive consequence. | Read the affected record before confirm. Narrow width preserves both identities. |
| LeadAssignment, LeadHandoff, HandoffInspection | Current owner → proposed owner, then reason and note. Pending evidence is a separate read-only section. | Interrupted handoff never looks complete. No action substitute for inspection. |
| LeadQualification, LeadNextAction, NextActionReview, LeadTags | Display current stage, qualifying detail, lost reason and deadline as key/value rows. Edit only the chosen section. Exceptions include expiry and reason. | Long imported statuses wrap. Unset differs from cleared. |
| LeadEducationProfile, LeadImmigrationProfile, LeadCustomFields | Use service-specific headings, persistent labels and field types from metadata. Optional empty values collapse in read mode only. | Both service variants, long custom choices and dirty Back. |
| LeadCommunication, CommunicationReview, LeadMessageTemplates, ContactAttempt | Lead with permitted channel and scope. Put template preview before existing action and outcome before notes. | Unknown consent never appears affirmative. Copying text is not sending it. |
| ActivityHistory, NoteCorrections and timeline | Time gutter with actor, event and body. Keep correction reason and version under corresponding entry. Composer stays clear of keyboard. | Older-page load preserves position. Corrected and original versions remain distinguishable. |
| Consultations | Show destination, responsible counsellor and completion date together on each row. Separate log action from appointment booking. | Changing lead owner must not change the displayed recorded attribution. |
| LeadDocuments, DocumentUpload, DocumentVersions, DocumentRequests, DocumentExpiryReview, DocumentChecklistFollowUp | Group by requirement, current document first, versions below. Show expiry in text. Separate request history, private upload and internal task. | Missing, expired, review pending, replaced and failed upload can be told apart without colour. |

## M4 Follow-ups, appointments and applications

| Entry | Source | Current pressure → replacement and proof |
|---|---|---|
| `/tasks` | `src/app/tasks.tsx` → `src/NativeWorkspace.tsx` | Repeated controls obscure deadlines. Put due grouping and owner scope above a time-led list. Use one inline exception per row, open editor on existing action. Verify partial pages and saved search. |
| `/history` | `src/app/history.tsx` → `src/FollowUpHistory.tsx` | Open and closed work can look alike. Show completion or cancellation and outcome before dates. Keep lead context and filters on return. |
| `/escalations` | `src/app/escalations.tsx` → `src/TaskEscalations.tsx` | Hour thresholds are easy to misread. Group enabled state, units and threshold. Place consequence by Save. A disabled rule must look distinct from zero hours. |
| `/reminders` | `src/app/reminders.tsx` → `src/Reminders.tsx` | Paging and refresh compete with unread work. Use All and Unread with existing page scope, one refresh and clear read state. Mark read only through supported action. Test empty intermediate page. |
| `/agenda` | `src/app/agenda.tsx` → `src/SavedAgenda.tsx` | A saved schedule can look live. Pin saved time and expiry, then dated groups. Preserve offline read limits and do not offer live mutations. |
| `/appointments` | `src/app/appointments.tsx` → `src/Appointments.tsx` | Duplicate headings and status buttons crowd appointment time. Use date strip, timed rows and focused detail. Select current scope before the week. Keep explicit reschedule, completion, no-show and cancel intents separate. |
| `/applications` | `src/app/applications.tsx` → `src/Applications.tsx` | List, status and deadlines share space. Lead with institution, course, intake and deadline. Open case summary with stage and links to checklist, tracking and tasks. Saved view labels freshness. |

- **FollowUpCreate, FollowUpEditor, FollowUpOwnerFilter, FollowUpHistory, TaskDelegation, TaskReminderChoices, TaskRepair.** Split outcome from scheduling. In snooze mode show selected interval and target time, retain explicit reason. Keep recurrence and recovery details next to the occurrence. Check cancelled delegation, uncertain next occurrence and unassigned staff.
- **AppointmentCalendar, AppointmentWeek, TeamCalendar, AppointmentCreate, AppointmentAttendees, AppointmentServiceType, AppointmentNotes, AppointmentReminderChoices, AppointmentRepair, OfficeDateTime.** Switch between personal and allowed team scope above the date. On compact widths use a selected-day agenda with existing week navigation. In booking place service, attendees, start/end and zone before conflicts. Keep override reason next to warning. Show repair history outside editable details. Check midnight crossing, overlapping events, long attendees, unsaved notes and availability conflict.
- **Applications, ApplicationCreate, ApplicationChecklistTemplates, CaseTracking, CaseReminders, CaseFollowUps, TeamCases, TeamCaseTask, SavedApplications.** Keep case identifier visible when opening partner selection or applying a checklist. Distinguish applying a template from completing requirements. Label reminders versus linked work. Verify read-only team detail, empty checklist and deadline with no time.

## M5 Reports and administration

All reports use title, period/scope, one primary measure, breakdown, then existing drill-through. Show numerator and denominator together when available. Use 14-unit labels, 16-unit values, right-aligned counts and 8-unit gaps. Show no matches separately from unavailable data. Never calculate organisation totals from a page.

| Entry | Source | Current pressure → replacement and proof |
|---|---|---|
| `/consultations` | `src/app/consultations.tsx` → `src/ConsultationReport.tsx` | Counsellor and country are buried in filter prose. Start with applied destination, counsellor and period, then count and paired result rows. Return from enquiry preserves all three and page. |
| `/my-consultations` | `src/app/my-consultations.tsx` → `src/PersonalConsultations.tsx` | Personal scope could resemble management. Display My consultations and destination breakdown, no team picker. Test empty country. |
| `/connections` | `src/app/connections.tsx` → `src/ConnectionReport.tsx` | Show recorded connection definition before counts. Keep source categories and unknown values separate from conversion. |
| `/intake-report` | `src/app/intake-report.tsx` → `src/IntakeReport.tsx` | Put intake window and stored values above grouped counts. Distinguish blank intake from zero records. |
| `/lost-reasons` | `src/app/lost-reasons.tsx` → `src/LostReasonReport.tsx` | Long reasons compete with totals. Wrap names left and keep counts aligned right. Preserve unclassified. |
| `/workload-report` | `src/app/workload-report.tsx` → `src/WorkloadReport.tsx` | Show owner, open volume and scope together. Keep unassigned distinct and preserve navigation back from detail. |
| `/aged-enquiries` | `src/app/aged-enquiries.tsx` → `src/AgedEnquiries.tsx` | Label age since record update. Show date and owner together. Do not call it last contact. |
| `/stage-age` | `src/app/stage-age.tsx` → `src/StageAgeReport.tsx` | Show current stage and age basis on each row. Unknown stage date remains unknown. |
| `/cohort-conversion` | `src/app/cohort-conversion.tsx` → `src/CohortConversion.tsx` | Pair cohort period with current converted count and base. Avoid suggesting historical conversion dates. |
| `/application-cohorts` | `src/app/application-cohorts.tsx` → `src/ApplicationCohorts.tsx` | Lead with intake and current case stages. Keep case counts distinct from people. |
| `/document-readiness` | `src/app/document-readiness.tsx` → `src/DocumentReadiness.tsx` | Show required, ready and outstanding labels as supported. A missing checklist is not complete. |
| `/task-deadline-report` | `src/app/task-deadline-report.tsx` → `src/TaskDeadlineReport.tsx` | Put owner scope and due window before grouped counts. Keep overdue and upcoming labels explicit at date boundary. |
| `/checklist-template-settings` | `src/app/checklist-template-settings.tsx` → `src/ChecklistTemplateSettings.tsx` | Index by service, show requirement list before edit. Keep inactive templates distinct. Back preserves edits. |
| `/message-template-settings` | `src/app/message-template-settings.tsx` → `src/MessageTemplateSettings.tsx` | Group by channel with short preview. Keep full editor and reason in one form. Preview cannot imply delivery. |
| `/custom-field-settings` | `src/app/custom-field-settings.tsx` → `src/CustomFieldSettings.tsx` | Show field type and current choices before change. Keep long choice lists vertical and preserve inactive definitions. |
| `/partner-settings` | `src/app/partner-settings.tsx` → `src/PartnerSettings.tsx` | Search first, then institution or partner type. Keep new entry separate from editing a match. Test similarly named entries. |

For StaffTimezoneSettings and staff-timezone-context show existing zone and resulting example time. For CounselorAvailability and CounselorLeave show weekly hours separately from date exceptions. For FirstResponseSettings and InactivitySettings label working time versus days without activity. DigestEmailPreference and OverdueDigestPreview must distinguish subscription from preview. ReminderSummary, TeamReviewReminders and TeamExpiryPreview should retain team scope at drill-in. Check actual parent access before exposing any component.

## M6 Blog studio

| Entry | Source | Current pressure → replacement and proof |
|---|---|---|
| `/articles` | `src/app/articles.tsx` → `src/ArticleLibrary.tsx` | Many modes share ArticleLibrary. Start with title search, status and author scope, rows with title and publication state. Open one article with Body, Details and Publication destinations. Only show allowed operations. Return to same list and page. |

1. ArticleCreate and ArticleDuplicate show title and slug together. State whether this creates a separate draft. ArticleBulkArchive uses count, affected titles and results. Never combine archive with the normal row press.
2. ArticleVisualEditor, ArticleBodyEditor, ArticleAppendEditor, ArticleBodyView and ArticleTableForm use one active editing surface. Keep toolbar above keyboard with labelled overflow for lists, media, video and tables. Show source mode distinctly, preserve unsupported content warnings and provide a readable preview. A wide table scrolls locally.
3. ArticleCover, ArticleImageDetails, ArticleMediaLibrary and ArticleMediaUpload use a two-column picker on phones, selected outline and check, full preview and separate alt/caption labels. Mark public media before upload. Never reuse a private receipt or document picker.
4. ArticleMetadataEditor, ArticleTags, ArticleCanonical, ArticleSocial and ArticleFeatured group search preview, URL, tags and social overrides. Show inherited versus supplied values. Long URLs wrap in review.
5. ArticlePublicationEditor, ArticleHistory and ArticleRecovery show current state, proposed visibility and timezone, then allowed action. Show recovery candidate beside current timestamp before replacement. Test unpublished edits, scheduled time, stale version, failed save and publisher restrictions.

## M7 Offline and acceptance

Offline is a state of the same screen. Show saved time, scope and available operations. Guard with NavigationGuard and WorkspaceRoute. Do not move persistence into presentation, introduce automatic retries or cache additional fields.

| Source pairs | Presentation and test |
|---|---|
| OfflineEnquiry, PendingManualEnquiries | Mark saved versus pending creation. When acknowledgement is unknown show the existing same-attempt path. Never duplicate a record to test recovery. |
| SavedNoteForm, PendingNotes | Identify parent safely, keep draft text local and separate queue action from server submission. Check discard cancellation. |
| SavedLeadEditForm, PendingLeadEdits | Show change summary and reason. On conflict keep blocked state and original draft. |
| SavedCreationForm, PendingCreations | Show new follow-up and due time. No completed indicator before confirmation. |
| SavedFollowUpForm, PendingFollowUps | Distinguish changing an existing task from creating one. Preserve allowed retry conditions. |
| PendingAppointmentDrafts, SavedFinanceDraft | Present local drafts separately from scheduled meetings and posted expenses. Enforce existing access and expiry. |

### Before and after acceptance scripts

| Start | Synthetic interaction | Required visible result |
|---|---|---|
| Today | Open due item, choose snooze, dismiss, reopen and complete the existing path | The selected time is unambiguous. Return restores the original queue with the actual outcome. |
| Leads | Open a saved view, apply a team filter if available, page forward, enter a lead, start a note, cancel Back | Typed note and visible identity survive. Explicit exit restores the same search scope. |
| Finance | Open a month with one void and one active item. Filter to the void, reset, start entry, background, return | Active subtotal differs from month when filtered. No sensitive content before required recheck. Draft is not posted. |
| Offline | Open a permitted saved task, queue an edit, restart, reconnect with an unknown response | Queue label survives. No false success or second send created by the redesign. |
| Blog studio | Change body, choose image, cancel, inspect preview, return | Correct insertion point and body retained. No change to publication state. |

## Continuation contract

**Cursor UI-M0 · awaiting explicit design execution approval.** First approved session captures synthetic baselines and builds M1. Next M2, then M3–M7. Each heading is a connected work package. Coordinate corresponding W phases in [[Web UI Redesign]]. A user selecting one platform narrows that approval. No production changes, EAS release or import follow from a design approval.

At start read AGENTS.md in both roots, current vault wall, this cursor and only the relevant sections. Reconcile route and role differences since baseline. Consult matching Expo version docs before touching APIs. Use existing components first. Never change loaders, API shape, permissions, session, offline storage, attempt identifiers, dates or destructive semantics to match a drawing. If data is absent omit the optional element and log the dependency.

For each package capture a synthetic before and after on Android at 360 × 740 and 412 × 915, check 320 width, large text, keyboard, system Back, reduced motion and screen reader order. Check iOS safe areas and tablet split only where available. Exercise owner, counsellor, restricted manager and editorial paths as relevant. Test loading, empty, populated, denial, stale, offline, interrupted write and resume where supported. Compare same data and scale. No private screenshots. Require no clipped labels, no last control behind keyboard, one primary per active task, same permissions and intact back stack. Cross-check preview examples against actual runtime. Record unavailable devices as pending.

Run mobile lint, TypeScript no-emit and affected tests once per connected batch, full mobile tests at integration. On budget cutoff finish a safe boundary and save phase, completed routes and modes, changed paths, checks, evidence location, blockers, next file and first missing action here and in the active session handoff. Never start from research again. Resume missing modes first. Revert only the isolated presentation changes if a guard, amount, visibility rule or draft regresses. No rollout from static review.

Design method informed by mobile-app-ui-design and [Unslop by Damir Sokolovsky](https://heydamir.design/unslop), CC BY 4.0. Product examples inform interaction choices only.
