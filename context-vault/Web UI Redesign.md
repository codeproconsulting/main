# ProConsulting • Web interface specification

30 December · W010 [numbered responses](../docs/LEAD-WORKSPACE.md#numbered-espo-follow-ups) use count links in the current list. **No date first** moves eligible enquiries above the other results on this page and preserves selected identities. Restore order, search and focus on return. Keep all answer text in the detail view. See [[Sessions/2026-12-30-espo-catchup]].

30 December · [[Sessions/2026-12-30-studio-review]] covers W076–W080 in the staff CRM. Use Publishing desk for the editorial first view, library query return, field comparison before restore, and explicit media visibility review. The public website track and remaining target checks stay separate.

## W075 · Delivery review · 30 December

[[Sessions/2026-12-30-delivery-report]] separates the outbox and signed event views. Keep the filter and page in the URL. Status counts filter the full list and display six columns at wide desktop size, two on a phone. Keep long references readable. Expand an entry for the provider reference and ordered history. Show future suppression alongside any earlier delivery. Never infer delivery from queue acceptance. No retry or message content belongs in the report.

## Overview, Finance and settings · 30 December

W004 starts with [[Sessions/2026-12-30-ceo-dashboard|role-specific management summaries]]. Show total leads, new leads and unassigned counts. The period switch changes activity and intake only. Keep the owner cash calculation beside the lead totals, then show the counsellor table before routine tasks. At narrow widths stack measures with labels. Keep the team dashboard free of owner financial data. Retain the personal landing for counsellors.

W005–W007 include the dated register at `/admin/finance/funds` and the [monthly marketing report](../deploy/FINANCE-PKR.md) at `/admin/finance/marketing`. Review cash before recording it. Expense evidence is optional and the monthly spending target never determines cash. Preserve source expense totals when a charge is split. Keep the selected period and the route back to the ledger visible.

W072–W074 use [[Sessions/2026-12-29-settings-review|the settings review workflow]]. Show the directory first, protect unsaved input, review one change, and distinguish a confirmed save, a conflict and an uncertain reply.

29 December · W060–W062 in [[Sessions/2026-12-29-cohort-readiness]] share a UTC period comparison, complete-scan CSV checks and fixed readiness return routes. Review the current period and selected application at narrow widths.

29 December · W056–W059 in [[Sessions/2026-12-29-workload-return]] use owner pages, a separate unassigned queue, a stable edit cutoff and stage evidence. Keep the selected row reachable by keyboard, show an explicit moved result, and preserve Previous on empty pages. The scope and summary must remain visible before the drill-through.

29 December · [[Sessions/2026-12-29-operational-reports|W052 and W055]] compare connection, intake and loss figures across UTC creation months. Preserve independent period selections on return. Keep the inventory clearly separate from time-filtered aggregates. Exports compare the selected report after refreshing access.

29 December · W052–W054 in [[Sessions/2026-12-29-consultation-return]] use the scoped operational report, period comparison, dated sessions, selected enquiry and preserved return. Use resource routes for downloads. Preserve current access checks when a manager or counsellor follows an older link.

29 December · W047–W051 passed the local queue and detail rehearsal in [[Sessions/2026-12-28-application-deadlines]]. Preserve the role boundary, prior page, reviewer choice, multiline tracking content, template comparison, case reference and linked task return. Check the target separately before release.

28 December · W044–W046 are implemented locally in [[Sessions/2026-12-28-appointment-agenda]]. The rehearsal covers the weekly picker, keyboard return, isolated edits and scoped team calendar. Production checks are tracked in [[06 Deployment]].

## W043 · Personal overdue preview · 28 December

[[Sessions/2026-12-28-overdue-preview]] covers the page heading, local due dates, safe return paths, moved-item feedback, keyboard focus, read retry and independent settings. See [[Session Wall]] before starting another route. An email workflow stays outside this preview.

## W042 · 28 December

[[Sessions/2026-12-28-reminder-inbox]] covers page-local Unread, older search, visited scope and keyboard focus after a read. Keep one confirmation, a distinct list refresh error, read status separate from the task and a visible way out of an empty page. The [paired exercise](../docs/PAIRED-PREVIEW.md#rehearse-older-unread-reminders) uses sample records.

## W040 and W041 · Return to a follow-up · 28 December

Use [[Sessions/2026-12-28-follow-up-return|the source checkpoint]] and the [preview exercise](../docs/PAIRED-PREVIEW.md#check-follow-up-navigation-and-recovery). Keep the selected scope and control when inspecting a task or enquiry. If the row moved, focus the notice. Do not let a different form submit over an unsaved outcome. Test Escape, Keep editing and Discard and leave with the keyboard. Restrict task-only contact access. These changes do not constitute acceptance of all W4 screens.

**Jump to** · [[#Design reasoning to apply on every card|Design reasoning to apply on every card]] · [[#How to use each execution card|How to use each execution card]] · [[#W1 Shell and first screen|W1]] · [[#W2 Finance|W2]] · [[#W3 Enquiries and high-risk administration|W3]] · [[#W4 Scheduling, team work and cases|W4]] · [[#W5 Reporting, people and setup|W5]] · [[#W6 Publishing|W6]] · [[#W7 Public website • separate approval|W7]] · [[#W8 Acceptance and continuation|W8]]

15 December 2026 · UI-W · W0 and W1 approved and paused · [[Session Wall]]

**Design for a desk where several enquiries are open.** The operator should recognise the selected person, the next commitment, who owns it and what will change before committing. Make comparison easy without flattening the product into a long series of equal panels. Give finance the rhythm of a ledger, cases the structure of a file and editorial work a readable canvas.

## Read this first • decision and execution order

**Web is paused.** The user prioritised [[Design/Mobile Dashboard Execution]]. Resume the approved web scope only when requested. W0 and W1 already have local source and partial browser evidence. Additional web packages and public-site work require their own scope. See [[#W8 Acceptance and continuation]] and [[Sessions/2026-12-13-web-redesign]].

**The key design decision** is where a person's eye lands after each navigation. On a queue it should land on the first relevant entry. On a case it should land on identity and the next obligation. On an expense it should land on the amount and accounting period. On an editor it should land on the work in progress. Test hierarchy by showing an unlabeled screenshot for five seconds, hiding it, then asking “Whose record or which period was open?” and “What would you do next?” Record the answers verbatim on synthetic examples. A wrong answer calls for a hierarchy change before decoration.

| Package | Execution cards | Demonstration before moving on |
|---|---|---|
| W0 | Source map and baseline below | Identify each actual route, role and unresolved state. No visual patch yet. |
| W1 | W001–004 | Sign in, reach work, navigate with keyboard and return at phone width. |
| W2 | W005–009 | Reconcile a filtered ledger against the period, then inspect separate payment evidence. |
| W3 | W010–039 | Locate a person, distinguish similar records, inspect tasks and history, preserve the source list. |
| W4 | W040–051 | Handle a follow-up, booking and application without confusing their deadlines. |
| W5 | W052–075 | Explain a number, follow its scope, change one authorised setting on a fixture. |
| W6 | W076–080 | Recover a draft, edit, preview and review the proposed publication state. |
| W7 | W081–130 | Separately authorised visitor templates and aliases. Verify routing and conversion paths without submitting live leads. |
| W8 | All approved cards | Acceptance matrix and handoff. List blocked cards individually. |

### W0 • evidence before implementation

1. **Inventory.** Read the shell, the relevant route component and its visible child components. Make a list of entry links, query keys, form actions, hidden fields, role and feature gates, exit paths and dirty-state handling. Against each card mark present, unavailable or changed. Never introduce an action just because a drawing shows it. An alias uses one shared implementation with individual entry tests.
2. **Capture.** Use seeded synthetic data in an isolated preview. At 1440 × 900 and 390 × 844 record the initial view, activated control, error, and return after success for each distinct template. Record role, width, zoom, release, data shape and whether the header or keyboard covers content. Compare the same viewport, scroll position and fixture after implementation. No credentials, real documents or live screenshots in the vault.
3. **Trace.** Run a counsellor lookup, owner expense review, manager report and editor draft recovery. Note first visible record, actions to goal, backtracks, accidental submissions, lost context and any unexplained value. Where access is missing mark the case pending. Never estimate baseline timings from the source.
4. **Sketch on paper or in a design tool before coding.** Draw opaque rectangles at the widths below. Label the first three reading positions and tab order, write actual action text and fit one long word, one missing value, a late error and a permission-restricted variant. Compare two layouts on the hardest example. Reject any option that depends on hover, hides the scope or makes cancelling look destructive.
5. **Decide.** Choose the composition that gets the user to the correct action with the least searching. Wrong record, wrong amount, unexpected change of ownership or unintended publication are vetoes regardless of speed. If equally clear, prefer the option reusing the current component and preserving local state. Freeze the baseline before W1.

## Design reasoning to apply on every card

Each card names a layout and a governing principle. Read that principle, the layout recipe, the card and the common state rules together. These are design hypotheses and constraints, not a formula for user satisfaction.

| Key and evidence | What it means here | How to challenge the decision |
|---|---|---|
| Aim · [Fitts’s law](https://lawsofux.com/fittss-law/) | Distance and target size affect pointing. Keep a repeat action beside its subject. Make the visible target generous and separate it from a destructive neighbour. | Use a trackpad and coarse pointer. Try the last row near the viewport edge. Does the menu move away or cover its own trigger? |
| Choice · [Hick–Hyman law](https://lawsofux.com/hicks-law/) | Unfamiliar choices can slow decisions. Group by task and expose common actions. Familiar expert shortcuts and frequently compared alternatives stay visible. There is no universal ideal item count. | Ask where a rare but important command lives. If it requires opening unrelated menus, change the label or placement. |
| Group · [Gestalt proximity](https://lawsofux.com/law-of-proximity/) and similarity | Place label, value and exception closer together than the next group. Use the same visual grammar for the same operation. | Remove colour and squint. Can a reviewer still tell which amount, field or row a warning belongs to? |
| Recognise · [Nielsen’s usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) | Keep context, current choice, date basis and applied filters visible. People should be able to resume without remembering the previous screen. | Interrupt a task and resume from a deep link. Ask what is selected and what a change affects. |
| Feedback · same heuristics | Show progress at the control that started it. Separate queued, saved, confirmed and unknown outcomes. Use a persistent explanation for uncertainty. | Simulate a slow response followed by a timeout. Confirm that a second write does not become the obvious next action. |
| Prevent · same heuristics | When an error is costly, show object, consequence and existing confirmation before commitment. Make escape predictable. Avoid training users to ignore repeated low-risk prompts. | Try to void, reassign or publish with the wrong target. Can the user identify it and leave safely? |
| Compare · [Carbon data table](https://carbondesignsystem.com/components/data-table/usage/) | Put values of the same type on a shared axis. Repeat column meaning when the layout stacks. Keep units and denominator next to the number. | Swap order or labels on a synthetic row. A reviewer should catch it without opening a detail page. |
| Navigate · [WAI interaction patterns](https://www.w3.org/WAI/ARIA/apg/patterns/) | Use familiar link, button, disclosure, tab and dialog behaviour. Preserve browser Back, new-tab links and visible focus. | Finish without a mouse and then at phone width. Verify focus returns to a meaningful object. |

### Visual directions considered

| Direction | Where it helps | Decision for this application |
|---|---|---|
| Neumorphism or soft relief | A raised or inset surface can suggest a physical switch. | Reject as the control system. Same-colour surfaces can lose their edges without shadows. Test in forced colours. A selected switch must retain a label, position and state even when all shadows vanish. |
| Glassmorphism and translucent chrome | May distinguish floating navigation from underlying content. [Apple’s Liquid Glass guidance](https://developer.apple.com/documentation/TechnologyOverviews/adopting-liquid-glass) describes selective platform use. | Keep web bars, tables, dialogs and data opaque. A moving name or amount behind a control makes contrast variable and can expose details. No imitation of system glass with CSS blur. |
| Flat, typographic work surfaces | Aligns people, dates, stages and money for scanning. Flat text alone can hide interactivity. | Default staff direction. Use an explicit link affordance, visible field boundary, selected marker and consistent action placement. Keep a single elevated layer for an open menu or dialog. |
| Modular or bento dashboards | Distinct sizes can establish priority on a broad overview. Repeating tiles fragment comparison. | Use a wide work list and narrow reminder section on Overview only where data supports both. Finance uses a single aligned strip. No masonry or KPI tile per metric. |
| Split workspace and progressive disclosure | Allows secondary facts to remain available while the user works. Too many panes make small screens unusable. | Use a supporting column for one selected enquiry or a publishing inspector. Collapse to headings in reading order before the editor becomes cramped. Do not duplicate forms. |
| Editorial, image-led pages | Helps visitors identify a destination or understand an article. | Public and reader-preview scope only. Lead with actual destination, claim or question. Keep evidence and caveats close to the relevant claim. No new stock imagery to fill space. |
| Motion-led and spatial interfaces | A short transition can explain which layer just opened. | Keep the underlying row still. No parallax, expanding numbers or springy status changes in the CRM. Immediate reduced-motion equivalent. |

**Characteristic detail.** On a lead, the time, event and next commitment form a vertical reading line. On a schedule the same left column holds the start time. In Finance the matching right column holds the amount. This is the visual identity of the working screens alongside the logo and colour system. If a queue could be mistaken for a collection of promotional tiles, remove a surface before changing the colours.

### Which design references control which decisions

Use [Vercel’s Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines/blob/main/command.md) as a critique checklist for focus, labels, long content, URL state and interaction. Use [Anthropic’s frontend-design guidance](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) to articulate the specific visual idea and critique the first composition, particularly on public pages. Use the existing Unslop skill to identify repetitive decoration. Apply W3C semantics and repository safety rules before stylistic advice. Never add a new dependency, session workflow, native package, theme or permission to satisfy a skill. This is reference selection, not a claim that a third-party audit has certified the product.

## Scope and confidence

Baseline `main` checkout on `crm-workspace` at `c686fbeb`. Read the declarations in `app/routes.ts`, `app/education/routes.ts` and `app/immigration/routes.ts`. The tables cover 130 TSX registrations including layouts, aliases, shared files, a redirect and an action boundary. These are route patterns, not 130 distinct live pages. Dynamic records share a template. Non-rendering downloads, server endpoints and feeds stay intact. The public site has a separate approval step. CRM and public site share a project, not necessarily a running release. This is a source and design review, **no authenticated production walkthrough**. Treat layout problems inferred from CSS as hypotheses until measured on fixtures.

### Evidence behind the priorities

| Source | Observable structure | Design risk and priority |
|---|---|---|
| app/admin/admin.css and layout.tsx | 258px fixed sidebar, 74px top bar, 38px top content padding, 32px heading, 9px eyebrow. At 700px the sidebar enters normal flow and links scroll horizontally. | Staff with many links spend height before reaching work. Mobile users can miss off-screen sections. Replace this frame first. |
| admin.css, ui.tsx | 75 of 87 admin TSX files contain crm-panel. The shared style uses a border, 12px radius, 24px bottom margin and hidden overflow. Panel descriptions and links can be 10px. | Dense pages risk small text, clipped focus/menu content and equal visual weight. Migrate by family under one scope, never remove every panel globally. |
| overview.tsx, leads.tsx, lead.tsx | Greeting, reminders, saved views, management, filters, related contacts, activity and follow-up controls vary by permission. | Provide one work area plus secondary context. Separate updating one record from bulk work. |
| pipeline.tsx and work.tsx | Horizontal 280px stage columns with independent page parameters. Applications and appointments reuse a conditional route component. | Preserve each stage cursor. Audit all four work modes before changing common markup. |
| finance.tsx and finance-year.tsx | Expense entry, monthly totals, budget, filtering and breakdowns share a page. | A month total can be confused with the visible subset. Keep amounts aligned and scope adjacent. |
| blog-edit.tsx, rich-editor.tsx | Editing, recovery, publication, image and search/social settings coexist. | Writing should get the most space. A save, a recovery and a publish must never look interchangeable. |
| app/routes/home.tsx and education routes | Large viewport hero with ornamental shapes. Country variations, budget tools and specialised long-form service templates diverge. | Preserve domain-specific content. Share navigation, spacing and form contracts before normalising individual templates. |

## Comparative research

These official product and design-system references were examined for specific work patterns. They do not establish that any particular visual style increases sales. Do not copy assets or import a component framework.

| Reference | Observed interaction | ProConsulting decision and rejected shortcut |
|---|---|---|
| [Linear display options](https://linear.app/docs/display-options) | Layout, grouping, ordering and visible properties are distinct controls. | Keep pipeline and list recognisably related, with scope above records. Expose only existing sort and filter capabilities. No cosmetic sort arrows. |
| [Notion database views](https://www.notion.com/help/views-filters-and-sorts) | Side peek leaves the source list available alongside a selected page. | Retain source context through filters and return position. For complex edits use a full route with a side summary, avoiding an editor trapped inside a narrow drawer. |
| [IBM Carbon tables](https://carbondesignsystem.com/components/data-table/usage/) | Table-wide controls occupy the toolbar. Batch actions appear on selection. | Change toolbar mode when rows are selected. Keep per-row actions beside their target. Never imply that a page selection covers all search results. |
| [Stripe web Dashboard](https://docs.stripe.com/dashboard/basics) | Transactions have explicit status, filters and export options. | Separate ledger, subset and export scope. Preserve audit state. No simulated financial charts or inferred cash balances. |
| [GOV.UK check answers](https://design-system.service.gov.uk/patterns/check-answers/) | Review rows pair values with contextual change links. | Show source versus survivor, current versus proposed assignment and publish intent. Give repeated actions accessible names. No extra confirmation step on routine reads. |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Focus visibility, reflow, alternatives to dragging, input errors and target sizes can be verified. | Design to AA and test real interaction. A static screenshot is insufficient evidence. |

## System to build once

Keep `public/Logo_main.png` via WorkspaceBrand. Use Inter with system fallback from app/app.css, navy #0B1B3A from app/lib/constants.ts, primary blue #2B4EAE as action, pink #E91E8C as narrow active marker or logo detail. White content, #F7F8FC peripheral canvas, #EEF3FB selected, #FDF0F7 subtle emphasis, #374151 body, #0F172A strong text, #E5E7EB decorative rule. Avoid generic --primary and --ring where they resolve to a different brand value. Prefer navy text on soft fills. No white normal text on pink. Use existing semantic warning tones only where contrast passes. Pair state with a word and icon.

**Proposed measurements in CSS pixels.** Size type in rem, permit user scaling. Page heading 26/34 semibold, section 18/26 semibold, body and table 14/22, labels 13/20 medium, metadata 12/18 minimum, key amount 32/40 semibold. Use tabular numbers, no letter-spaced all caps. Spacing steps 4, 8, 12, 16, 24, 32, 48. Controls 40 minimum, touch 48, compact icon controls 36 with 18 Lucide outline. Radius 8 on controls, 12 on bounded surfaces. Divider instead of nested card. One 2px blue focus outline with 2px offset and white separator where needed. No hover-only command. Limit motion to 120ms colour and 180ms overlay feedback, zero under reduced motion.

| Viewport | Frame | Content |
|---|---|---|
| ≥1440 | 232 sidebar, 56 context bar, 32 gutters. Cap content at 1600. | 12 columns with 24 gaps. At 1440 inner width 1144. Use 800 main, 24 gap, 320 context. Large tables use full width. |
| 1200–1439 | 216 sidebar, 56 bar, 24 gutters. | 8/4 split where main stays at least 640, otherwise stack. No fixed rail covering cells. |
| 900–1199 | Labelled menu button reveals complete navigation. 24 gutters. | Prioritise full list. Context below identity before editable form. Two-column only for short related fields. |
| 600–899 | 56 compact header, 20 gutters. | One content column. Filters in accessible disclosure. Collapse secondary data into labelled row detail. |
| 320–599 | 48 menu target, flexible title, one action, 16 gutters. | 16px inputs. Single column, no squeezed action groups. Let long names wrap. A genuine matrix may have its own labelled keyboard-scroll region. No whole-page horizontal overflow. |

### Component contracts for app/admin/ui.tsx and admin.css

1. **Shell and heading.** Group permitted links under Work, Operations, Content and Administration. Keep existing URLs, active descendant and restricted landing. Footer account access remains reachable in a short viewport. Put breadcrumb and current scope in bar. PageHeading gets title, optional one-line scope, primary action and secondary menu. Remove repetitive slogan and trust decoration. Keep actual access notices.
2. **List.** First row holds view name and supported actions. Second row holds search, common scope, Filters with applied count, reset. Search submits with Enter. Show applied values outside disclosure, distinct from unsubmitted edits. Preserve query keys and page cursors. Selection replaces actions with explicit selected count, scope and exit. Use table caption, column headers, row links and labelled checkboxes. No whole clickable row containing another control. 44 header, 52 single-line or 68 two-line row, 12 cell inset. Text left, amounts right, dates consistent, action edge fixed only if it never covers data. Keep pagination visible when an empty page has a previous page.
3. **Detail.** Identity then high-priority alert then local section links, then main work and context. A side region can stick below the bar only if it fits. Preserve heading sequence and reading order. Return with original filter, page, scroll and focus where available. Keep deep links and browser history. No new server state for layout.
4. **Form.** Maximum 680 width. Labels above, 8 to control, 4 to hint, 16 between fields, 32 between groups. Keep server-side errors, focus summary and link to invalid field. Keep submitted values and existing hidden fields, intent, version, nonce and validation. Footer shows one primary verb, Cancel link, separated destructive action. Include scroll padding for sticky areas. Do not nest forms. Keep required time zone or unit next to label.
5. **Transient layers.** Repeatable short choice uses labelled popover. Filter panel up to 400 wide, full viewport below 600. Trap focus only in modal layers. Escape respects pending changes, close returns focus. No stacked dialogs. Long or destructive work stays in page context. Existing confirmation text names the consequence and affected object.
6. **Feedback.** Initial loading reserves heading and rows. Refresh retains permitted data with busy status. Empty dataset offers permitted next action. No match offers clear filters. Access denial removes sensitive previous content. Validation is inline. Uncertain write keeps the original recovery path, never a generic retry. Partial batch shows successes and failures separately. Use polite status for results and alert for blocking errors. No toast as sole evidence.
7. **Scope.** Introduce changes under a scoped shell modifier and login root. Check common selectors against untouched pages after each family. Keep React Router loaders/actions, permission gates, download links, editor lifecycle and server HTML intact. Do not import dashboard CSS globally.

## How to use each execution card

**Order of work.** Read the exact source and brief in the phase table. Locate the corresponding numbered card by path. Draw its sequence using the recipe below. The first element after the heading is the first decision, the last is the outcome or return. Apply the shared states below, then the card-specific exception. The slash after /admin distinguishes its index component in this document. It does not create a second landing URL.

### Layout recipes

These are reusable instructions, not new routes or required component names. Widths apply within the content area. Stack earlier if translation, zoom or real text no longer fits.

| Recipe | Desktop construction | Narrow construction and exit |
|---|---|---|
| Frame | Place skip link before navigation. Account at foot of scrollable sidebar. One heading inside main. Utility actions follow reading order. Sign-in uses the narrower width specified below. | Header, current location, main. Opening navigation moves focus to current link or close button. Close restores menu focus. On actual route change focus the new heading. |
| Queue | Toolbar then count or scope then semantic table then paging. Reserve 36 for selection, flexible subject at least 200, 120–160 for dates and 48 for row menu. Keep one link to the entity. | Reflow to labelled rows with subject and time first, context second, actions third. Keep selection reachable. Return to original item or nearest remaining neighbour after removal. |
| File | Identity and exception full width. Main history or form at left, short supporting facts at right. Local links navigate to real sections. | Identity, exception, key facts, work, then secondary history. Preserve one instance of the editor and its dirty state through resize. |
| Form | Put the affected record above a 680 maximum column. Pair short values only when each has at least 240. Use fieldset and legend for decisions. Save belongs to its own form. | One field per row. Keep the consequence directly above submit. Cancel restores the origin or runs the existing dirty guard. On invalid submit focus summary, or first invalid control when there is only one issue. |
| Review | Show identity, then aligned before and after, then reason, then consequence and existing commit control. Evidence-only view omits editable controls entirely. | Repeat object and before/after labels inside each pair. Keep irreversible command below evidence. Focus least destructive option in a confirmation. |
| Ledger | Keep currency, period and included set beside the total. Use tabular figures and common decimal precision. Secondary groupings below rows. | Date and purpose at left, amount at right or next line without abbreviation. Preserve void state, full amount and scope outside overflow. |
| Schedule | Date and zone line above scope selector. Align 88 time gutter to event titles. Put conflicts and exceptions against the affected interval. | Stack by day with explicit date headings. Keep date navigation reachable at the first event. Restore day and page on return. |
| Report | Definition, period or cohort, data limitations, value with base, breakdown, source links and allowed export. Give numeric columns at least their longest value. | Replace wide comparisons with labelled vertical groups. Keep the source list reachable. Pin no element that can cover a whole row at zoom. |
| Studio | Writing and preview share the large area. Related controls live in the inspector. Keep save state and publication impact near their respective verbs. | Use section links and a single form. Close transient pickers into the former caret or field. Never duplicate an editor for responsive layout. |
| Directory | Group related destinations under descriptive headings. Use up to three columns with at least 280 per item and 24 gaps. Make the title a link. | One destination per row with context before secondary action. Collapse to two then one by available width. Preserve visible search and result count if present. |
| Reading | One h1, short lead, section index for long content, body at 68ch, supporting media and source, then contextual next link. | Keep in-flow links, persistent headings and text alternatives. Permit local scrolling for a true wide table. Restore anchor and focus when returning. |

### Measurements and states shared by every recipe

Computed from opaque sRGB pairs using [WCAG relative luminance and contrast](https://www.w3.org/TR/WCAG22/#contrast-minimum), rounded to two decimals for display. Recheck the actual rendered pair, including opacity and overlays. Use unrounded values for decisions.

| Foreground | White | #F7F8FC | Use |
|---|---|---|---|
| Navy #0B1B3A | 17.04 | 16.06 | Headings and key totals |
| Blue #2B4EAE | 7.49 | 7.06 | Links, primary fill with white label, focus |
| Pink #E91E8C | 4.18 | 3.93 | Marker with text or brand. Avoid normal text and white small labels on pink |
| Body #374151 | 10.31 | 9.71 | Reading and form values |
| Secondary #40516E | 8.01 | 7.55 | Context on white or tinted canvas |
| Existing #64748B | 4.76 | 4.48 | Avoid for normal text on the tinted canvas |
| Rule #E5E7EB | 1.24 | 1.17 | Decorative separator only. A required boundary needs a stronger edge |

- **Focus and contrast.** Use 4.5:1 minimum for normal text, 3:1 for large text and essential UI boundaries against adjacent colours. Retain native forced-colour outlines. Aim for 48 touch targets. This project target exceeds the [WCAG 2.2 AA minimum rule and exceptions](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html). Verify at 200% text and 320 CSS pixel equivalent. Do not hide overflow to make a screenshot fit.
- **Default → hover → press → focus.** A link is blue with an underline in prose. Hover strengthens underline or background, pressed uses navy, focus always has the separate ring. Primary button blue → navy → navy with an inset edge. Secondary button white with visible edge → pale blue → stronger border. Selected navigation has current semantics and a shape change. Disabled controls explain the missing requirement in nearby readable text. Never put the reason solely in a tooltip.
- **Keyboard.** Follow the [WAI table](https://www.w3.org/WAI/ARIA/apg/patterns/table/), [tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) and [modal dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) patterns. Use normal Tab order through links and controls in tables, no extra focus on static cells. Use arrows within actual tabs, Enter or Space for manual activation if content is slow. Page links remain links. Modal Tab and Shift+Tab stay inside, Escape follows cancellation and never discards protected work silently. Nonmodal disclosures keep normal document order.
- **Reading precision.** “No matches on this page” differs from “No records yet”. Preserve unknown, withheld, empty and numeric zero as distinct values. Show all significant digits. Locally displayed time needs a labelled zone and an absolute date where a day boundary matters. Do not convert a date-only expense into a timestamp. Preserve server date interpretation for filters.
- **Patient feedback.** Do not blank results on a slow permitted refresh. Indicate which control is busy, prevent double activation and announce the outcome once. For uncertain writes use “We couldn’t confirm this change. Check the current record before trying again.” Only display a supported recovery path. If authorisation changes, clear previous sensitive content. For partial outcomes identify the affected subset. Server validation wins over local hints.
- **Destructive work.** Put destructive actions beyond ordinary navigation with explicit verbs. Never infer that a soft-looking button is harmless. A confirmation states the target and consequence, supports safe cancellation, and must not rely on red alone. Maintain existing guards, retry identifiers, audit and authorisation. If the design requires a missing safety capability, record that dependency before implementing the risky change.
- **Performance.** Retain pagination and bounded data. No extra data request per row or hidden page of privileged data to support a mock-up. Reserve image dimensions. Compare layout shift and key interactions on matching fixtures. Record the measurement method and actual regression, never claim a performance improvement from visual inspection alone.

### Three reference compositions for the first design review

Use these redlines as a starting point on synthetic data. They are measurements to try at default font size, not fixed heights that crop text. The numbers must yield to accessible text, server warnings and permission controls.

**W004 · a counsellor beginning the day, 1440 × 900.** Reserve x0–232 for navigation, y0–56 for the context bar. The work area runs from x264 to x1408. Put the page title at y80. Use roughly y132–228 for a single divided metrics strip if this role has metrics. Start the next-work list at x264, width 800, and unread reminders at x1088, width 320, aligned to the same baseline. A row reads time → subject → current status → existing link. Keep the first actual obligation above y400 with normal data. Without metrics move the list up. Without reminders reclaim the column. At 390 use x16–374 and order due work, unread context, then secondary summaries. Do not render two copies that diverge when reminders change.

**W010 → W017 · finding a lead and continuing the conversation.** At 1280 the content width is 1016 after sidebar and gutters. A candidate table budget in pixels is selection 40, contact 212, service 160, stage 144, priority 100, assignee 164 and next follow-up 196, inclusive of padding. Omit selection when unavailable. Use two-line contact and service fields. If a long imported status overflows, grow the row. At 1024, retain contact, stage and next action first, then combine service with contact and priority with stage. At phone width give the name and stage separate lines. Keep next follow-up visible without expanding. Enter the lead via its real link. Bring archived warnings above the editor. Return via browser Back to the same filtered results without reconstructing private state in new query parameters.

**W078 · author checking a post before publication.** At 1440, use the same 800/320 split as Overview. Centre a reading measure within the 800 lane. Above the text place title, last confirmed state and one save control. Keep the formatting tools with the text and the publication decision in the inspector. On phones use one document in this order — status, title, body, preview, placement, visibility, review. If preview is unavailable, preserve the draft and expose the reason. Test keyboard navigation from the body to the toolbar and back without losing the selection. Final review must answer “Which site section?”, “What goes live?” and “When?” before the permitted action.

### Method for evaluating a design alternative

For each first template compare the current layout and one proposed sketch with identical data. If a second sketch is needed, change only the disputed variable, such as inline filters versus a disclosure. Capture correct first action, time to locate the requested record, incorrect actions, backtracks and whether the participant can state scope and outcome unaided. Use a participant from the relevant role where available. Separate expert review from user feedback. A small sample is qualitative. Never report a conversion uplift or percentage without an appropriate study.

| Decision | Keep the proposal when | Revise when |
|---|---|---|
| Exposed controls vs disclosure | Frequent actions are apparent and less common options stay discoverable. | An applied condition is invisible, or the user cannot identify why a result is missing. |
| Split vs single column | People can compare facts while working and keyboard order remains coherent. | Fields wrap into unusable widths, secondary panels obscure errors or edits reset on resize. |
| Dense vs spacious rows | A user can distinguish two similar contacts and reach the correct action first time. | More rows fit only because identifying context disappeared or targets overlap. |
| Visual emphasis | The most conspicuous element answers the screen’s main question. | A decorative element, generic status or destructive control wins first attention. |

### Reusable handoff for a smaller model

> Work only on the approved web package and card range. Read the source row, its card, matching recipe, shared states and any Finance gate. State what the current screen actually does. Draw the wide and compact reading order before implementation. Preserve actions, scope, safety, route identity, history and draft state. Build the connected workflow and run the specific exception cases. Record confirmed results separately from remaining work. If blocked, identify the next safe approved card. Never edit production data to demonstrate a screen.

Use one line per card or contiguous group with identical evidence. This row is the paused web checkpoint.

| Approval | Package and cards | Evidence | Unresolved | First next action |
|---|---|---|---|---|
| W0/W1 approved, paused | W001–W004 | Source, matched synthetic baselines, local login and role checks | Remaining return, error, zoom, assistive technology and target checks | On explicit web resumption compare [[Sessions/2026-12-13-web-redesign]] with current files |

Statuses are planned, baseline captured, implemented, visually checked, interaction verified, blocked or accepted. Never silently promote a whole phase from one successful route. Record date, revision, role, viewport, check result and next exact action when updating this row. Separate deployment status from all of these. When budget is limited, read only this handoff, the relevant linked section, its source and the exception evidence.

## W1 Shell and first screen

| Path | Source | Change and acceptance |
|---|---|---|
| `/admin/login` | `app/admin/login.tsx` | Simplify the marketing split to a branded 400-wide sign-in form with one logo, persistent labels, visible error and one submit. Keep password manager, paste and keyboard submit. At 320 fit without horizontal scroll. |
| `/admin/logout` | `app/admin/logout.tsx` | Action only. Sign out remains a POST in account controls, separate from navigation. No new GET screen. Check focus and failure state. |
| `/admin` | `app/admin/layout.tsx` | Shared shell. Replace off-screen phone link strip with full vertical menu. Verify restricted managers land on their allowed path, editorial users do not see CRM-only links, and owner can reach last item at 768 height. |
| `/admin/` | `app/admin/overview.tsx` | Replace greeting-led hierarchy with Overview, current work and unread reminders. Render existing metrics as one divided strip with labels. Give next items a due column and record link. Empty work must not hide reminders. |

### Execution cards W001–W004

| ID and destination | Layout and principle | Reading and action order | Exception to demonstrate |
|---|---|---|---|
| **W001** · `/admin/login` | Frame · Recognise | Logo → username or email → password → sign in → recovery guidance | When setup is unavailable replace submit with the existing explanation. Check pasted credentials, invalid response and return to the correct field. |
| **W002** · `/admin/logout` | Frame · Prevent | Account identity → sign out → signed-out destination | POST only. Trigger by keyboard. Do not let a prefetched link end a session or let stale content remain on screen. |
| **W003** · `/admin` | Frame · Navigate | Brand → permitted groups → current location → account | At short height scroll to the final item. Close collapsed menu with Escape. Verify a restricted account has no privileged destination flash. |
| **W004** · `/admin/` | Queue · Choice | Owner or admin summary where allowed → work due → scheduled items → reminders | Make overdue text visible before the first row action. Hide no unread reminder when the schedule is empty. Test a long staff name. |

Root error boundary in app/root.tsx needs a short heading, safe explanation and permitted return path. Preserve status codes. Do not expose stack traces or record data. Check anonymous and expired staff routes separately.

## W2 Finance

### Finance currency requirement • PKR

**Owner decision, 13 December 2026.** Office Finance reports must use Pakistani rupees (PKR). The following is a proposed implementation contract, not a live change. It does not apply to education worksheets, public tuition or payment-reference statuses. Propose PKR for new office expense entry and budgets to keep reports consistent. No historical conversion, exchange-rate source or data correction has been authorised by this report.

**Current mismatch.** In app/admin/finance.server.ts, amountInPence accepts positive amounts with up to two decimals, expenses are written as GBP, expenseMonth rejects another currency, and expenseYear labels results GBP. The month budget has no currency in scripts/appwrite-schema.mjs. Web Finance and the native formatter also hardcode GBP. A visual relabel would misrepresent amounts. No inference about the actual contents of the production database has been made.

1. **Before enabling the new unit**, classify existing data by currency, period and missing budget units using authorised aggregate checks only. Preserve original values, identifiers, audit, voids and links. For a historical GBP record verify whether it represents real pounds or an incorrectly labelled rupee entry. Never guess. Pending owner decision, isolate historical values by original unit, with clear incomplete coverage on affected PKR reports. If the existing service cannot safely separate amounts, show “PKR report unavailable for this period” instead of a misleading total. Do not silently drop records, rewrite them or apply a rate.
2. **Define amounts once.** Use integer paisa, 100 per rupee, for new PKR records. Label inputs “Amount (PKR)” and “Monthly budget (PKR)”. Show a visible example 12500.50, allow the existing two-decimal precision, and preserve validation limits unless separately approved. Current positive-only validation means zero is a rejected entry, not a valid saved budget. A zero spend or zero remaining balance is valid. Use “No budget set” only when absence is known. Keep cash values distinct from displayed text.
3. **Read consistently.** Format amounts as PKR 12,500.50 with two decimals and grouped digits. In tight tables put PKR in the visible column header and announce it with each value. Never squeeze a rupee code into a clipped column. Use the same currency and basis for month, year, category, method, receipt context, remaining budget, copy, draft, print/share and CSV. Missing unit is not PKR. Report scope must survive refresh, filtering and page changes.
4. **Coordinate clients.** Review app/admin/mobile-api.ts and both clients before changing any live response. Use an explicit currency capability or version contract on reads and writes so older clients cannot display PKR as pounds or submit an ambiguous amount. Keep submission inspection and idempotency bound to the original unit. Pending drafts or unknown writes must retain their original interpretation. Version cached totals by currency. No generic retry, lossy deletion or automatic conversion.
5. **Acceptance data.** Use two active entries PKR 12,500.50 and PKR 499.50, one void PKR 900.00 and a PKR 15,000.00 budget. Expect PKR 13,000.00 spent, PKR 2,000.00 remaining, and PKR 0.00 active when filtered to the void. Month CSV retains full month scope and the currency column. Year totals should agree with the same months. Export decimal fields as 13000.00 with currency PKR, without display grouping. Test one paisa, a rejected zero input, missing budget, an overrun, a mixed legacy month and an older client. Never mix unrelated currencies in a sum.

**Release gate.** Layout prototypes may use synthetic PKR. Finance cannot pass real-data acceptance until the backend, budget attribution, export, stale-client behaviour and existing-record policy are verified. Preserve compatibility with previous mobile installs.

    Office expenses              [Period]   Yearly overview   Record expense
    December spend          Monthly budget          Remaining or over
    PKR 13,000.00           PKR 15,000.00           PKR 2,000.00 remaining
    Expenses       [Search] [Category] [Method] [Status] [Apply]    Export
    1 matching record · PKR 499.50 active spend in this view
    Date     Description / payee     Category     Method    Status      Amount   …
    08 Dec   Office supplies         Supplies     Cash      Active      PKR 499.50
    By category                                     By payment method

Synthetic geometry only. Actual controls follow current capabilities. Give ledger date 104, amount 128, status 104, action 48 and description the flexible space. When room runs out move method and category under description, then use labelled rows. Align amount with title. Never abbreviate money. Do not add month comparisons to payloads lacking them.

| Path | Source | Change and acceptance |
|---|---|---|
| `/admin/finance` | `app/admin/finance.tsx` | Separate entry from review using existing expense-entry anchor and clearly headed form. Preserve direct links and validation-open state. Keep total above filters and subset next to results. Test voided items, filtered zero, previous month and unconfirmed submission. |
| `/admin/finance-year` | `app/admin/finance-year.tsx` | Align month, spend, supplied budget and variance in a table. Optional thin bars share a zero baseline and have text equivalents. Mark missing months distinctly. Keep year and CSV scope together. Check year boundary and large values. |
| `/admin/finance/:id/receipt` | `app/admin/expense-receipt.tsx` | Show expense context before attachment state. Selected local file and stored private receipt need distinct labels. Separate attachment from download. Test denied download and cancelled file selection without leaking a preview. |
| `/admin/leads/:id/payments` | `app/admin/payment-references.tsx` | Customer reference history belongs to the enquiry. Show state and version before change form, evidence below. Unconfirmed inspection stays persistent. Never represent a status as money collected. |
| `/admin/payment-recovery` | `app/admin/payment-recovery.tsx` | Inspection queue needs age, event state and permitted record link together. Separate verified and pending evidence with text. No new repair or unlock action. Verify owner-only and feature-off cases. |

### Execution cards W005–W009

| ID and destination | Layout and principle | Reading and action order | Exception to demonstrate |
|---|---|---|---|
| **W005** · `/admin/finance` | Ledger · Compare | Month and full spend → CEO funds and marketing when active → optional target → filtered entries → breakdown | Open #expense-entry directly. Pair spentOn with amount, description with category, payee with method, then reference. Preserve inspection after uncertain save. Never offer edit as a replacement for void. |
| **W006** · `/admin/finance-year` | Ledger · Compare | Year → active spend → month, spend, optional target, marketing and entries → export | Read across a month at 200% zoom. Check missing budget, zero balance, overrun and December crossing. Match yearly CSV to selected year. |
| **W007** · `/admin/finance/:id/receipt` | File · Prevent | Expense identity → existing private attachment or file chooser → download or attach | Do not add remove or replace. Cancel local selection and verify the stored file remains distinct. Access denial hides the download. |
| **W008** · `/admin/leads/:id/payments` | Review · Feedback | Lead → reference and status → status history → proposed status and reason → evidence | Show the affected reference above its own submit. Paginate history independently. Test attempts with missing confirmation and read-only evidence. |
| **W009** · `/admin/payment-recovery` | Queue · Recognise | Pending evidence scope → entries → open enquiry payments → queue page | Preserve separate empty-page state. Follow a row into payments and back. Never add release, approval or reconciliation buttons. |

**Entry and budget detail.** Group amount in PKR with expense date, then purpose and beneficiary, category and method, reference and optional detail as available. Keep precision, duplicate prevention and existing dirty guards. When copying an expense explicitly label it new. Place void reason away from normal save. For budget show selected month, current and proposed values before commit. Preserve missing versus zero budget. A negative remainder reads as over budget with absolute value and text. Use “Export full month CSV” for the monthly export. The current server export covers the whole month even with filters active. Compare web and phone with identical synthetic totals.

## W3 Enquiries and high-risk administration

    Leads & enquiries                                    Add enquiry
    Saved view ▾     Search …       Stage ▾     Owner ▾     Filters (2)
    Applied criteria …                                   Clear filters
    □  Enquiry              Service / destination    Stage    Owner    …
    □  Name                 Education / Italy        …        …        …
    Previous                 Current page                        Next

Provide an actual link in the first data column. At narrow sizes keep subject, destination, stage and next action if supplied. Never assume all leads are loaded. Maintain an explicit label for client-side page scope versus server-wide counts.

| Path | Source | Change and acceptance |
|---|---|---|
| `/admin/leads` | `app/admin/leads.tsx` | Move saved views and routing specialties out of the active grid into labelled disclosures. Keep ?new=1 as a focused form. Show selection scope and results in place. Check view exclusions, long imported statuses, page two and restricted team view. |
| `/admin/pipeline` | `app/admin/pipeline.tsx` | Keep independent per-stage paging. Use 288-wide lanes with stage and count pinned within bounded board, record name then destination and priority. Narrow view uses stage links to the matching lane. No drag-to-change. Check each page cursor survives adjacent navigation. |
| `/admin/claim-queue` | `app/admin/claim-queue.tsx` | Distinguish claimable from assigned records. Put one claim action by the matching identity. Show stale or already claimed result in place. Do not silently move ownership. |
| `/admin/csv-review` | `app/admin/csv-review.tsx` | File selection, local validation, job discovery and results require distinct headings where supported. Separate a job reference from file name and hide sensitive values. Distinguish preview from write. No real import during review. |
| `/admin/lead-bulk-followups` | `app/admin/lead-bulk-followups.tsx` | Selection count above owner, due time and reminder. Keep result rows aligned with affected entries. Test partial failure and return page. |
| `/admin/lead-bulk-tags` | `app/admin/lead-bulk-tags.tsx` | One visible add or remove intent, exact tag, selection count, reason and result. Show skipped rows independently. Verify removing one tag leaves other tags visible. |
| `/admin/lead-tag-backfill` | `app/admin/lead-tag-backfill.tsx` | Put verification and discrepancies first visually, mutations separately labelled with scope. Keep existing operator sequence. Exercise on isolated fixtures only. |
| `/admin/leads/:id` | `app/admin/lead.tsx` | Anchor identity, status, owner and next obligation. Put conversation and follow-up composition in main column, contact and management in context. Archived duplicate warning precedes everything editable. Matching contacts and confirmed links use distinct headings. |
| `/admin/leads/:id/activity` | `app/admin/activity-history.tsx` | Time and actor gutter beside event description. Keep records chronological in existing order. Preserve older-page position. Wrap long notes. |
| `/admin/leads/:id/notes/:noteId` | `app/admin/note-history.tsx` | Current version first, earlier versions with editor, time and reason. Distinguish correction from new note. Stale save retains typed text. |
| `/admin/leads/:id/contact` | `app/admin/contact-profile.tsx` | Label enquiry-specific data and shared contact separately. Place correction impact before submit. Verify linked record navigation retains original enquiry context. |
| `/admin/leads/:id/duplicate-review` | `app/admin/duplicate-review.tsx` | Two aligned columns for kept and archived record, then linked work and unresolved items. Stack with repeated labels on phones. Never select survivor by colour alone. |
| `/admin/leads/:id/qualification` | `app/admin/lead-qualification-page.tsx` | Pair qualification state and lost reason with contextual notes. Conditional required fields stay adjacent. Check imported status without forced conversion. |
| `/admin/leads/:id/handoff` | `app/admin/lead-handoff.tsx` | Show selected recipients above an internal note. Preserve team scope. This creates notices and does not change assignment. Test stale staff selection. |
| `/admin/leads/:id/handoff-inspection` | `app/admin/handoff-inspection.tsx` | Present pending assignment audit as ordered evidence. Do not style inspection as an execution button. Unresolved stays visible. |
| `/admin/leads/:id/tags` | `app/admin/lead-tags.tsx` | Render current removable tags separately from add input and change reason. Long tag names wrap. Removal has a unique accessible label. |
| `/admin/leads/:id/education-profile` | `app/admin/lead-education-profile.tsx` | Group study goal, intake and academic fields as supplied. Keep empty optional information quiet in read mode. Check long institution names. |
| `/admin/leads/:id/immigration-profile` | `app/admin/lead-immigration-profile.tsx` | Lead with relevant destination and case-specific fields. Keep service-specific warnings near edits. No education assumptions. |
| `/admin/leads/:id/custom-fields` | `app/admin/lead-custom-fields.tsx` | Render type-specific labels and choices in definition order. Show missing values distinctly. Verify required and inactive choices. |
| `/admin/leads/:id/message-templates` | `app/admin/lead-message-templates.tsx` | Channel and selected template above message preview. Distinguish preparation from opening the external channel. Never report delivery on launch. |
| `/admin/leads/:id/communication` | `app/admin/lead-communication.tsx` | Group each channel with state, scope and reason. Unknown permission is explicit. No marketing-consent inference. |
| `/admin/communication-review` | `app/admin/communication-review.tsx` | Put flagged permission and reason beside enquiry, filter context above queue. Return to same page after inspection. |
| `/admin/leads/:id/next-action` | `app/admin/lead-next-action.tsx` | Current obligation and due date above any exception. Show expiry and reason in separate manager area. Verify expired exception. |
| `/admin/next-action-review` | `app/admin/next-action-review.tsx` | Group evidence of missing or overdue next actions, retain current ordering and explicit page scope. Verify empty intermediate page. |
| `/admin/leads/:id/appointments` | `app/admin/lead-appointments.tsx` | Show status and office time before details. Keep assignment review warning with affected appointment. Return to same enquiry. |
| `/admin/leads/:id/team-follow-ups` | `app/admin/team-lead-followups.tsx` | Put owner and due time on the same row. Mark restricted review as read-only where required. Verify no unauthorised edit controls. |
| `/admin/leads/:id/consultations` | `app/admin/consultations.tsx` | Separate completed consultation logging from history. Show destination, recorded counsellor and completion date together. Verify attribution after reassignment. |
| `/admin/leads/:id/documents` | `app/admin/documents.tsx` | Group requirement, status, expiry and current version, then history and replacement. Keep private download and review separate. Test denied access and missing file. |
| `/admin/leads/:id/document-requests` | `app/admin/document-requests.tsx` | Show recorded requests with date and channel. Separate logging from dispatch. Older entries retain chronological context. |
| `/admin/document-expiry` | `app/admin/document-expiry-review.tsx` | Time-to-expiry text before file action. Distinguish expired, upcoming and unavailable. Returning from document preserves scope. |

### Execution cards W010–W039

| ID and destination | Layout and principle | Reading and action order | Exception to demonstrate |
|---|---|---|---|
| **W010** · `/admin/leads` | Queue · Recognise | Saved view → query and applied filters → selection scope → contact, service, stage, owner and next date | New enquiry groups contact, service, destination, supported intake and notes. Use [[Sessions/2026-12-22-enquiry-review|contact check]] before confirmation and retain the same request on recovery. Keep priority readable. Test changing a page with selection and preserving manager-only settings. |
| **W011** · `/admin/pipeline` | Queue · Navigate | Pipeline heading → stage label and count → linked records → lane pagination | Bound scrolling to board. Tab through a long stage and verify focused item scrolls into view. A lane change must not reset other lane cursors. |
| **W012** · `/admin/claim-queue` | Queue · Prevent | Eligibility → permitted summary → Claim enquiry → confirmed contact availability | Do not reveal contact before claim. Simulate concurrent claim and unconfirmed claim. Keep reconciliation instruction in the affected row. |
| **W013** · `/admin/csv-review` | Review · Feedback | File and delimiter → field map → status and counsellor decisions → validation → target check → private stage → job lookup | Show local versus remote boundary before the first remote action. Keep explicit unassigned choice. Simulate missing recoverable job support, stale reference and unknown stage result. Never run a production job. |
| **W014** · `/admin/lead-bulk-followups` | Form · Prevent | Selected set → title → due instant and applicable reminder → review → per-record result | Keep batch identity through failure. Confirm count equals submitted subset, with row-level explanation for each skipped record. |
| **W015** · `/admin/lead-bulk-tags` | Form · Prevent | Affected set → add or remove → exact tag → reason → result | Repeat operation verb at submit. Test mixed eligibility and a tag with spaces. Never silently apply to a different page. |
| **W016** · `/admin/lead-tag-backfill` | Review · Prevent | Verification scope → discrepancy → membership or enquiry evidence → current supported repair | Separate review, retirement and reconciliation. Read a cursor page with zero discrepancies and preserve the next scan. Never run a live repair. |
| **W017** · `/admin/leads/:id` | File · Group | Identity and archive state → contact facts → conversation → management → follow-up | On phone expose the next due action above long history. Existing appointment, task and application links keep lead context. Test daily, weekly and monthly repeat labels in the composer. |
| **W018** · `/admin/leads/:id/activity` | Queue · Navigate | Lead breadcrumb → activity in source order → correction link on eligible notes → older page | Preserve the boundary between pages and original actor. Simulate no visible events but more history. Do not expose a correction link for other events. |
| **W019** · `/admin/leads/:id/notes/:noteId` | Review · Prevent | Affected note → latest text → previous revisions → correction and reason → outcome | Long multiline content wraps with preserved paragraphs. On conflict retain unsent text and distinguish reload from resubmit. |
| **W020** · `/admin/leads/:id/contact` | File · Recognise | Enquiry facts → confirmed shared contact → linked enquiries → permitted correction | Keep group and individual values visibly labelled. Compare a changed phone across linked enquiries. A possible match is never shown as confirmed. |
| **W021** · `/admin/leads/:id/duplicate-review` | Review · Compare | Would archive and would retain → differing fields → linked work → follow-up moves → final consequence | Stack field pairs together on narrow screens. Test a pending prior move and stale target. Preserve all existing movement prerequisites and reasons. |
| **W022** · `/admin/leads/:id/qualification` | Form · Group | Current qualification → result → conditional lost reason → context → reason for change | Keep context distinct from audit reason. Check archived duplicate read-only rendering and a result requiring a lost reason. |
| **W023** · `/admin/leads/:id/handoff` | Form · Recognise | Enquiry → eligible staff and selected count → handoff note → Save handoff note | Preserve up to ten mentions across Load more staff. At limit explain the cap. Success describes the note and notices, never a reassignment. |
| **W024** · `/admin/leads/:id/handoff-inspection` | Review · Feedback | Pending audit scan → record identifiers → selected audit → Inspect → evidence | Label the inspected identifier separately from the enquiry. Empty scan can still have more activity. Inspection never promises repair. |
| **W025** · `/admin/leads/:id/tags` | Form · Choice | Current tags → add or remove → exact tag → reason → change | Keep the control for remove visibly distinct from deleting an enquiry. Check no tags, duplicates and read-only archive. |
| **W026** · `/admin/leads/:id/education-profile` | Form · Group | Study context → existing education field groups → change reason → save | Preserve source field types and optional blanks. Verify a long course value and a failed save with the reason still visible. |
| **W027** · `/admin/leads/:id/immigration-profile` | Form · Group | Immigration context → existing profile values → change reason → save | Check that the study form is absent when not appropriate. Preserve current labels and privacy settings on compact screens. |
| **W028** · `/admin/leads/:id/custom-fields` | Form · Recognise | Definition label and type → current value → applicable stage rules → field change | Keep one versioned control per definition. If a definition changed, explain the stale field before another attempt. Test multi-line choice labels. |
| **W029** · `/admin/leads/:id/message-templates` | Review · Prevent | Channel and template → message text → Prepare → Open channel app | Separate preparation from external opening. A closed external app provides no delivery evidence. Check no templates and no valid permission. |
| **W030** · `/admin/leads/:id/communication` | Form · Recognise | Preferred name and channel → contact details → language and zone → recorded permission → reason | Distinguish channel preference from permission. Check a present phone with unknown consent and no automatic affirmative default. |
| **W031** · `/admin/communication-review` | Queue · Feedback | Recorded status filter → scanned range → flags → Scan next enquiries | Zero matches in a chunk still permits scanning. Keep the applied filter adjacent to the empty message and on return from a record. |
| **W032** · `/admin/leads/:id/next-action` | File · Prevent | Current obligation → scheduling link → manager exception, expiry and reason | Separate saving and removing exception from scheduling. Test expired value, explicit offset and insufficient privilege. |
| **W033** · `/admin/next-action-review` | Queue · Recognise | Scope → issue and subject → review target → first or next page | Identify issue text before action. A clean page does not prove all enquiries have next steps. Test sparse results. |
| **W034** · `/admin/leads/:id/appointments` | Review · Prevent | Booking and current counsellor → assignment discrepancy → repair reason → assign to current counsellor | Keep orphan draft reasons visible when a booking leaves the page. Verify Keep editing versus explicit discard. |
| **W035** · `/admin/leads/:id/team-follow-ups` | Queue · Aim | Lead → open follow-ups → assignee and due time → permitted task action | Use one row action per record where supported. After a successful change move focus to that result or the next remaining row. Preserve page. |
| **W036** · `/admin/leads/:id/consultations` | Form · Recognise | Destination → date held → counsellor who held session → log → history | Distinguish held date from created time. Test a previous counsellor and a different current owner. Report totals must reflect the stored session. |
| **W037** · `/admin/leads/:id/documents` | File · Prevent | Requirement → private file and expiry → review → previous and replacement pair → reason | Keep upload, review and link versions as separate forms. Check that choosing a replacement does not imply deletion or publication. |
| **W038** · `/admin/leads/:id/document-requests` | Form · Feedback | Category → channel → optional note → Record request → dated history | A recorded request is a log. Check an empty history segment with an older scan available. Do not show a delivery checkmark. |
| **W039** · `/admin/document-expiry` | Queue · Feedback | Availability → expiry window → current documents → Review documents → next | Unavailable review, no current documents and expired entries need three distinct presentations. Restart review resets only the intended scan. |

## W4 Scheduling, team work and cases

| Path | Source | Change and acceptance |
|---|---|---|
| `/admin/tasks` | `app/admin/tasks.tsx` | Put due scope, owner and status above a single task list. Time column, subject, linked enquiry, owner, state. Preserve completed-page navigation and selection. Test long overdue names and empty page. |
| `/admin/tasks/:id` | `app/admin/task-detail.tsx` | Due time and linked contact first. Group complete, reschedule, snooze and cancellation as distinct allowed intents. Put outcome, reminder and next occurrence beside applicable choice. Delegation stays separate. Test recurrence recovery. |
| `/admin/notifications` | `app/admin/notifications.tsx` | Unread scope and count above dated rows. Keep read action distinct from opening the target. Never imply all pages are read on empty current page. |
| `/admin/notifications/overdue-digest` | `app/admin/overdue-digest.tsx` | Preview label, intended scope and dated work first. Keep recipient detail within permission. No send-looking button for a preview. |
| `/admin/appointments` | `app/admin/work.tsx` | Use chronological rows grouped by day with Week as peer view. Separate booking form from existing appointments. Retain team filter and explicit conflict state. |
| `/admin/appointments/week` | `app/admin/appointment-week.tsx` | Seven columns only if each can fit time and a wrapped subject. Otherwise use day headings with vertical entries. Keep scope, timezone, week and page visible. Test overlapping records, DST and missing day. |
| `/admin/appointments/:id` | `app/admin/work.tsx` | Start and end, office zone, linked enquiry and booked status above attendees. Put reschedule fields under selected intent and override reason next to conflict. Calendar download stays separate from save. |
| `/admin/applications` | `app/admin/work.tsx` | Case list shows institution, course, intake, stage and deadline. Visually separate case creation and partner selection. Keep role-filtered results intact. |
| `/admin/applications/:id` | `app/admin/work.tsx` | Use case header, primary deadline, stage and contextual links to checklist, tracking and tasks. Put change form below summary. Test missing deadline and read-only case. |
| `/admin/applications/:id/checklist` | `app/admin/application-checklist.tsx` | Group required documents by state. Distinguish applying a template from recording progress. Put internal follow-up beside missing requirement. No checklist must not read as 100%. |
| `/admin/applications/:id/tracking` | `app/admin/case-tracking.tsx` | Group application facts and editable milestones, align date labels and zone. Empty milestone is unknown. Verify saved value survives return. |
| `/admin/applications/:id/follow-ups` | `app/admin/case-followups.tsx` | Keep parent case visible above existing tasks and separate creation form. Use consistent due column and linked task path. Test cancellation and pagination. |

### Execution cards W040–W051

| ID and destination | Layout and principle | Reading and action order | Exception to demonstrate |
|---|---|---|---|
| **W040** · `/admin/tasks` | Queue · Aim | Due scope, type, priority and owner → time and subject → task action → paging | Retain as-of basis. Put assignment repair reason on affected item only. Test assigned-to-colleague and orphaned draft states. |
| **W041** · `/admin/tasks/:id` | File · Choice | Due time and contact → outcome mode → conditional details → update → delegation | Show interval only for snooze, new date only where applicable. Keep recipient and delegation reason in a separate form. Cancel one without submitting the other. |
| **W042** · `/admin/notifications` | Queue · Feedback | Newest reminders → unread state → mark read → older results | Announce change once without opening the record. Keep keyboard focus predictable when a row leaves the visible set. |
| **W043** · `/admin/notifications/overdue-digest` | Report · Recognise | Preview and accessible scope → overdue rows → pages → return | Make preview apparent in heading and empty state. There is no send control. Check no accessible items on a later page. |
| **W044** · `/admin/appointments` | Schedule · Group | Scope and week link → chronological bookings → meeting detail or existing creation | Keep subject, start and end together. Verify long meeting title, cancellation text and team scoping before entering week mode. |
| **W045** · `/admin/appointments/week` | Schedule · Navigate | Selected week and zone → personal or permitted team scope → days → independent pages | Show when team pages use reference ordering. Previous week differs from previous page. Verify midnight and keyboard navigation across seven days. |
| **W046** · `/admin/appointments/:id` | Schedule · Prevent | Booked status → interval and service → attendees → change status or reschedule → reminders | Preserve separate attendee save, conflict reason and end-after-start validation. Non-booked record must not inherit booked-only controls. |
| **W047** · `/admin/applications` | Queue · Recognise | Case scope → lead and case → course and deadline → case detail | Always differentiate two cases for one lead. Test starting from the partner directory, navigating to a case and returning to the original selection. |
| **W048** · `/admin/applications/:id` | File · Choice | Institution and applicant → current stage and deadline → checklist, tracking and work → reminders | Keep management reviewer and reminder reason separate from stage save. Distinguish no reviewer from unavailable staff. |
| **W049** · `/admin/applications/:id/checklist` | Review · Prevent | Current requirements → missing category and due time → internal task or matching template and reason | Clearly state internal task creates no customer contact. Test no incomplete requirement and cancelling template application. |
| **W050** · `/admin/applications/:id/tracking` | Form · Group | Application reference → conditions → decision → next action → Save tracking details | Preserve line breaks and existing discard guard. Submit failure must not erase conditions or show a false decision. |
| **W051** · `/admin/applications/:id/follow-ups` | Queue · Aim | Parent case → linked open work → title and due time → create → remaining work link | Keep creation associated with the selected case. Show parent enquiry task-list fallback if further rows exist outside the current view. |

In work.tsx check list/detail × appointments/applications explicitly. Keep appointment-attendees-form and appointment-reminder-select within booking context. Preserve task-action-form, task-reminder-select, follow-up-owner-select and case-reminder-select names, submission targets and guards. Treat display-timezone as a display dependency, never change date conversion for visual consistency.

## W5 Reporting, people and setup

Reporting template uses title, scope, date basis, applied filters, partial-data notice, primary comparison, detailed rows and supported export. Use horizontal bars with visible values for category comparisons, zero baseline for magnitudes, table alternatives and no invented trend series. Preserve supplied order. Avoid a legend when a direct label fits. With many categories use a table first. In reports.tsx keep the 10,000-record limitation visible when truncated, and retain existing export suppression. Percentages require a real denominator. Never fabricate a zero for an unknown date.

| Path | Source | Change and acceptance |
|---|---|---|
| `/admin/reports` | `app/admin/reports.tsx` | Organise existing links by acquisition, workload and outcomes. Give intake window and recorded connections separate definitions. Distinguish team scope and partial totals from organisation data. |
| `/admin/reports/consultations` | `app/admin/consultation-report.tsx` | Keep destination, counsellor and date range together. Rows align completion date, recorded counsellor, destination and enquiry link. Check two counsellors for one destination, one counsellor across destinations and no matches. No reattribution by current lead owner. |
| `/admin/my-consultations` | `app/admin/my-consultations.tsx` | Personal date range and destination breakdown precede records. Omit manager controls. Return restores original filters. |
| `/admin/reports/lost-reasons` | `app/admin/lost-reason-page.tsx` | Wrap reasons with right-aligned counts and explicit unspecified group. Place CSV beside its actual scope. Compare totals to source. |
| `/admin/reports/workload` | `app/admin/workload-report.tsx` | Show assigned open volume by owner with readable breakdown and drill-through. Explain the population. Do not rank performance from volume. |
| `/admin/reports/workload/enquiries` | `app/admin/workload-enquiries.tsx` | Keep selected owner and workload slice above results. Restore source filter on return. Check page boundaries. |
| `/admin/reports/aged-enquiries` | `app/admin/aged-enquiries.tsx` | Put days since record update and actual update date together. Explain age basis once. Do not imply no conversation occurred. |
| `/admin/reports/stage-age` | `app/admin/stage-age-report.tsx` | Separate current stage from time in stage. Use text for unknown timestamps. Keep page and stage filter aligned. |
| `/admin/reports/conversion` | `app/admin/cohort-conversion.tsx` | Put cohort period, current converted stage and denominator in one sentence. Label campaign groups. Handle empty denominator and missing labels. |
| `/admin/reports/application-cohorts` | `app/admin/application-cohorts.tsx` | Show enquiry cohorts by month with case stage counts separately. At narrow width stack stages under their cohort month. Distinguish applications from people. |
| `/admin/reports/document-readiness` | `app/admin/document-readiness.tsx` | Put readiness and outstanding counts together, with case links underneath. Distinguish absent requirements from completed checklist. |
| `/admin/reports/follow-up-deadlines` | `app/admin/task-deadline-report.tsx` | Owner and deadline buckets form a labelled matrix. Use actual links with descriptive names for available breakdowns. Verify boundary times. |
| `/admin/reports/follow-up-deadlines/tasks` | `app/admin/task-deadline-entries.tsx` | Retain bucket and owner above dated task list. Show exact zone and current page. Return preserves scope. |
| `/admin/team` | `app/admin/team.tsx` | Role and active state sit beside staff identity. Keep creation and changes separate from directory. No private credentials in visible summaries. Test long names, disabled accounts and paging. |
| `/admin/timezone` | `app/admin/staff-timezone.tsx` | Show current display zone, proposed zone and sample local time. Keep distinction from office scheduling. Verify after reload. |
| `/admin/availability` | `app/admin/counselor-availability.tsx` | Weekly hours by day with aligned starts and ends and clearly labelled zone. Link leave as exceptions. Check overnight and invalid ranges via existing rules. |
| `/admin/availability/leave` | `app/admin/counselor-leave.tsx` | Put first and last day in one range, current entries below. Distinguish deleting leave from cancelling a form. Test one-day exception. |
| `/admin/partners` | `app/admin/partners.tsx` | Directory first, type and active state visible, new entry in dedicated section. Similar names need secondary context. Preserve search query. |
| `/admin/settings` | `app/admin/settings.tsx` | Split environment and rollout status from preferences. Identify enabled, unavailable and unverified in words. Keep sensitive configuration out of markup. Group reminder, digest and response settings by effect. |
| `/admin/settings/inactivity` | `app/admin/inactivity-settings.tsx` | Keep days and coverage definition beside threshold. Separate rule change from review results. Test unavailable activity history. |
| `/admin/settings/checklist-templates` | `app/admin/checklist-templates.tsx` | Template index and ordered requirements in editor. State which template changes. Preserve inactive entries and long labels. |
| `/admin/settings/message-templates` | `app/admin/message-templates.tsx` | Channel and name index, full body and reason in editor. Preview visually separate from actual communication. Verify whitespace. |
| `/admin/settings/custom-fields` | `app/admin/custom-field-settings.tsx` | Show type, label, active state and ordered options. Keep new field creation distinct. Test wrapping and error association for choices. |
| `/admin/settings/email-delivery` | `app/admin/email-delivery.tsx` | Outbox totals, recent entries and Resend events get separate labelled sections. Distinguish queued, accepted, delivered and failed where provided. Never infer delivery or send mail in UI tests. |

### Execution cards W052–W075

| ID and destination | Layout and principle | Reading and action order | Exception to demonstrate |
|---|---|---|---|
| **W052** · `/admin/reports` | Report · Choice | Team or workspace scope → coverage → operational links → connections and intake → permitted exports | Keep detailed lead export separate from aggregate downloads. With truncated results show the limit before any number and preserve blocked export. |
| **W053** · `/admin/reports/consultations` | Report · Compare | Period, counsellor and destination → grouped counts → dated sessions → linked enquiry | Use one row per supplied counsellor and destination grouping. Compare Italy and Germany for the same counsellor, then return from a customer without changing the filter. |
| **W054** · `/admin/my-consultations` | Report · Recognise | Personal scope and date bounds → destination summary → summary CSV → sessions | Show own results even if team reports also exist. Check summary download against breakdown rather than current page. |
| **W055** · `/admin/reports/lost-reasons` | Report · Compare | Loss definition → reason labels and counts → aggregate CSV | Do not clip custom reasons to identical prefixes. Preserve unknown reasons. Compare only against the matching eligible set. |
| **W056** · `/admin/reports/workload` | Report · Recognise | Assigned open enquiries → owner and count → View enquiries | State that this measures current assigned work. Do not invent an unassigned row. Keep truncation warning above drill-through. |
| **W057** · `/admin/reports/workload/enquiries` | Queue · Navigate | Selected owner → open enquiries → linked record → workload return | Maintain a visible trail at phone width. On empty last page preserve Previous. Verify a restricted role sees only accessible entries. |
| **W058** · `/admin/reports/aged-enquiries` | Report · Compare | Record age definition → last update and subject → pages | Keep unknown age distinct from recent. Test a record with updated profile and older contact to expose a misleading last-contact label. |
| **W059** · `/admin/reports/stage-age` | Report · Compare | Stage definition → current stage and time basis → results by enquiry | Show an unknown start without assigning zero duration. Test a stage label longer than its column and opening a result on page two. |
| **W060** · `/admin/reports/conversion` | Report · Compare | Cohort months → current converted count and base → source and campaign → aggregate export | Keep remaining sources and campaigns reachable. Do not draw a trend of conversion dates from a current-stage snapshot. |
| **W061** · `/admin/reports/application-cohorts` | Report · Compare | Enquiry cohort month → with-case and enrolled figures if available → sources → current case stages | Enquiries with cases and cases by stage count different objects. Keep unavailable counts blank with a reason. Suppress aggregate export on incomplete data. |
| **W062** · `/admin/reports/document-readiness` | Report · Feedback | Checklist coverage warning → current applications → readiness detail → current-page CSV | Label “Export current page CSV”. Unassessed or incomplete evidence must never read as ready. Test page two and suppressed export. |
| **W063** · `/admin/reports/follow-up-deadlines` | Report · Compare | Open work definition → owner rows → deadline categories → View follow-ups | Keep owner label associated with each bucket. Test an empty report and compare a nonempty bucket with its detail filter. |
| **W064** · `/admin/reports/follow-up-deadlines/tasks` | Queue · Navigate | Selected deadline group → tasks with due time → open enquiry → return to deadlines | Preserve selected bucket and date basis. A task link must not imply that the enquiry itself is overdue. |
| **W065** · `/admin/team` | Review · Prevent | Directory → current role, team and access → edit access → explicit scope confirmation | Keep Auth reference legible but secondary. Distinguish global scope from missing team. Verify cancellation before widening access on a fixture. |
| **W066** · `/admin/timezone` | Form · Feedback | Existing display zone → editable zone and accepted examples → save → result | Say which displayed times change. Do not suggest appointments were rescheduled. Test invalid zone and dirty Back. |
| **W067** · `/admin/availability` | Schedule · Group | Timezone → working days → paired From and Until → following-day indicator → save | Keep overnight text adjacent to end time. At narrow width repeat day labels above each pair. Check a closed day and cancellation. |
| **W068** · `/admin/availability/leave` | Schedule · Prevent | Existing ranges → first and last day → add or remove → save days off | Make temporary row removal distinct from saved leave. Check same-day range, invalid order and cancelling navigation. |
| **W069** · `/admin/partners` | Directory · Choice | Search → name, kind and country → requirements → use for application or manage | Separate picking from editing. Show manage controls only to eligible roles. Preserve lead context through next directory page. |
| **W070** · `/admin/settings` | Directory · Choice | Environment and rollout facts → personal mail preferences → escalation → response policy | Give each form its own result and save verb. Keep recipient, workdays, zone and working-minute target together. No credential values. |
| **W071** · `/admin/settings/inactivity` | Form · Recognise | Tracking coverage → enabled state and days → reason → save | Display tracking start next to threshold. Disabled rule and incomplete historical coverage are different conditions. |
| **W072** · `/admin/settings/checklist-templates` | Form · Group | Checklist name, kind and country → categories → active state → reason | Place change form under selected template. Check long country names, inactive template and conflict. Saving a template does not apply it to a case. |
| **W073** · `/admin/settings/message-templates` | Form · Prevent | Title and channel → message body → active state → change reason | Preserve line breaks. Verify the preview contains no send affordance. A failed update must not replace another template. |
| **W074** · `/admin/settings/custom-fields` | Form · Group | Label and type → choices → visibility → required stages → active state | One choice per line with explicit hint. Show stage requirements where configured. Keep creation and editing actions independently named. |
| **W075** · `/admin/settings/email-delivery` | Report · Feedback | Outbox totals → reference, status and attempts → next attempt → provider event and time | Use traceable reference text with wrapping. Separate suppression from delivery. A queued item with no event stays queued, no synthetic delivery badge. |

## W6 Publishing

    ← Content library             Draft / saved state          Save draft
    Title and slug                                    Publication
    Formatting toolbar                                Schedule and timezone
    Article body  (65–75 characters per line)         Cover and alt text
    …                                                 Search and canonical
    Reader preview                                    Social and tags

At wide sizes reserve 320 for publication settings and centre a readable editor in remaining space. At narrower sizes use one document with section links, no off-canvas publish action. Do not remount the editor when a disclosure changes. In rich-editor.tsx give controls accessible names, active formatting state, keyboard access and labelled overflow. Preserve selection during toolbar and media interaction. Keep live draft, recovery candidate and revision timestamps distinct. Never bypass server sanitisation for a more accurate-looking preview.

| Path | Source | Change and acceptance |
|---|---|---|
| `/admin/blogs` | `app/admin/blogs.tsx` | Title-first table with state, author and relevant date. Search and publication filter above. Bulk archive appears only on selection with scope. Verify empty search versus empty library. |
| `/admin/blogs/new` | `app/admin/blog-edit.tsx` | Begin with title, URL and body, separate draft action from visibility. Indicate new record until confirmed. Check errors, unsaved exit and editor role. |
| `/admin/blogs/:id/edit` | `app/admin/blog-edit.tsx` | Keep title and saved state while scrolling. Group cover, search, canonical and social overrides. Distinguish scheduled from published and verify timezone, recovery and restricted publisher controls. |
| `/admin/blogs/:id/history` | `app/admin/history.tsx` | Version, date and author list beside selected preview where space allows. Current revision clearly marked. Any restore action names target. Test no history. |
| `/admin/media` | `app/admin/media.tsx` | Use consistent thumbnail box with object-fit contain for selection review, original dimensions when available, alt and caption labels, public visibility warning. Test missing image and keyboard choice. |

### Execution cards W076–W080

| ID and destination | Layout and principle | Reading and action order | Exception to demonstrate |
|---|---|---|---|
| **W076** · `/admin/blogs` | Queue · Choice | Title search, status, section and author → article table → selected batch → archive results | Label selection count with page scope. Test archive with mixed results and restore search on return without hidden selection. |
| **W077** · `/admin/blogs/new` | Studio · Recognise | Title and body → excerpt → section, author and slug → status and publication time → save | Preview a long slug beside the section. Keep unsaved creation distinct from an existing draft and preserve restricted publication options. |
| **W078** · `/admin/blogs/:id/edit` | Studio · Prevent | Current state and recovery → article editor → publication → media, metadata and auxiliary actions | Keep sanitisation acknowledgement with source mode. Check dirty main changes block tag edits or duplication. Use a separate title and URL for draft copy. |
| **W079** · `/admin/blogs/:id/history` | Review · Compare | Current values → revision and time → restorable groups → restore consequence | Spell out which canonical, social and editorial fields stay current. Damaged metadata cannot present a usable restore action. Test no earlier versions. |
| **W080** · `/admin/media` | Directory · Prevent | Choose image → type and size constraints → alt and caption → upload → private or public state | Keep private preview separate from public URL. Only eligible publishers change visibility. Verify a missing thumbnail, oversized image and keyboard focus after upload. |

Article-media-picker and article-recovery inherit focus return and unsaved draft rules. Keep preview POST and recovery endpoints in current flows. Verify duplicate, formatted paste, nested lists, images without captions, large table, embedded media, long URL and failed preview with synthetic content. Publication controls do not constitute approval to switch Ghost delivery.

## W7 Public website • separate approval

Maintain current paths, alias handling, canonical and structured data, indexing, attribution, consent, blog provider, forms and existing content. This is a template specification, not approval to edit public pages. Brand is shared with CRM, but visitors need readable explanations rather than dense work tables. Use 1200 max outer width, 68ch reading column, 64–88 section spacing on desktop and 32–48 on phones. Heading 44/52 down to 32/40, section 28/36, body 18/30 down to 16/26. Keep approved imagery at intended crop and intrinsic dimensions. Avoid replacing evidence with decorative badges. Retain real logos and preserve headings, author information and disclosures.

Audit root Navbar, components/ui/Navbar, both specialist navbars and footers in their actual import paths. Keep one active site identity and one contact action. Keyboard-operable dropdowns, Escape return, mobile menu with visible close, no hover-only country link. Ensure cookie consent, chat or fixed actions never cover form submit. Root error, BlogRouteError and unavailable slug need safe return links that respect section and real status. No production form submissions.

| Path | Source | Change and acceptance |
|---|---|---|
| `/` | `app/routes/home.tsx` | Large hero has decorative rings and competes with service choice. Lead with the two genuine pathways and one short introduction. Ensure both routes are discernible at 390 width. |
| `/about` | `app/routes/about.tsx` | Put company identity and existing evidence first. Align paragraphs to readable width, retain real team or service context. No invented metrics. |
| `/contact` | `app/routes/contact.tsx` | Group contact options separately from form, keep attribution and confirmation visible. Verify keyboard validation and long error. |
| `/service-locations` | `app/routes/service-locations.tsx` | Use a location directory with city as link text and service beneath. Alias must render identical navigation and canonical behaviour. |
| `/locations` | `app/routes/service-locations.tsx` | Use a location directory with city as link text and service beneath. Alias must render identical navigation and canonical behaviour. |
| `/service-locations/islamabad` | `app/routes/service-locations-hub-islamabad.tsx` | City heading followed by service comparison and existing contact options. Test all hub aliases and back links. |
| `/islamabad` | `app/routes/service-locations-hub-islamabad.tsx` | City heading followed by service comparison and existing contact options. Test all hub aliases and back links. |
| `/locations/islamabad` | `app/routes/service-locations-hub-islamabad.tsx` | City heading followed by service comparison and existing contact options. Test all hub aliases and back links. |
| `/service-locations/islamabad/ielts-preparation-in-islamabad` | `app/routes/service-locations-islamabad.tsx` | IELTS preparation. Put course purpose and location before module list, give each skill equivalent heading level. Keep all aliases and existing claims. |
| `/service-locations/ielts-preparation-in-islamabad` | `app/routes/service-locations-islamabad.tsx` | IELTS preparation. Put course purpose and location before module list, give each skill equivalent heading level. Keep all aliases and existing claims. |
| `/ielts-preparation-in-islamabad` | `app/routes/service-locations-islamabad.tsx` | IELTS preparation. Put course purpose and location before module list, give each skill equivalent heading level. Keep all aliases and existing claims. |
| `/ielts-preparation-islamabad` | `app/routes/service-locations-islamabad.tsx` | IELTS preparation. Put course purpose and location before module list, give each skill equivalent heading level. Keep all aliases and existing claims. |
| `/service-locations/islamabad/toefl-preparation-in-islamabad` | `app/routes/service-locations-toefl-islamabad.tsx` | TOEFL preparation. Separate test format and support from sign-up. Confirm every alias keeps TOEFL-specific identity. |
| `/service-locations/toefl-preparation-in-islamabad` | `app/routes/service-locations-toefl-islamabad.tsx` | TOEFL preparation. Separate test format and support from sign-up. Confirm every alias keeps TOEFL-specific identity. |
| `/toefl-preparation-in-islamabad` | `app/routes/service-locations-toefl-islamabad.tsx` | TOEFL preparation. Separate test format and support from sign-up. Confirm every alias keeps TOEFL-specific identity. |
| `/toefl-preparation-islamabad` | `app/routes/service-locations-toefl-islamabad.tsx` | TOEFL preparation. Separate test format and support from sign-up. Confirm every alias keeps TOEFL-specific identity. |
| `/education/` | `app/education/routes/home.tsx` | Service and destination choices before repeated promotional blocks. Preserve existing evidence, partner, carousel and FAQ controls. Check motion pause and reading order. |
| `/apply` | `app/education/routes/contact.tsx` | One contact implementation. Retain entry intent, attribution, field dependencies, progress and error recovery. Check each entry independently with fake data. The assessment re-export is not another form design. |
| `/assessment` | `app/education/routes/contact.tsx` | One contact implementation. Retain entry intent, attribution, field dependencies, progress and error recovery. Check each entry independently with fake data. The assessment re-export is not another form design. |
| `/education/contact` | `app/education/routes/contact.tsx` | One contact implementation. Retain entry intent, attribution, field dependencies, progress and error recovery. Check each entry independently with fake data. The assessment re-export is not another form design. |
| `/education/apply` | `app/education/routes/contact.tsx` | One contact implementation. Retain entry intent, attribution, field dependencies, progress and error recovery. Check each entry independently with fake data. The assessment re-export is not another form design. |
| `/education/assessment` | `app/education/routes/contact.tsx` | One contact implementation. Retain entry intent, attribution, field dependencies, progress and error recovery. Check each entry independently with fake data. The assessment re-export is not another form design. |
| `/education/admin` | `app/education/routes/admin.tsx` | Redirect only. Preserve disabled legacy action, no public management UI. |
| `/education/about` | `app/education/routes/about.tsx` | Use readable story with supporting evidence grouped underneath. Keep education-specific navigation on return. |
| `/education/destinations` | `app/education/routes/destinations.tsx` | Align country name, study context and link across cards. No text over low-contrast photos. Verify long country names. |
| `/education/destinations/:slug` | `app/education/routes/destinations.$slug.tsx` | Use country heading, section index and distinct course, cost and document sections. See bespoke variants below. Preserve fallback and slug resolution. |
| `/education/courses` | `app/education/routes/courses.tsx` | Course name and learning focus precede decorative icon. Keep equal link targets and long labels. |
| `/education/courses/:slug` | `app/education/routes/courses.$slug.tsx` | Put overview and existing entry information first, related study choices below. Test missing optional sections and invalid slug. |
| `/education/universities` | `app/education/routes/universities.tsx` | Use legible institution names and contained logos. Preserve real relationship labels and avoid implying guarantees. |
| `/education/services` | `app/education/routes/services.tsx` | Service cards need distinct verbs and descriptive links. Keep specialist paths ahead of generic fallback in navigation. |
| `/education/services/:slug` | `app/education/routes/services.$slug.tsx` | Use common service intro, scope, steps and existing next action. Verify generic renderer does not replace dedicated content. |
| `/education/services/admission` | `app/education/routes/services.admission.tsx` | Align application steps and requirement lists. Keep FAQ and contact reachable from long content. |
| `/education/services/interview-prep` | `app/education/routes/services.interview-prep.tsx` | Separate preparation activities from example questions. Make disclosure buttons readable by keyboard. |
| `/education/services/scholarships` | `app/education/routes/services.scholarships.tsx` | Break long content into linked sections. Keep eligibility and caveats next to each opportunity. No invented awards. |
| `/education/services/visa` | `app/education/routes/services.visa.tsx` | Separate guidance, documentation and limitations. Preserve exact claims and accessible FAQ controls. |
| `/education/blog` | `app/education/routes/blog.tsx` | Title, search and paging precede cards. Keep page position and empty search recovery. Verify narrow pagination. |
| `/education/blog/:slug` | `app/education/routes/blog.$slug.tsx` | Article title and metadata before body. Keep sharing and embedded enquiry form outside reading flow. Bound tables, embeds and long links. Preserve Ghost rendering and sanitisation. |
| `/education/privacy-policy` | `app/education/routes/privacy-policy.tsx` | Use narrow reading column, linked heading structure and unchanged disclosures. Check contact links. |
| `/education/terms` | `app/education/routes/terms.tsx` | Keep ordered sections and numbering readable at 200% zoom. Preserve approved wording. |
| `/education/cookie-policy` | `app/education/routes/cookie-policy.tsx` | Align category labels with explanations and existing consent experience. No changes to recorded choices. |
| `/immigration/` | `app/immigration/routes/home.tsx` | Distinguish services from places to visit. One hero question followed by actual destinations and approved reviews. Check small phone view. |
| `/immigration/about` | `app/immigration/routes/about.tsx` | Separate mission, evidence and quotations with restrained hierarchy. Keep immigration identity. |
| `/immigration/contact` | `app/immigration/routes/contact.tsx` | Present required fields in natural order, attribution and feedback next to submit. Test validation without dispatch. |
| `/immigration/services` | `app/immigration/routes/services.tsx` | Use service names and scope first. Preserve existing links and equal card targets. |
| `/immigration/services/:slug` | `app/immigration/routes/services-slug.tsx` | Make requirements and FAQ navigable. Keep service title visible when reading destination-specific guidance. |
| `/immigration/destinations` | `app/immigration/routes/destinations.tsx` | Consistent crop, country and action. Preserve destination link on keyboard and touch. |
| `/immigration/destinations/:slug` | `app/immigration/routes/destinations-slug.tsx` | Country context, existing service information and FAQ with return path. Check long answers and invalid slug. |
| `/immigration/things-to-do` | `app/immigration/routes/things-to-do.tsx` | Source contains placeholder copy. Flag for owner content decision. Do not invent content, redirect or silently remove route. |
| `/immigration/blog` | `app/immigration/routes/blog.tsx` | Titles and dates must remain readable when image is missing. Provide intentional empty and failure treatments. |
| `/immigration/blog/:slug` | `app/immigration/routes/blog.$slug.tsx` | Retain GhostHtmlContent and section back link. Test wide media, lists, captions and broken embeds. |

### Execution cards W081–W130

| ID and destination | Layout and principle | Reading and action order | Exception to demonstrate |
|---|---|---|---|
| **W081** · `/` | Directory · Choice | Identity → Education and Immigration entry links → existing proof → contact | At phone width make both choices obvious before decorative content. Give carousel controls descriptive names, keyboard activation and motion control. |
| **W082** · `/about` | Reading · Recognise | Company identity → values → story → location → contact | Keep visitor location and contextual links readable with images absent. Inspect heading order and narrow location content. |
| **W083** · `/contact` | Form · Feedback | Contact options → enquiry fields → attribution → Send message → result | Keep entered details after a validation failure. Check a multiline message with the phone keyboard open. Test in a stub only. |
| **W084** · `/service-locations` | Directory · Navigate | Service locations → city → available campus link | Open Islamabad by keyboard. Confirm browser Back restores the location entry. |
| **W085** · `/locations` | Directory · Navigate | Locations alias → shared directory → city link | Use the same element order as W084. Check the alias directly and do not introduce a second canonical target. |
| **W086** · `/service-locations/islamabad` | Directory · Group | Islamabad campus → address → test preparation programmes → enquiry | Keep campus directions distinct from course CTAs. Ensure both IELTS and TOEFL links identify the test in their accessible name. |
| **W087** · `/islamabad` | Directory · Navigate | City alias → shared campus identity → programmes | Check direct load without a referring page. Heading and address must match W086. |
| **W088** · `/locations/islamabad` | Directory · Navigate | Nested location alias → campus → programme link | Check root-relative links on nested entry and browser Back. No separate variant of campus copy. |
| **W089** · `/service-locations/islamabad/ielts-preparation-in-islamabad` | Reading · Group | IELTS purpose and city → test explanation → modules → existing preparation contact | One heading for each module. Verify section links clear the sticky header and programme remains IELTS on contact. |
| **W090** · `/service-locations/ielts-preparation-in-islamabad` | Reading · Navigate | Service IELTS alias → programme overview → module links | Reuse W089. Check destination links resolve from this shorter path. |
| **W091** · `/ielts-preparation-in-islamabad` | Reading · Recognise | Root IELTS city alias → location → modules → contact | Confirm same city, title and contact attribution after direct entry. |
| **W092** · `/ielts-preparation-islamabad` | Reading · Navigate | Short IELTS alias → same preparation template → return | Preserve existing redirect or canonical behaviour. Test narrow layout from a cold load. |
| **W093** · `/service-locations/islamabad/toefl-preparation-in-islamabad` | Reading · Group | TOEFL purpose and city → test version guidance → practice sequence → contact | Preserve test-version caveats beside relevant preparation details. Check no IELTS heading or enrolment wording leaks in. |
| **W094** · `/service-locations/toefl-preparation-in-islamabad` | Reading · Navigate | Service TOEFL alias → matching programme → contact | Reuse W093. Check navigation from service directory and direct URL. |
| **W095** · `/toefl-preparation-in-islamabad` | Reading · Recognise | Root TOEFL city alias → matching campus → practice | Keep visible test name on phone and preserve attribution on consultation link. |
| **W096** · `/toefl-preparation-islamabad` | Reading · Navigate | Short TOEFL alias → shared template → return | Check browser Back and canonical metadata against W093. No duplicate content edits. |
| **W097** · `/education/` | Directory · Choice | Study goal → student services → destinations → partners and proof → consultation | Verify dropdown, carousel pause and keyboard order. Phone menu must not obstruct first destination or focused CTA. |
| **W098** · `/apply` | Form · Recognise | Root application entry → contextual assessment → existing next step → outcome | Show correct study context on direct load. Preserve source attribution without implying a submitted university application. |
| **W099** · `/assessment` | Form · Feedback | Root assessment → questions → review or submit as supported → response | Use the shared contact form. Check optional country context, validation and backtracking without changing answers. |
| **W100** · `/education/contact` | Form · Group | Education contact → current country heading → relevant fields → submission | Check UK and Germany branches plus default. Hidden conditional inputs must not retain focus or display orphan errors. |
| **W101** · `/education/apply` | Form · Navigate | Education apply alias → existing form sections → return | Maintain campaign and destination context through validation. Test keyboard-only movement to first error. |
| **W102** · `/education/assessment` | Form · Recognise | Education assessment alias → shared questions → outcome | Verify identical question order for equivalent context and visible change in country-specific heading. Avoid a forked form. |
| **W103** · `/education/admin` | Frame · Navigate | Legacy admin entry → permitted CRM redirect | No new page. Preserve request checks and disabled legacy action. Confirm no login fields or obsolete forms appear here. |
| **W104** · `/education/about` | Reading · Group | Education identity → values and story → location → message | Keep existing attribution adjacent to quotations. Test office details on a phone and education navigation on return. |
| **W105** · `/education/destinations` | Directory · Choice | Study destination prompt → country links → relevant services | Keep country text independent of images. Check New Zealand wrapping and keyboard navigation through last item. |
| **W106** · `/education/destinations/:slug` | Reading · Recognise | Resolved country → decision questions → evidence and cost tools → consultation | Apply the variant matrix. Verify fallback, unknown slug, country-specific calculations and return from a destination link. |
| **W107** · `/education/courses` | Directory · Navigate | Course catalogue → name and focus → linked detail | Avoid cutting off distinguishing words in similar titles. Check all visible cards have descriptive links. |
| **W108** · `/education/courses/:slug` | Reading · Group | Course name → overview → existing study facts → related action | If optional sections are absent, omit empty headings and anchors. Test Course not found and catalogue return. |
| **W109** · `/education/universities` | Directory · Compare | Existing representation statement → institution names and marks → relevant link | Preserve logo proportions and accessible institution names. Test low-resolution and missing logos without adding unsupported affiliations. |
| **W110** · `/education/services` | Directory · Choice | Student services → problem each solves → specialist or general route | Check each named service enters its dedicated path. Keyboard users should understand links without reading adjacent descriptions. |
| **W111** · `/education/services/:slug` | Reading · Navigate | Generic service title → supplied content sections → next step | Generate only anchors for present sections. Test unknown service and protect specialist route precedence. |
| **W112** · `/education/services/admission` | Reading · Compare | Course decision → similar programme comparison → admission steps → help | Pair comparison labels at narrow width so attributes remain tied to the right course. Keep offer caveats visible. |
| **W113** · `/education/services/interview-prep` | Reading · Recognise | Interview type → preparation sequence → example conversations → next step | Label scenarios and examples separately. Preserve any selected example while reading long answers. Check keyboard access. |
| **W114** · `/education/services/scholarships` | Reading · Prevent | Scholarship scope → eligibility → funding limitations → scholarship check | Keep exclusions adjacent to benefits. Test amount wrapping and verify the CTA never implies an award or eligibility decision. |
| **W115** · `/education/services/visa` | Reading · Group | Visa support → offer versus readiness → documents and stages → assistance | Keep limitations visible before contact. Verify long FAQ content and no sticky action covers the last item. |
| **W116** · `/education/blog` | Queue · Navigate | Blog heading → search and tags → linked posts → page controls | Changing a tag must visibly update the query. Check empty search, long title and restoration of previous page. |
| **W117** · `/education/blog/:slug` | Reading · Group | Title and metadata → Ghost body → sharing → existing enquiry and related content | Check table overflow, embeds and image captions. Separate copy-link feedback from lead form feedback. Keep article usable if sharing fails. |
| **W118** · `/education/privacy-policy` | Reading · Navigate | Privacy heading → collection and use → retention → existing rights and contacts | Maintain the exact approved text. Focus section headings on anchor navigation. Check long addresses wrap. |
| **W119** · `/education/terms` | Reading · Navigate | Terms heading → sections in original order → contact | Keep heading numbering stable. Confirm zoom does not clip legal language or move the reader into another section. |
| **W120** · `/education/cookie-policy` | Reading · Recognise | Cookie explanation → current uses → management guidance → contact | Keep visible guidance consistent with existing consent choices. Do not change consent while inspecting the policy. |
| **W121** · `/immigration/` | Directory · Choice | Immigration heading → visa services → destinations → evidence and contact | Preserve distinction between visitor intent and study intent. Check current section after menu navigation. |
| **W122** · `/immigration/about` | Reading · Group | Company context → values and story → location → contact | Preserve original quotations and local navigation. Verify the return route is immigration even where shared text matches root About. |
| **W123** · `/immigration/contact` | Form · Feedback | Consultation heading → visitor details → attribution → book request → outcome | Keep pending state on the actual submit. Never imply a confirmed appointment without a matching response. Test validation and retry with stubs. |
| **W124** · `/immigration/services` | Directory · Navigate | Service catalogue → title and scope → service detail | Use meaningful link text on similarly styled cards. Test very long titles without equal-height clipping. |
| **W125** · `/immigration/services/:slug` | Reading · Group | Service title → guidance → related actions and FAQ | Each FAQ trigger names its question and exposes expanded state. Opening a second answer must not lose focus. |
| **W126** · `/immigration/destinations` | Directory · Choice | Country prompt → destination names → country pages | Keep country identity legible if images fail. Check keyboard and phone navigation to the last destination. |
| **W127** · `/immigration/destinations/:slug` | Reading · Recognise | Destination → visitor context → guidance → destination FAQ → next step | Repeat country in heading, not in every button. Check unknown destination and return to list. |
| **W128** · `/immigration/things-to-do` | Reading · Prevent | Current title → placeholder → existing footer | Log content approval as blocked. Do not add placeholder cards or approve public release of invented copy. Preserve navigation. |
| **W129** · `/immigration/blog` | Directory · Navigate | Blog heading → article titles and dates → reader | Allow a missing image to collapse without covering the headline. Check zero results versus route failure. |
| **W130** · `/immigration/blog/:slug` | Reading · Group | Article heading → Ghost content → return to immigration blog | Keep media fluid and captions with their image. Test a wide table and missing post separately from empty article text. |

### Bespoke destination pass

Under app/education/components/destinations, use the named DestinationView modules. Keep their evidence and actual sequence. Check each independently at phone and desktop widths, including section navigation, long content, final action and any local controls.

| Variant | Specific layout decision |
|---|---|
| Uk | Separate offer terms from financial evidence. Keep UkBudgetWorksheet units, inputs, assumptions and output together on phones. |
| Germany | Make bachelor and master routes easy to compare. Keep GermanyBudgetTool estimate visually distinct from source guidance. |
| Italy | Give each decision a numbered heading. Keep scholarship caveats beside support and ItalyBudgetTool assumptions beside totals. |
| Finland | Align university types and show tuition waivers separately from living costs. |
| Malaysia | Align qualification arrangements by the same attributes. Keep recognition caveats visible below each. |
| Hungary | Separate admission and residence decisions in labelled groups. Preserve professional recognition context. |
| Ireland | Keep course, award and eligibility together. Housing context gets a distinct heading. |
| Australia | Keep budget assumptions alongside living costs. Make course-fit sections navigable before long detail. |
| Denmark | Pair previous subjects with course-fit questions and separate tuition from monthly costs. |
| France | Align qualification, route and fee information. Never collapse route-specific exceptions into one shared note. |
| NewZealand | Give provider and qualification distinct labels. Preserve city comparisons at narrow width. |
| Canada | Separate institution and programme checks. Keep admissions guidance adjacent to relevant limitations. |
| Sweden | Keep qualification checks and language evidence separately addressable. |
| Spain | Separate award recognition and teaching language. Preserve practical language caveats in reading order. |

## Acceptance scripts for a future implementer

| Role and start | Synthetic interaction | Required result |
|---|---|---|
| Counsellor, filtered enquiries | Open a record from page two by keyboard, inspect related work, then return | Focus returns to the prior record or meaningful list heading. Applied scope survives. |
| Manager, bulk work | Select two visible rows on a multipage result, review and simulate mixed outcome | The exact selection scope is stated. Partial failure never produces an all-success banner. |
| Owner, Finance | Use one active PKR 42.00 and one void PKR 18.00 expense. Filter to void only | Month PKR 42.00, filtered active PKR 0.00, one visible void. CSV says full month. No PKR 60.00 active total. |
| Editor, article | Change title, insert media, preview, return with older revision present | Recovery, saved draft and current changes remain distinct. No extra publication capability. |
| Restricted manager, compact width | Open menu, follow a permitted team case, then test denied owner URL with fixtures | No hidden owner label, previous data or transient amount appears. |
| Public visitor, only if approved | Open a country worksheet, increase zoom, change an input, follow existing consultation link | Values and units remain paired. No page-wide overflow. Entry attribution preserved. |

## W8 Acceptance and continuation

**Paused W0/W1.** After the user returns to web, check the saved acceptance gaps in `suspendedWebRedesign` and [[Sessions/2026-12-13-web-redesign]]. Reuse captured baselines. Finish only the missing interaction, accessibility and role checks. Later web packages depend on their own approval. W7 covers public pages. Use [[Design/Mobile Dashboard Execution]] for shared terminology, currency and permission boundaries. Keep desktop navigation appropriate to the web.

1. Read AGENTS.md, the session wall, this cursor and the current package. Diff routes since baseline. Record affected route list and short before evidence. Start at layout.tsx, ui.tsx and admin.css for W1. Deliver one connected workflow through its nested screens per checkpoint. Reuse current navigation and data. If a proposed value is missing, omit it and log the gap.
2. Use local synthetic fixtures. Capture 1440 × 900 and 390 × 844 per distinct template. Check 1280 × 720, 1024, 768, 320 and zoom up to 400% for shared layouts. Test keyboard only, focus restoration, screen reader names, forced colours and reduced motion. Check no clipped actions, focus hidden behind sticky bars or page-wide horizontal overflow. Verify menus and tables with long labels.
3. Cover owner, admin, restricted manager, counsellor, editor, publisher and signed-out access where applicable. Check populated, empty, no results, pending, validation failure, denied, missing record, stale version and unresolved mutation. Compare actions and payload intent to baseline without production writes. Require unchanged financial totals, scoped lists, dates, export boundaries and unsaved-change guards.
4. Record pass, fail or pending per path and mode. Link sanitised evidence, viewport and role. Run affected checks plus npm run context:sync, npm run session:verify and npm run session:status at the code checkpoint. Separate feature acceptance from build success. Revert the isolated presentation patch if permissions, submitted fields or record safety regress. No automatic release.
5. Before stopping, update cursor, paths completed, pending modes, dependency, next exact file and action in the vault session handoff. On limited budget reuse accepted evidence, do not repeat research. Resume the first missing mode. A pending screenshot or external deployment is never a reason to erase design progress.

Method informed by [Unslop by Damir Sokolovsky](https://heydamir.design/unslop), CC BY 4.0. All geometry is proposed for ProConsulting.

## W1 working checkpoint

The dated entries below are historical local results. The paused W0/W1 row above is the current web handoff.

13 December 2026. Work started in app/admin/layout.tsx, app/admin/admin.css and app/admin/overview.tsx. Added skip navigation, a disclosure for workspace links at narrower widths, shell sizing and an overview heading and statistics treatment. Typecheck passed after correcting the required heading prop. W0 synthetic screenshots and W1 role, keyboard and device acceptance remain pending. Sign-in redesign remains pending. The navigation disclosure currently defaults open and needs usability review. Existing payment feature changes remain untouched. Resume by capturing the W0 baseline from the parent revision and comparing the working tree using synthetic data, then finish W001–W004 and their acceptance checks.

### W1 continued checkpoint

The login form now uses the existing logo, persistent credential labels, setup feedback and a single sign-in action. At narrow widths workspace navigation starts collapsed and closes after link selection or Escape. Typecheck passed after these changes. W0 visual baselines, role-specific keyboard checks and full acceptance remain pending. The W1 phase is not complete. The previously staged payment reconciliation remains separate. Continue from W0 baseline capture, then inspect the responsive menu, login error state and overview at synthetic role-specific viewports.

### W1 overview and targeted checks

The source overview now prioritises follow-ups, places unread reminders alongside on wide screens, and provides a separate editorial landing. Synthetic component checks cover counsellor partial counts, editorial scope, restricted manager links, and narrow-menu Escape and link close. The local sign-in returned HTTP 200 with expected labels. The computer-use browser reported local access unavailable, so actual viewport, keyboard and W0 baseline capture remain unverified. A final presentation-only CSS adjustment followed the general check start. Do not treat component tests as visual acceptance. Next capture baseline and current screens in an available browser with synthetic data, then validate all permitted roles and complete W1.

### W1 role and sign-in checks

The menu now remains open on modified clicks, preserving the current page when opening a link separately. Focused component tests use the repository role rules for owner, admin, restricted manager, counsellor, editor and publisher. They cover expected navigation visibility, Escape focus restoration, ordinary and modified clicks. Sign-in component tests cover username/password autocomplete, error announcement, and unavailable setup state. These are synthetic component checks, not browser or server-side authorization acceptance. Browser-based W0 and keyboard/visual acceptance remain outstanding.

### W1 navigation grouping

The staged shell groups existing links into Work, Operations, Content and Settings, without adding new permissions. Restricted-manager links remain present when team metadata is absent, as before. A contextual area label omits record IDs. Synthetic tests cover the six role types, empty settings groups, restricted manager edge case and context-label privacy. Visual, actual keyboard and authenticated browser acceptance remain pending.

### W1 navigation and login focus

Compact navigation now closes on ordinary client-side link activation even when the router prevents the native browser navigation. It restores focus to its disclosure control. Escape also closes the open disclosure from its summary or links. Modified clicks keep the current menu open. Sign-in server errors receive focus and retain an alert role. Synthetic component tests cover the event handlers and mocked focus, while real browser and screen-reader acceptance remain pending.

### W1 destination focus

After an ordinary compact-menu link selects a different CRM route, the shell moves focus to the main region once that route is current. Selecting the current route or opening a link in another tab does not focus a different destination. A synthetic component test covers this sequence. Actual browser focus, cancellation of blocked navigation and assistive technology remain unverified.

### PKR source-stage progress

Web finance source can render and write PKR when explicitly enabled. Mixed currency and unverified legacy budgets fail closed. Older mobile finance endpoints are blocked in PKR mode; the native PKR implementation remains unfinished. The default and deployed currency have not been changed. See `deploy/FINANCE-PKR.md`. This does not complete the W2 visual redesign.

### W0 and W1 checkpoint · 14 December 2026

The user approved W0 and W1. Source implements the W001–W004 sign-in, role-scoped shell and overview changes; the root error boundary now uses a safe explanation and public return path. Fifteen synthetic component checks passed for login, overview, reminders and shell. These checks do not establish visual, real keyboard or authenticated acceptance. W0 before/after screenshots at the specified viewports, representative role walkthroughs and assistive technology checks remain pending because local browser access was unavailable. W1 is not complete or deployed. Continue with the synthetic baseline from the parent revision and the current implementation in an available browser; verify blocked-navigation focus and each permitted role.


### W1 continuation · 14 December 2026

A cancelled compact-menu selection no longer retains its focus target after a different route is reached. The overview reclaims its reminder column when the reminder feature is absent; unavailable and zero-count reminders remain visible. Summary text and long identities have more room to wrap, and sign out has a 44-pixel target. Seventeen synthetic component checks pass, including the abandoned-navigation and reminder states. Browser inventory still reports local access unavailable for this chat, so before/after screenshots, actual layout, keyboard and authenticated-role acceptance remain pending.


### W002 sign-out failure state · 14 December 2026

The POST-only sign-out clears the browser cookie even when remote session revocation cannot be confirmed, then returns to sign-in with a generic warning to contact an administrator. No session identifier or error detail is exposed. The sign-in response is private and no-store. Synthetic server tests cover successful and failed revocation, cookie clearing, cross-origin rejection and GET 405; a component test covers the warning. The result does not prove remote revocation, and real browser/keyboard and live authentication acceptance remain pending.

### W0 source inventory · 14 December 2026

[[Sessions/2026-12-13-web-redesign]] records the pre-W1 parent revision, route/actions/role inventory, wide and compact composition hypotheses, synthetic fixture and exact visual comparison steps. Sixteen focused W1 component tests passed on this continuation. Browser access is still unavailable; no W0 baseline, real keyboard or authenticated role acceptance has been claimed. W0/W1 remain in progress and the next action is the isolated before/after comparison once local browser access is enabled.


### W0/W1 browser continuation · 14 December 2026

@Browser inspected setup-disabled login on current source and pre-W1 revision `4bc1862d0643252f35a4def45799be9fcebba172` with Appwrite disabled. At the default desktop viewport the earlier revision uses a split marketing panel; current source presents a centred branded card with labelled fields and a disabled setup action. The earlier revision was also viewed at 390 × 844. On current source the first Tab focused the brand link. These observations do not establish full responsive or keyboard acceptance. The baseline server reported a Vite filesystem allowlist error for symlinked dependencies, so hydrated interaction there was not verified. Synthetic authenticated roles, errors, dirty forms, viewport matrix and W0 traces remain pending. The first local request redirected to the configured CRM hostname; it was closed without sign-in or data changes. Subsequent preview pinned the local origin and disabled Appwrite. Neither production data nor deployment was changed. Next use self-contained dependencies or an explicit safe Vite allowlist in an isolated copy, confirm hydration, and build synthetic role fixtures before comparison.


### Hydrated synthetic browser continuation · 14 December 2026

Disposable copies of current HEAD and pre-W1 `4bc1862d0643252f35a4def45799be9fcebba172` used localhost-only servers with Appwrite disabled. A Vite filesystem allowlist permitted the shared dependency directory; removing unused server-only imports after replacing the copies' loaders resolved client hydration. No application source or live data was changed. An initial unhydrated compact-menu observation was a fixture failure, not evidence of an application defect.

@Browser compared the synthetic owner overview at desktop: baseline placed reminders above recent enquiries and follow-ups; W1 placed follow-ups first alongside reminders. At compact width, W1 navigation started collapsed after hydration; keyboard Tab reached skip, brand and disclosure, Enter opened it, and Escape closed it with focus on the disclosure. Synthetic owner, admin, global manager, restricted manager, counsellor, editor and publisher loader data produced the expected navigation differences, including owner-only Finance and no owner/content links for the restricted manager. This injected fixture bypassed real authentication and the restricted-manager overview redirect; it is not authorization acceptance.

A disposable synthetic child route using React Router's blocker retained entered text after blocked navigation and Stay; Leave completed the transition and focused the destination main region. This does not verify any actual child form. The synthetic populated owner overview had document scroll width equal to viewport at 320, 390, 768, 1024, 1280 and 1440 CSS pixels. The checks did not establish zoom, forced colours, assistive technology, full visual captures, all role/state combinations or the W0 lookup, finance, report and draft traces. No application fix was identified in this limited pass. Both acceptance criteria remain pending.

### W1 compact reading order · 14 December 2026

The populated overview now puts follow-up work before summary metrics in document order, with desktop CSS retaining the summary first visually. The 390px synthetic browser check showed follow-ups first without page-wide overflow; the 1440px check retained the desktop metric strip. Actual timezone-component draft blocking and synthetic sign-in error focus were exercised locally. See [[Sessions/2026-12-13-web-redesign]] for scope and remaining gaps. W0/W1 remain in progress; no deployment occurred.

### W1 authenticated and forced-colour checks · 14 December 2026

A local loopback service supplied synthetic sessions to the unmodified application's authentication and loaders. All seven role variants signed in; restricted-manager redirect and owner-only Finance denial, editor enquiries denial, POST sign-out and GET sign-out behavior were exercised in @Browser. A forced-colours check led to a system-colour current-navigation border. This is local test-double evidence, not target Appwrite or deployment acceptance. Remaining accessibility and W0 workflow evidence is tracked in [[Sessions/2026-12-13-web-redesign]].

### W0 matched ledger and report traces · 14 December 2026

The pre-W1 and current revisions used the same loopback synthetic service for a populated owner ledger and manager report. Both preserved active/void totals and keyboard report disclosure as detailed in [[Sessions/2026-12-13-web-redesign]]. The fixture used legacy GBP only; PKR transition remains separate. W0/W1 remain in progress.

### W0 matched lookup and draft traces · 14 December 2026

A two-record query-aware local fixture and a stale private recovery draft were compared in baseline and current previews. Both narrowed a counsellor search to the same record, but returned to an unfiltered list with page focus; track the existing context/focus gap in W3. Both kept stale recovery separate and disabled automatic loading, and preserved an unsaved title through reader preview. See [[Sessions/2026-12-13-web-redesign]] for fixture limits. W0/W1 acceptance remains pending.

### W0 compact and page-two check · 14 December 2026

Matched 390px synthetic counsellor previews showed W1's collapsed navigation and follow-up-first hierarchy against the baseline horizontal navigation and recent-enquiry-first layout. A 26-record page-two trace returned to page one and page focus in both versions; the pre-existing issue remains in the W3 ledger. See [[Sessions/2026-12-13-web-redesign]] for limitations. W0/W1 remain in progress.

### W1 compact roles and reminder failure · 14 December 2026

The real local application was exercised at 390px against a synthetic loopback service for all seven role variants. Landings, collapsed disclosure, owner-only Finance link and page width were checked; a counsellor navigated to enquiries with keyboard focus moving to main. Empty follow-ups plus an unavailable reminder service were also compared with baseline. An actual unread reminder with empty work, browser zoom, screen reader, target service and other matrix states remain pending. [[Sessions/2026-12-13-web-redesign]]

### W1 empty work with unread reminder · 14 December 2026

A valid synthetic unread appointment reminder remained visible with zero follow-ups at compact width. The overview now uses the singular for one reminder; focused and browser checks passed. See [[Sessions/2026-12-13-web-redesign]] for scope. W0/W1 remain in progress.

### W001/W002 local failure check · 14 December 2026

The actual local login and logout routes were exercised against synthetic failure responses. Unconfirmed remote revocation warned and cleared local access; invalid sign-in focused its error and Shift-Tab returned to password. The 320px error view had no page-wide overflow. Target revocation, actual browser zoom and screen-reader checks remain pending. [[Sessions/2026-12-13-web-redesign]]

### W1 short-height and restricted compact check · 14 December 2026

A synthetic owner reached visible final sidebar controls by keyboard at 1280 × 400. Matched restricted-manager previews at 390px showed the baseline horizontal links and W1 disclosure with no Finance or editorial destinations in either accessibility tree. Actual zoom and screen-reader checks remain pending. [[Sessions/2026-12-13-web-redesign]]

### W0 role/width matrix · 14 December 2026

All seven synthetic role variants were loaded on both revisions at 390 and 1440 CSS pixels. Rendered DOM checks found expected landings and Finance/editorial visibility with no page-wide overflow. These checks are not saved screenshots or complete accessibility acceptance. [[Sessions/2026-12-13-web-redesign]]

### W001 matched error and return · 14 December 2026

At 390px both revisions displayed the same synthetic invalid-sign-in message and reached their respective overview after password correction. W1 focused the alert; baseline left focus at the page. This is a local test-service check, not actual Appwrite or screen-reader acceptance. [[Sessions/2026-12-13-web-redesign]]

### W1 expired synthetic session · 15 December 2026

The actual local application redirected an invalidated synthetic session to sign-in on overview reload and an enquiries deep link. Target Appwrite expiry, actual browser zoom and screen-reader acceptance remain pending. [[Sessions/2026-12-13-web-redesign]]

### W1 route error recovery · 15 December 2026

The local synthetic service-outage check exposed an unstyled workspace return link outside the shell. The W1 boundary now gives the safe 503 message a clear heading and visibly underlined, keyboard-focusable return action. A 390px browser check passed; target and actual assistive-technology checks remain separate. [[Sessions/2026-12-13-web-redesign]]
