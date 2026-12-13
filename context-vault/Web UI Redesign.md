# ProConsulting • Web interface specification

13 December 2026 · UI-W · Design decision draft · No UI changes approved by this document

**Design for a desk where several enquiries are open.** The operator should recognise the selected person, the next commitment, who owns it and what will change before committing. Make comparison easy without flattening the product into a long series of equal panels. Give finance the rhythm of a ledger, cases the structure of a file and editorial work a readable canvas.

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

## W1 Shell and first screen

| Path | Source | Change and acceptance |
|---|---|---|
| `/admin/login` | `app/admin/login.tsx` | Simplify the marketing split to a branded 400-wide sign-in form with one logo, persistent labels, visible error and one submit. Keep password manager, paste and keyboard submit. At 320 fit without horizontal scroll. |
| `/admin/logout` | `app/admin/logout.tsx` | Action only. Sign out remains a POST in account controls, separate from navigation. No new GET screen. Check focus and failure state. |
| `/admin` | `app/admin/layout.tsx` | Shared shell. Replace off-screen phone link strip with full vertical menu. Verify restricted managers land on their allowed path, editorial users do not see CRM-only links, and owner can reach last item at 768 height. |
| `/admin/` | `app/admin/overview.tsx` | Replace greeting-led hierarchy with Overview, current work and unread reminders. Render existing metrics as one divided strip with labels. Give next items a due column and record link. Empty work must not hide reminders. |

Root error boundary in app/root.tsx needs a short heading, safe explanation and permitted return path. Preserve status codes. Do not expose stack traces or record data. Check anonymous and expired staff routes separately.

## W2 Finance

    Office expenses                 [Period]   Yearly overview   Record expense
    December spend        Monthly budget        Remaining or over
    £1,240.00             £1,500.00             £260.00 remaining
    Expenses       [Search] [Category] [Method] [Status] [Apply]    Export
    4 matching records · £140.00 active spend in this view
    Date     Description / payee     Category     Method    Status      Amount   …
    08 Dec   Office supplies         Office       Cash      Active      £42.00
    By category                                     By payment method

Synthetic geometry only. Actual controls follow current capabilities. Give ledger date 104, amount 128, status 104, action 48 and description the flexible space. When room runs out move method and category under description, then use labelled rows. Align amount with title. Never abbreviate money. Do not add month comparisons to payloads lacking them.

| Path | Source | Change and acceptance |
|---|---|---|
| `/admin/finance` | `app/admin/finance.tsx` | Separate entry from review using existing expense-entry anchor and clearly headed form. Preserve direct links and validation-open state. Keep total above filters and subset next to results. Test voided items, filtered zero, previous month and unconfirmed submission. |
| `/admin/finance-year` | `app/admin/finance-year.tsx` | Align month, spend, supplied budget and variance in a table. Optional thin bars share a zero baseline and have text equivalents. Mark missing months distinctly. Keep year and CSV scope together. Check year boundary and large values. |
| `/admin/finance/:id/receipt` | `app/admin/expense-receipt.tsx` | Show expense context before attachment state. Selected local file and stored private receipt need distinct labels. Separate download, replace and removal. Test denied download and cancelled removal without leaking a preview. |
| `/admin/leads/:id/payments` | `app/admin/payment-references.tsx` | Customer reference history belongs to the enquiry. Show state and version before change form, evidence below. Unconfirmed inspection stays persistent. Never represent a status as money collected. |
| `/admin/payment-recovery` | `app/admin/payment-recovery.tsx` | Inspection queue needs age, event state and permitted record link together. Separate verified and pending evidence with text. No new repair or unlock action. Verify owner-only and feature-off cases. |

**Entry and budget detail.** Group amount in GBP with expense date, then purpose and beneficiary, category and method, reference and optional detail as available. Keep precision, duplicate prevention and existing dirty guards. When copying an expense explicitly label it new. Place void reason away from normal save. For budget show selected month, current and proposed values before commit. Preserve missing versus zero budget. A negative remainder reads as over budget with absolute value and text. Use “Export full month CSV” for the monthly export. The current server export covers the whole month even with filters active. Compare web and phone with identical synthetic totals.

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
| `/admin/leads/:id/handoff` | `app/admin/lead-handoff.tsx` | Show current and proposed assignee above handoff note and reason. Preserve team scope and destructive warning. Test stale staff selection. |
| `/admin/leads/:id/handoff-inspection` | `app/admin/handoff-inspection.tsx` | Present pending assignment audit as ordered evidence. Do not style inspection as an execution button. Unresolved stays visible. |
| `/admin/leads/:id/tags` | `app/admin/lead-tags.tsx` | Render current removable tags separately from add input and change reason. Long tag names wrap. Removal has a unique accessible label. |
| `/admin/leads/:id/education-profile` | `app/admin/lead-education-profile.tsx` | Group study goal, intake and academic fields as supplied. Keep empty optional information quiet in read mode. Check long institution names. |
| `/admin/leads/:id/immigration-profile` | `app/admin/lead-immigration-profile.tsx` | Lead with relevant destination and case-specific fields. Keep service-specific warnings near edits. No education assumptions. |
| `/admin/leads/:id/custom-fields` | `app/admin/lead-custom-fields.tsx` | Render type-specific labels and choices in definition order. Show missing values distinctly. Verify required and inactive choices. |
| `/admin/leads/:id/message-templates` | `app/admin/lead-message-templates.tsx` | Channel and selected template above message preview. Distinguish preview, copy and actual external action. Never report delivery on copy. |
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

In work.tsx check list/detail × appointments/applications explicitly. Keep appointment-attendees-form and appointment-reminder-select within booking context. Preserve task-action-form, task-reminder-select, follow-up-owner-select and case-reminder-select names, submission targets and guards. Treat display-timezone as a display dependency, never change date conversion for visual consistency.

## W5 Reporting, people and setup

Reporting template uses title, scope, date basis, applied filters, partial-data notice, primary comparison, detailed rows and supported export. Use horizontal bars with visible values for category comparisons, zero baseline for magnitudes, table alternatives and no invented trend series. Preserve supplied order. Avoid a legend when a direct label fits. With many categories use a table first. In reports.tsx keep the 10,000-record limitation visible when truncated, and retain existing export suppression. Percentages require a real denominator. Never fabricate a zero for an unknown date.

| Path | Source | Change and acceptance |
|---|---|---|
| `/admin/reports` | `app/admin/reports.tsx` | Organise existing links by acquisition, workload and outcomes. Give intake window and recorded connections separate definitions. Distinguish team scope and partial totals from organisation data. |
| `/admin/reports/consultations` | `app/admin/consultation-report.tsx` | Keep destination, counsellor and date range together. Rows align completion date, recorded counsellor, destination and enquiry link. Check two counsellors for one destination, one counsellor across destinations and no matches. No reattribution by current lead owner. |
| `/admin/my-consultations` | `app/admin/my-consultations.tsx` | Personal date range and destination breakdown precede records. Omit manager controls. Return restores original filters. |
| `/admin/reports/lost-reasons` | `app/admin/lost-reason-page.tsx` | Wrap reasons with right-aligned counts and explicit unspecified group. Place CSV beside its actual scope. Compare totals to source. |
| `/admin/reports/workload` | `app/admin/workload-report.tsx` | Show allocated volume by owner with readable breakdown and drill-through. Distinguish unassigned. Do not rank performance from volume. |
| `/admin/reports/workload/enquiries` | `app/admin/workload-enquiries.tsx` | Keep selected owner and workload slice above results. Restore source filter on return. Check page boundaries. |
| `/admin/reports/aged-enquiries` | `app/admin/aged-enquiries.tsx` | Put days since record update and actual update date together. Explain age basis once. Do not imply no conversation occurred. |
| `/admin/reports/stage-age` | `app/admin/stage-age-report.tsx` | Separate current stage from time in stage. Use text for unknown timestamps. Keep page and stage filter aligned. |
| `/admin/reports/conversion` | `app/admin/cohort-conversion.tsx` | Put cohort period, current converted stage and denominator in one sentence. Label campaign groups. Handle empty denominator and missing labels. |
| `/admin/reports/application-cohorts` | `app/admin/application-cohorts.tsx` | Show intake rows against current case stage counts. At narrow width stack stages under intake. Distinguish applications from people. |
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

### Acceptance scripts for a future implementer

| Role and start | Synthetic interaction | Required result |
|---|---|---|
| Counsellor, filtered enquiries | Open a record from page two by keyboard, inspect related work, then return | Focus returns to the prior record or meaningful list heading. Applied scope survives. |
| Manager, bulk work | Select two visible rows on a multipage result, review and simulate mixed outcome | The exact selection scope is stated. Partial failure never produces an all-success banner. |
| Owner, Finance | Use one active £42 and one void £18 expense. Filter to void only | Month £42, filtered active £0, one visible void. CSV says full month. No £60 active total. |
| Editor, article | Change title, insert media, preview, return with older revision present | Recovery, saved draft and current changes remain distinct. No extra publication capability. |
| Restricted manager, compact width | Open menu, follow a permitted team case, then test denied owner URL with fixtures | No hidden owner label, previous data or transient amount appears. |
| Public visitor, only if approved | Open a country worksheet, increase zoom, change an input, follow existing consultation link | Values and units remain paired. No page-wide overflow. Entry attribution preserved. |

## W8 Acceptance and continuation

**Cursor UI-W0 · waiting for explicit implementation approval.** First capture synthetic baselines for W1, W2 and W3 at the current checkout. Start W1 only after approval, then W2 through W6. W7 requires public-site scope. Run W8 on completed scope even if public work is deferred. Pair with [[Mobile UI Redesign]] for terminology, money and permission states. Do not use the native tab bar on desktop.

1. Read AGENTS.md, the session wall, this cursor and the current package. Diff routes since baseline. Record affected route list and short before evidence. Start at layout.tsx, ui.tsx and admin.css for W1. Deliver one connected workflow through its nested screens per checkpoint. Reuse current navigation and data. If a proposed value is missing, omit it and log the gap.
2. Use local synthetic fixtures. Capture 1440 × 900 and 390 × 844 per distinct template. Check 1280 × 720, 1024, 768, 320 and zoom up to 400% for shared layouts. Test keyboard only, focus restoration, screen reader names, forced colours and reduced motion. Check no clipped actions, focus hidden behind sticky bars or page-wide horizontal overflow. Verify menus and tables with long labels.
3. Cover owner, admin, restricted manager, counsellor, editor, publisher and signed-out access where applicable. Check populated, empty, no results, pending, validation failure, denied, missing record, stale version and unresolved mutation. Compare actions and payload intent to baseline without production writes. Require unchanged financial totals, scoped lists, dates, export boundaries and unsaved-change guards.
4. Record pass, fail or pending per path and mode. Link sanitised evidence, viewport and role. Run affected checks plus npm run context:sync, npm run session:verify and npm run session:status at the code checkpoint. Separate feature acceptance from build success. Revert the isolated presentation patch if permissions, submitted fields or record safety regress. No automatic release.
5. Before stopping, update cursor, paths completed, pending modes, dependency, next exact file and action in the vault session handoff. On limited budget reuse accepted evidence, do not repeat research. Resume the first missing mode. A pending screenshot or external deployment is never a reason to erase design progress.

Method informed by [Unslop by Damir Sokolovsky](https://heydamir.design/unslop), CC BY 4.0. All geometry is proposed for ProConsulting.
