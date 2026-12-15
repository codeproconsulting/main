# ProConsulting • Mobile interface specification

**Jump to** · [[#Decision order and native design framework|Decision order and native design framework]] · [[#M1 Foundations, access and Today|M1]] · [[#M2 Finance and payment evidence|M2]] · [[#M3 Leads and contact work|M3]] · [[#M4 Follow-ups, appointments and applications|M4]] · [[#M5 Reports and administration|M5]] · [[#M6 Blog studio|M6]] · [[#M7 Offline and acceptance|M7]] · [[#Continuation contract|Continuation contract]]

13 December 2026 · UI-M · Decision draft for review · No implementation approved here

**Design for the minute between calls.** A counsellor unlocks the phone, sees the next obligation, finds the right enquiry and leaves with an unambiguous record of what happened. An owner can check a month's spending with the same confidence. The visual signature is a slim column of times or amounts aligned beside a legible list of people and work. Reserve colour for the current action and exceptions. Avoid a compressed desktop dashboard.

## Decision order and native design framework

**Web first, mobile second.** This companion is ready for planning and review. Start a native redesign only after the approved web scope or a direct mobile instruction. Use the same terminology, amount basis and permission boundaries as [[Web UI Redesign]]. Keep platform-specific navigation, focus and input. No package installation or automatic feature activation follows from this report.

### M0 • how to start a phase

1. Identify the active role, registered entry, branch in NativeWorkspace and actual foreground component. Compare with the table in this guide. A file can exist behind a disabled capability. Do not expose it to match a drawing. Source behaviour and security take precedence.
2. Capture a synthetic short and long case on a compact phone. Draw the resting state and the hardest transient state side by side. Mark keyboard, safe insets, scroll owner, first focus, confirmation, escape and the exact item that must remain visible on return. Include denial, no network and an expired snapshot in the state map.
3. Pick the layout and principle from the numbered card. Build the top-to-bottom reading order first. Place the primary action where a thumb can reach it without covering the final row. Check with each hand and with a screen reader. Retain native text selection, user font scale and keyboard actions.
4. Prototype the transition using isolated fixture data. Ask a tester to identify the current item, the effect of the next tap and what has reached the server. Record a wrong answer, repeated tap, missed target or lost draft before judging visual polish.
5. Implement a connected package only when approved. Compare with the original capture at the same scale and run the named exception on each card. Do not treat an untested device or inaccessible role as a pass.

### Reasoning behind each gesture and visual material

| Principle used in cards | Native instruction | Evidence of failure |
|---|---|---|
| Aim · [Fitts’s law](https://lawsofux.com/fittss-law/) | Make the row itself the primary target, reserving a separate 48-unit sibling for a second intent. Avoid precise taps near a system gesture edge. | Accidental row opening while selecting, or the keyboard consumes the first tap. |
| Choice · [Hick’s law](https://lawsofux.com/hicks-law/) | Keep frequently compared alternatives visible. Put a long, infrequent selection in a titled picker with current value. Never hide the only escape inside overflow. | User opens several menus to find one due action or cannot tell whether a value is already applied. |
| Group · [Gestalt proximity](https://lawsofux.com/law-of-proximity/) | Position time, amount or state close to the correct subject. Repeat short labels after wrapping. | At 200% text an exception appears to belong to the next item. |
| Recognise · [Nielsen’s heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) | Keep identity, period, scope and the current selection visible through interruptions. | After a phone interruption the tester cannot name the affected case or filter. |
| Feedback · same heuristics | Distinguish local edit, queued work, accepted change and unresolved write. Provide persistent text and one announcement. | A local draft appears posted, or a second tap submits twice. |
| Prevent · same heuristics | Isolate discard, void, archive and sign-out. Present consequences in the existing confirmation flow. | A cancelled Back loses text, a background snapshot shows private details or a failed attempt looks safe to repeat. |
| Compare · direct alignment | Match time or amount columns across adjacent rows. Repeat units and scope when rows stack. | A tester adds a void to active spending or confuses current owner and recorded counsellor. |
| Navigate · [Android adaptive layout](https://developer.android.com/develop/ui/compose/layouts/adaptive/list-detail) | Show list then detail on compact screens. Back returns to the same object and offset. Additional width can reveal context without remounting editors. | Rotation clears the selection or Back exits the whole workspace from a picker. |

**Visual decision.** Adopt opaque grouped native lists, a clear title and flat controls with explicit states. Reject neumorphic relief as a selected-state signal. Disable shadows in a mock-up and check every action remains recognisable. Allow [platform materials](https://developer.apple.com/documentation/TechnologyOverviews/adopting-liquid-glass) only if system navigation supplies them and foreground contrast survives. No custom glass over financial or applicant information. Avoid a miniature bento dashboard. Each separate card should correspond to a separate task, never each individual field. Use one hero amount or deadline and reserve motion for a real change in layer. No count-up effect on money or confetti for routine completion.

The [Expo Native UI skill](https://github.com/expo/skills/blob/main/plugins/expo/skills/expo-native-ui/SKILL.md) informs list, inset and keyboard choices. Use one vertical scroll owner, virtualise an unbounded list and account for the header and bottom area once. A platform recommendation is not permission to install an SDK, change the navigator or introduce a native module. Verify versions and build requirements in the mobile repository before implementation. Prefer built-in behaviour where it satisfies existing session and draft guarantees.

### Recipes for the execution cards

Read each numbered card alongside its source row and the mode tables in the phase. First column identifies destination, then layout and principle, then the visual order and the hard case to verify. An arrow denotes reading order, not an instruction to execute a mutation.

| Layout | Build in this order | Exit and state restoration |
|---|---|---|
| Shell | Safe top edge, title, contextual action, scrollable body, eligible tabs above the system inset. Keep sign-in independent. | Hardware Back closes the nearest transient state through the existing guard. A role change must replace a restricted destination before showing stale content. |
| List | Search or current scope, one filter trigger, applied summary, inset rows, existing page controls with scope. Name, supporting facts and exception form one reading unit. | Preserve query, cursor and scroll anchor. Announce page changes without reading the entire list again. |
| Detail | Parent identity, highest-risk warning, section selector, one foreground section and contextual command. Keep related records below the active responsibility. | Close child before parent. After a successful edit announce the changed section. Never mount a second editor during rotation. |
| Form | Persistent labels, errors near inputs, related choices in a radio group, contextual reason, one submit. Use full screen when the keyboard and a sheet would compete. | Keep keyboard type appropriate to the field. Test external keyboard, paste and last input. Unsaved changes follow current guard. |
| Review | Scope and evidence above consequence. Separate local, remote, attempted and confirmed sections. Place safe exit first in destructive confirmations. | Keep conflicting versions visible. Do not auto-retry when focus returns. Preserve submission identifier and affected subject. |
| Agenda | Selected day and zone above time-led rows. Place conflicts and overdue words on the affected event. At large text move time above subject. | Restore week, day, page and team scope. Never map Back to a change of appointment state. |
| Ledger | Visible period, currency and full spend, budget statement, applied subset, dated ledger, entry action and separate owner tools. | Returning from a receipt restores the correct expense. Backgrounding conceals content and preserves required recheck. |
| Report | Scope, period, coverage, numerator and base, aligned groups, then available detail or share. Replace wide tables with repeated labels. | Reopen the same breakdown after drill-through. Never share automatically or show a total for a partial page without a qualifier. |
| Studio | Saved state, one editing mode, relevant toolbar above keyboard, readable preview, explicit publication destination. | Dismiss media picker back to selection. Keep source and visual modes consistent. Do not publish via a generic save gesture. |

### State language, touch and accessibility

Use “Saved on this device” for a retained local draft, “Waiting to sync” only for an actual queue entry, “Checking access” before private content is available and “Couldn’t confirm save” when outcome is unknown. A confirmation from the server is required for “Saved to CRM”. Preserve existing recovery instructions if more specific. Show the affected item on screen and announce just the changed state. No repeated alert on every render.

At 360 width with 16 gutters, a 48 trailing target and 12 gap leave 268 for a label. A long amount or name moves to another line before abbreviation. A full-width primary control needs at least 48 plus the safe inset and 12 breathing room. When the keyboard opens, scroll the focused field, error and next action into view. A bottom action must not float over the final item. At 320 width and doubled text never force two long buttons into one row. Use actual screen-reader labels for dates, amounts and selection. Keep “Edit” distinct from “Open” and “Remove device copy” distinct from deleting a stored record.

The web colour measurements apply to identical opaque native pairs. Pink on white is 4.18:1, unsuitable for normal text. Blue on white is 7.49:1. The pale rule on white is 1.24:1, useful only for decoration. Verify actual disabled, focused, selected, pressed and high-contrast states on each platform. Do not use opacity alone to explain why access is unavailable.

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

### Execution cards M001–M004

| ID and destination | Layout and principle | Reading and action order | Exception to demonstrate |
|---|---|---|---|
| **M001** · `_layout (shell)` | Shell · Navigate | Session state → eligible workspace → current title → allowed tabs | Test sign-in with keyboard and background during access check. A restricted team calendar must never flash the main menu. |
| **M002** · `/` | Agenda · Choice | Nearest obligation → next 24 hours → upcoming meetings → deadlines → other tools | With no overdue items keep available work visible. Verify editorial Today opens Blog studio without loading a counsellor-only task list. |
| **M003** · `/more` | List · Navigate | Identity → workspace → reporting and management → account → sign-out | Use labelled separators. Test a long owner menu, a restricted role and the external-browser affordance. |
| **M004** · `/account` | Detail · Prevent | Installed version → available update action → saved workspace age → data removal | Cancel removal. Confirm the description distinguishes separate unsynced drafts. Never imply a restart is safe while a risky operation is unresolved. |

### Paths that bypass ordinary tabs

In NativeWorkspace the teamCalendarOnly branch returns its own shell. Keep sign-out and a labelled team context at the top. Present only the currently permitted calendar, applications, review reminders, document expiry and lost reasons in a clearly labelled chooser. Start with the existing default. Check the calendar-only variant as well as the multi-tool variant. Do not import the owner menu or expose disabled staff modules. For editorial Today, make Open blog studio the prominent action and put refresh beneath it. For interrupted startup, distinguish loading a saved workspace from authenticating. An expired snapshot must never flash a previous person’s work.

## M2 Finance and payment evidence

### Required reporting currency • PKR

**All office spending reports use Pakistani rupees.** This is the required design, not the current installed behaviour. See [[Web UI Redesign#Finance currency requirement • PKR]] for the complete release condition and legacy policy. The example below uses two active PKR expenses and excludes a void. The filter shown in the web example selects just the smaller expense.

| Surface | Native instruction | Failure to guard against |
|---|---|---|
| Finance.tsx | Use explicit PKR from the verified contract for period, year, budget, breakdowns, item details and share previews. Keep PKR in the accessible amount. Let wide amounts occupy their own line. | The current formatter assumes GBP. Do not display an old unit under a new label. |
| SavedFinanceDraft.tsx, finance-draft.ts, finance-preparation.ts | Currency must be known before editing or posting a prepared amount. Show local status and original currency when verified. Keep an attempted submission tied to its original values. | A legacy draft without a trustworthy unit needs review. Do not erase, reinterpret, or replay it. |
| finance-offline-summary.ts | Version month and year snapshots with currency. Keep saved time and expiry in the same group as amount. If a snapshot lacks the unit, request a compatible refresh without displaying it as rupees. | Account change, background and offline start must not reveal stale figures under new units. |
| mobile-api.ts and web app/admin/mobile-api.ts | Require a compatible contract for month, year, expense, budget, inspection and export. Prevent unversioned old clients from silently posting or displaying wrong-unit data. | Check a prior client, missing currency, mixed month and rejected save. Do not supply a default exchange rate. |
| Share and receipt | Use distinct Full month CSV, Filtered CSV and Year CSV text where enabled. State period, unit and scope before opening the OS share sheet. A receipt retains its actual source context. | Cancel share and return to the same filter. Browser fallback is explicit. Never export a partial PKR year as complete. |

**Fixture proof.** PKR 12,500.50 + PKR 499.50 gives PKR 13,000.00. A void PKR 900.00 does not change that sum. Budget PKR 15,000.00 leaves PKR 2,000.00. Filtering to the void leaves PKR 0.00 active in the subset. Confirm the same totals and labels with large text and a screen reader. The code change and historical data treatment require separate implementation approval.

**First priority after the shared shell.** The month is a lens on spending, the expense is a record, and a draft is neither. Keep those three visually distinct. Work inside Finance.tsx, ExpenseReceipt.tsx, SavedFinanceDraft.tsx, PaymentReferences.tsx and PaymentRecoveryQueue.tsx. Keep existing owner checks, background concealment and access recheck above every new view. Never render a cached total while access is unresolved.

| Entry | Source | Current pressure → replacement and proof |
|---|---|---|
| `/finance` | `src/app/finance.tsx` → `src/Finance.tsx` | A manual month, year navigation and three modes push spending down. Use one period row, spend total, budget sentence, ledger heading with Filters and a visible Record expense action. Keep year and budget as labelled destinations. At 360 × 740 show first expense without scrolling in the normal populated state. |

### Execution card M005

| ID and destination | Layout and principle | Reading and action order | Exception to demonstrate |
|---|---|---|---|
| **M005** · `/finance` | Ledger · Compare | Period and PKR → posted spending → remaining budget → subset → expenses → record expense | Test one-paisa amount, year summary, full versus filtered share, stale data, and an unconfirmed draft. Old unit data cannot render under a PKR heading. |

    ‹ Finance                              Year
    December 2026 ▾                         PKR
    PKR 13,000.00
    PKR 2,000.00 left of PKR 15,000.00
    ───────────────────────────────────────────
    Expenses                            Filters
    08 Dec   Office supplies         PKR 499.50
             Cash · Supplies
    06 Dec   Utilities            PKR 12,500.50
             Bank transfer
    [             Record expense              ]

Use synthetic values for review only. Place action above tabs in browse mode, in the same foreground layer as its form in entry mode. Ensure last row can scroll fully above both. With unresolved drafts or stale access, safety copy takes precedence over row count.

| Mode | Layout and behaviour | Exit proof |
|---|---|---|
| Month and year | Month control opens a focused period selector, retains accepted YYYY-MM input and explicit load. Year view shows year, total, then twelve aligned periods only where supplied, month labels left and values right. Saved figures show saved time before amount. Keep existing share scope visible. | Distinguish missing periods from zero, clear stale labels on successful reload, keep previous period if selector cancelled. |
| Spending | Use description and amount on line one, date, category and method below. Keep void status as text adjacent to amount. Filter sheet groups search, category, method, status, reset and apply according to current update semantics. Show filtered count and subtotal separately from month spend. Category and method breakdowns follow the list with aligned amounts. | Filter to zero and reset. Total for month does not silently become subtotal. Large amount moves to own line. |
| Entry, copy, change or void where offered | Single column, amount with persistent PKR, description, date, payee, category, method, reference, notes as supported. Preserve original required fields. Show copied origin and new-record intent. Keep reason and consequence inside the existing change flow. Never reuse the source identity as a new entry. | Test invalid decimals, long payee, cancelled copy, keyboard on last field and unconfirmed save. Disable duplicate submit. |
| Budget | Period and current value first, proposed amount below, then save. Above budget show the excess in words. Any bar clamps only its visual width. | Missing budget, rejected zero input, exactly met and overspent produce distinct labels. No division by zero. |
| Receipt | Show linked expense and file state above choose, preview and removal. Separate local selection from uploaded file. Keep preview private. Removal of device selection or copy never implies deletion of the stored file. | Cancel picker, deny access and return from background. No previous image remains visible when access changes. |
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

### Execution cards M006–M011

| ID and destination | Layout and principle | Reading and action order | Exception to demonstrate |
|---|---|---|---|
| **M006** · `/leads` | List · Recognise | Current view → search → filters → result scope → record rows → paging | Repeat a long-name test after opening a saved view. Keep the first result visible when filters close. Check local search wording offline. |
| **M007** · `/lead-views` | List · Prevent | Current criteria → excluded values → private saved views → open or remove | Show active selection separately from removal. Simulate failed update with unchanged filters and retain supported same-attempt recovery. |
| **M008** · `/create-lead` | Form · Feedback | Identity → telephone and email → service and destination → notes → create | With last field focused simulate a lost response. Keep only the safe original-attempt option. A second record must never be the recovery path. |
| **M009** · `/pipeline` | List · Navigate | Current stage and count → enquiries → stage page | Move between two stages, open a lead and return. Preserve stage page and clearly distinguish saved subset from live queue. |
| **M010** · `/contact-enquiries` | Detail · Recognise | Confirmed shared context → linked enquiries → one selected enquiry → source return | Test similar names with different service and stage. Duplicate review cannot imply a confirmed merge. |
| **M011** · `/csv-review` | Review · Prevent | File and mapping → validation → server checks → private staging → job references and recovery | Separate forgetting local references from server deletion. Inspect interruptions without running staging, recovery or deletion against live data. |

**Lead workspace** in NativeWorkspace LeadEditor and LeadTimeline. Keep five existing destinations Overview, Activity, Tasks, Documents, Edit. At standard scale use an accessible horizontal tab strip with the selected label brought into view and a visible continuation edge. At large scale use a labelled section selector listing all five. Keep enquiry name and short service/destination line above it. Back returns to the same filtered page. Never force a fresh page on a local tab change.

| Embedded components in src | Design decision | Check |
|---|---|---|
| LeadOwnerFilter, LeadTeamFilter, RoutingSpecialties, ClaimQueue | Place owner/team in filter sheet, specialties in management, available claims in a separate queue. Applied filters remain visible outside. | Restricted users cannot infer hidden names. A lost claim shows changed availability. |
| BulkLeadUpdates, BulkLeadTags, BulkFollowUps | Selection mode replaces primary bar with count, exit and one action chooser. Put reason, due time or tags in a focused review. | Explicit page scope, partial outcomes retained, no select-all implication. |
| ContactProfile, SharedContact, DuplicateReview | Distinguish facts on this enquiry from shared corrections. Stack source and survivor with labels repeated over differences, linked work and archive consequence. | Read the affected record before confirm. Narrow width preserves both identities. |
| LeadAssignment, LeadHandoff, HandoffInspection | Assignment shows current and proposed owner with reason. A separate handoff note mentions staff without assigning the enquiry. Show pending evidence separately. | Interrupted handoff never looks complete. No action substitute for inspection. |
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
| `/escalations` | `src/app/escalations.tsx` → `src/TaskEscalations.tsx` | Hour thresholds are easy to misread. Group recipient and overdue hours. Show consequence by Save. Keep inactivity and first-response policies in separate sections. |
| `/reminders` | `src/app/reminders.tsx` → `src/Reminders.tsx` | Paging and refresh compete with unread work. Use All and Unread with existing page scope, one refresh and clear read state. Mark read only through supported action. Test empty intermediate page. |
| `/agenda` | `src/app/agenda.tsx` → `src/SavedAgenda.tsx` | A saved schedule can look live. Pin saved time and expiry, then dated groups. Preserve offline read limits and do not offer live mutations. |
| `/appointments` | `src/app/appointments.tsx` → `src/Appointments.tsx` | Duplicate headings and status buttons crowd appointment time. Use date strip, timed rows and focused detail. Select current scope before the week. Keep explicit reschedule, completion, no-show and cancel intents separate. |
| `/applications` | `src/app/applications.tsx` → `src/Applications.tsx` | List, status and deadlines share space. Lead with institution, course, intake and deadline. Open case summary with stage and links to checklist, tracking and tasks. Saved view labels freshness. |

### Execution cards M012–M018

| ID and destination | Layout and principle | Reading and action order | Exception to demonstrate |
|---|---|---|---|
| **M012** · `/tasks` | Agenda · Aim | Owner and due scope → timed rows → update outcome → resulting state | Test snooze with the keyboard open. Verify current due time and proposed time are distinguishable and Back preserves the queue. |
| **M013** · `/history` | List · Recognise | Completed or cancelled scope → outcome → task date → linked record | Page into history and return via a lead. Confirm closed work cannot resemble a still-open urgent action. |
| **M014** · `/escalations` | Form · Group | Escalation purpose → eligible management recipient → overdue hours → save | Make hours explicit. Keep unavailable recipients separate from zero delay. Test a failed save without losing the selection. |
| **M015** · `/reminders` | List · Feedback | Scope and unread state → reminder → supported read action → older page | Marking read updates the appropriate count only. Test an empty unread page while another page exists. |
| **M016** · `/agenda` | Agenda · Feedback | Saved timestamp and expiry → saved meetings → application deadlines | No meetings does not hide deadlines. Expired access must remove private details and retain a safe exit. |
| **M017** · `/appointments` | Agenda · Navigate | Personal or team week → selected day → time and title → booking detail | Try a long attendee list, date crossing and cancelled change. Preserve selected scope after returning from linked lead. |
| **M018** · `/applications` | Detail · Group | Institution and course → intake, stage and deadline → checklist, tracking and tasks | Check two applications for one enquiry. Switching to saved view must not make a draft appear accepted. |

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
| `/workload-report` | `src/app/workload-report.tsx` → `src/WorkloadReport.tsx` | Show owner, open volume and scope together. Keep the assigned-work definition visible and preserve navigation back from detail. |
| `/aged-enquiries` | `src/app/aged-enquiries.tsx` → `src/AgedEnquiries.tsx` | Label age since record update. Show date and owner together. Do not call it last contact. |
| `/stage-age` | `src/app/stage-age.tsx` → `src/StageAgeReport.tsx` | Show current stage and age basis on each row. Unknown stage date remains unknown. |
| `/cohort-conversion` | `src/app/cohort-conversion.tsx` → `src/CohortConversion.tsx` | Pair cohort period with current converted count and base. Avoid suggesting historical conversion dates. |
| `/application-cohorts` | `src/app/application-cohorts.tsx` → `src/ApplicationCohorts.tsx` | Lead with the enquiry cohort month and current case stages. Keep case counts distinct from people. |
| `/document-readiness` | `src/app/document-readiness.tsx` → `src/DocumentReadiness.tsx` | Show required, ready and outstanding labels as supported. A missing checklist is not complete. |
| `/task-deadline-report` | `src/app/task-deadline-report.tsx` → `src/TaskDeadlineReport.tsx` | Put owner scope and due window before grouped counts. Keep overdue and upcoming labels explicit at date boundary. |
| `/checklist-template-settings` | `src/app/checklist-template-settings.tsx` → `src/ChecklistTemplateSettings.tsx` | Index by service, show requirement list before edit. Keep inactive templates distinct. Back preserves edits. |
| `/message-template-settings` | `src/app/message-template-settings.tsx` → `src/MessageTemplateSettings.tsx` | Group by channel with short preview. Keep full editor and reason in one form. Preview cannot imply delivery. |
| `/custom-field-settings` | `src/app/custom-field-settings.tsx` → `src/CustomFieldSettings.tsx` | Show field type and current choices before change. Keep long choice lists vertical and preserve inactive definitions. |
| `/partner-settings` | `src/app/partner-settings.tsx` → `src/PartnerSettings.tsx` | Search first, then institution or partner type. Keep new entry separate from editing a match. Test similarly named entries. |

### Execution cards M019–M034

| ID and destination | Layout and principle | Reading and action order | Exception to demonstrate |
|---|---|---|---|
| **M019** · `/consultations` | Report · Compare | Date and destination → recorded counsellor → grouped count → dated consultations | Test one destination with two counsellors and one counsellor across two destinations. Never substitute the current lead owner. |
| **M020** · `/my-consultations` | Report · Recognise | Personal date range → destination → summary or sessions → allowed share | Verify personal context survives switching modes. The shared summary is distinct from the visible page of sessions. |
| **M021** · `/connections` | Report · Group | Definition of a connection → recorded, unknown and review states → available timing | Keep response timing labels complete. Never combine unknown with unsuccessful contact or present average as a deadline. |
| **M022** · `/intake-report` | Report · Compare | Intake period → month totals → grouped sources → remaining sources | Test a long source and partial data. Do not treat a missing row as zero or make an aggregate look like an individual enquiry. |
| **M023** · `/lost-reasons` | Report · Compare | Loss scope → reason labels and counts → allowed aggregate share | Preserve unknown labels and long reasons. Verify no identifying row details in aggregate presentation. |
| **M024** · `/workload-report` | Report · Navigate | Current assigned workload → owner count → accessible open enquiries → return | Keep scope visible in drill-through. Verify a reassigned record does not appear as historical productivity. |
| **M025** · `/aged-enquiries` | Report · Recognise | Age basis → latest record update → enquiry and page | Test an old contact with a recent profile edit. Keep record age distinct from last conversation. |
| **M026** · `/stage-age` | Report · Compare | Stage → known start or unavailable → duration → lead | Check a long imported stage and missing start. Do not display zero days when evidence is absent. |
| **M027** · `/cohort-conversion` | Report · Compare | Month cohort → current conversion count and base → source and campaign | Test no eligible base. Use a dash with an explanation rather than an invented percentage. |
| **M028** · `/application-cohorts` | Report · Group | Enquiry month → supplied with-case counts → sources → current case stages | Keep cases and people separately labelled. Check incomplete coverage and unavailable share. |
| **M029** · `/document-readiness` | Report · Feedback | Requirements coverage → application readiness → outstanding items → page scope | Verify a missing checklist cannot look complete. Identify scope before any supported share action. |
| **M030** · `/task-deadline-report` | Report · Navigate | Owner → deadline group → follow-up rows → linked enquiry | Keep filter and deadline basis visible on the second page. Return leads to the exact group. |
| **M031** · `/checklist-template-settings` | Form · Choice | Choose template or create → kind and country → categories → state → reason | Do not apply a checklist to a live case from this settings flow. Validate inactive state and dirty Back. |
| **M032** · `/message-template-settings` | Form · Prevent | Template title and channel → body → active state → reason | Preserve line breaks. A template save must not imply the message was sent. Check stale content. |
| **M033** · `/custom-field-settings` | Form · Group | Label and type → choices → existing visibility and stage requirements → save | Check a large collection of options under font scaling. Keep controls associated with the correct definition. |
| **M034** · `/partner-settings` | List · Recognise | Directory search → matching institution and type → new entry or authorised detail | Test two similarly named partners. Keep search text and page on return from editing or access denial. |

For StaffTimezoneSettings and staff-timezone-context show existing zone and resulting example time. For CounselorAvailability and CounselorLeave show weekly hours separately from date exceptions. For FirstResponseSettings and InactivitySettings label working time versus days without activity. DigestEmailPreference and OverdueDigestPreview must distinguish subscription from preview. ReminderSummary, TeamReviewReminders and TeamExpiryPreview should retain team scope at drill-in. Check actual parent access before exposing any component.

## M6 Blog studio

| Entry | Source | Current pressure → replacement and proof |
|---|---|---|
| `/articles` | `src/app/articles.tsx` → `src/ArticleLibrary.tsx` | Many modes share ArticleLibrary. Start with title search, status and author scope, rows with title and publication state. Open one article with Body, Details and Publication destinations. Only show allowed operations. Return to same list and page. |

### Execution card M035

| ID and destination | Layout and principle | Reading and action order | Exception to demonstrate |
|---|---|---|---|
| **M035** · `/articles` | Studio · Prevent | Library and filters → article → body or metadata → preview → publication decision | Test keyboard, image picker cancellation, stale revision and editor-only permissions. Do not apply a visibility change when closing preview. |

1. ArticleCreate and ArticleDuplicate show title and slug together. State whether this creates a separate draft. ArticleBulkArchive uses count, affected titles and results. Never combine archive with the normal row press.
2. ArticleVisualEditor, ArticleBodyEditor, ArticleAppendEditor, ArticleBodyView and ArticleTableForm use one active editing surface. Keep toolbar above keyboard with labelled overflow for lists, media, video and tables. Show source mode distinctly, preserve unsupported content warnings and provide a readable preview. A wide table scrolls locally.
3. ArticleCover, ArticleImageDetails, ArticleMediaLibrary and ArticleMediaUpload use a two-column picker on phones, selected outline and check, full preview and separate alt/caption labels. Label new uploads private. Show publisher-controlled visibility separately from choosing a public image. Never reuse a private receipt or document picker.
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

> Implement the approved mobile card range only. Compare the corresponding accepted web task with the actual native source. Reuse its vocabulary and outcome, then design for touch and interruptions. Read the selected card, recipe and embedded modes. Preserve all existing guards. Test the hard case and record the exact resume point.

| Approval | Package and cards | Evidence | Unresolved | Next file and action |
|---|---|---|---|---|
| Planning only | UI-M0, M001–004 | Existing previews and static source | Current device baseline and platform acceptance | After approved web scope and mobile authorisation, inspect src/NativeWorkspace.tsx and capture role-specific shells |

Record date, revision, role, device, font scale, offline state, route and submode. Mark each planned, captured, implemented, verified or blocked with evidence. A successful layout render does not verify Back, sync or data integrity. Keep a separate release status.


**Cursor UI-M0 · awaiting explicit design execution approval.** After web work, first approved mobile session captures synthetic baselines. Build M1 when authorised. Next M2, then M3–M7. Each heading is a connected work package. Coordinate corresponding W phases in [[Web UI Redesign]]. A user selecting one platform narrows that approval. No production changes, EAS release or import follow from a design approval.

At start read AGENTS.md in both roots, current vault wall, this cursor and only the relevant sections. Reconcile route and role differences since baseline. Consult matching Expo version docs before touching APIs. Use existing components first. Never change loaders, API shape, permissions, session, offline storage, attempt identifiers, dates or destructive semantics to match a drawing. If data is absent omit the optional element and log the dependency.

For each package capture a synthetic before and after on Android at 360 × 740 and 412 × 915, check 320 width, large text, keyboard, system Back, reduced motion and screen reader order. Check iOS safe areas and tablet split only where available. Exercise owner, counsellor, restricted manager and editorial paths as relevant. Test loading, empty, populated, denial, stale, offline, interrupted write and resume where supported. Compare same data and scale. No private screenshots. Require no clipped labels, no last control behind keyboard, one primary per active task, same permissions and intact back stack. Cross-check preview examples against actual runtime. Record unavailable devices as pending.

Run mobile lint, TypeScript no-emit and affected tests once per connected batch, full mobile tests at integration. On budget cutoff finish a safe boundary and save phase, completed routes and modes, changed paths, checks, evidence location, blockers, next file and first missing action here and in the active session handoff. Never start from research again. Resume missing modes first. Revert only the isolated presentation changes if a guard, amount, visibility rule or draft regresses. No rollout from static review.

Design method informed by mobile-app-ui-design and [Unslop by Damir Sokolovsky](https://heydamir.design/unslop), CC BY 4.0. Product examples inform interaction choices only.

### Mobile-first direction · 15 December 2026

The user explicitly prioritised mobile functionality, followed by mobile redesign, and deferred the web redesign until further instruction. M1 is the active mobile design package. Account saved-workspace removal now requires an explicit confirmation with cancellation; the focused synthetic test passes. Actual device and accessibility acceptance and the other M1 cards remain pending. Continue from [[Sessions/2026-12-15-mobile-priority]].

M003 source continuation: More groups management/setup, reports and session separately and labels the external browser destination. Its saved-data shortcut now enters Account's confirmation flow instead of deleting immediately. Native typecheck, lint and 481 tests pass; synthetic-device role, navigation and visual acceptance remain pending. [[Sessions/2026-12-15-mobile-priority]]

M002 source continuation: Today exposes up to three overdue follow-ups and direct native meeting/application actions when online. Stale snapshots do not enable record-opening actions. Existing suite passes; dedicated navigation/offline tests and synthetic device/accessibility acceptance remain pending. [[Sessions/2026-12-15-mobile-priority]]

M002 action rows now include the item subject in their accessibility labels and reject disabled activation; a focused component test passes alongside 482 native tests. Full Router/role/offline and device acceptance remains pending. [[Sessions/2026-12-15-mobile-priority]]

M001: an Android API 36 Expo Go baseline showed placeholder-only sign-in fields. Source now renders persistent labels; native typecheck, lint and 483 tests pass. The post-change emulator reload showed cached content or the launcher, so updated visual/keyboard acceptance remains pending. [[Sessions/2026-12-15-mobile-priority]]

M001 Android continuation: a fresh API 36 Expo Go bundle displayed persistent labels; the username label remained visible with synthetic text and the default keyboard open. Password field and sign-in control remained visible in that state. Other widths, password keyboard, screen reader and authenticated roles remain pending. [[Sessions/2026-12-15-mobile-priority]]

M002 offline source continuation: a stale Today meeting or deadline now opens its selected read-only saved snapshot with sync time, change warning and a route back to the full saved agenda. Focused component and 484 full native tests pass; Router, account-switch, expiry and device acceptance remain pending. [[Sessions/2026-12-15-mobile-priority]]

M002 offline follow-ups: Today now enters the existing prepared encrypted queue flow for eligible saved tasks and explicitly distinguishes queued work from server updates. Scope and expiry are rechecked at tap. Focused and full native checks pass; actual Router and device acceptance remain pending. [[Sessions/2026-12-15-mobile-priority]]

M002 Android continuation: an isolated Expo Go fixture with every fetch intercepted opened the corresponding synthetic overdue follow-up, application and appointment from Today; follow-up Back returned to Today. Offline flows, role scope, lifecycle and device accessibility remain pending. [[Sessions/2026-12-15-mobile-priority]]

M002 offline emulator: synthetic loss of connectivity opened a matching saved deadline and returned to saved agenda; a prepared follow-up opened its offline queue form without submission. Fixed the form's contextual Back label and wrapped overflowing saved deadline filters in source. Post-fix device, real sync, account-switch and accessibility acceptance remain pending. User prioritizes missing connected features before further polish. [[Sessions/2026-12-15-mobile-priority]]

Saved agenda source now supports local snapshot search, chronological ordering and explicit unavailable deadline dates while retaining partial-snapshot warnings. Focused tests and all 489 native tests pass; actual device keyboard and accessibility remain pending. [[Sessions/2026-12-15-mobile-priority]]

Saved-agenda lists now provide native entry to each selected read-only snapshot, including items outside Today. Search remains on return while the view stays mounted. Focused and 490 full native tests pass; Router, lifecycle and device acceptance remain pending. [[Sessions/2026-12-15-mobile-priority]]

Saved applications now support read-only snapshot detail and return to the retained search/filter, with session/snapshot binding. Typecheck, lint and 491 native tests pass; Router and device acceptance remain pending. [[Sessions/2026-12-15-mobile-priority]]

M002 timeline continuation: native `bc16498` combines loaded 24-hour follow-ups and meetings into chronological actionable rows. Overdue items, later meetings, deadlines, snapshot limitations and offline routing remain. Native typecheck, lint and 492 tests pass; actual Router, role, device and screen-reader acceptance remains pending. [[Sessions/2026-12-15-mobile-today-timeline]]

M004 account continuation: native `4895779` places app updates and saved workspace before pending device work and working preferences; it retains confirmation and restart guards and points to expense drafts in Finance. Native typecheck, lint and 493 tests pass; actual device, draft lifecycle and screen-reader acceptance remain pending. [[Sessions/2026-12-15-mobile-account]]

M001 shell continuation: native `8cf5760` adds selected tab treatment and a labelled restricted-team chooser, while falling back to calendar if current capability no longer permits the selected tool. Role filters, sign-out and navigation guards remain. Typecheck, lint and 495 tests pass; real Router, device, lifecycle and accessibility acceptance remain pending. [[Sessions/2026-12-15-mobile-shell]]

M1 synthetic Android review: counsellor Today → More → Account and a restricted team chooser → Team applications worked with all fetch intercepted. The default-size Today screenshot still shows an oversized introduction and overdue card; compact M002 while preserving scope and action labels. Capability revocation, accessibility and physical-device checks remain pending. [[Sessions/2026-12-15-mobile-shell]]

M002 visual follow-up: native `a943204` compacts the overdue summary and retains meetings beyond the six-item timeline preview. Synthetic API 36 preview shows overdue summary, task and meeting without scrolling and Review opens Tasks. Typecheck, lint and 497 tests pass; other sizes, roles, accessibility and physical device remain pending. [[Sessions/2026-12-15-mobile-today-compact]]

M005 source continuation: native `074246a` stages compact period selection, full-month spend and budget, filtered subtotal, dated expense rows and accessible action disclosures. Synthetic API 36 owner preview showed PKR totals and a first expense on the default screen; copy/receipt/void actions appeared after expansion. Typecheck, lint and 500 tests pass. 360×740, large text, full workflow, target and physical-device acceptance remain open. [[Sessions/2026-12-15-mobile-finance-ledger]]
