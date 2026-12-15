---
tags: [maintenance, documentation]
updated: 2026-12-15
---
# Maintenance

## During implementation

Before completing substantial work, inspect the actual diff and update [[01 Architecture]], [[02 File Map]], [[03 Implementation Status]], [[04 Decisions]], [[06 Deployment]], [[07 Data and Permissions]], and [[08 Roadmap]] where affected. Append concrete changes and check evidence to the dated note in `Changes/`. Avoid rewriting historical statements as though later work had already happened.

Run `npm run context:sync` after edits. It inventories allowlisted source/config/documentation paths and updates [[Source Inventory]] and [[File Updates]] only when their hashes change. It does not infer architecture, prove deployment, or replace human review of these notes. Generated notes are clearly marked; preserve human-authored notes and additions.

## Recurring review

A Codex thread heartbeat named **Keep ProConsulting context vault current** was created on 29 October 2026, daily at 09:00 Asia/Karachi. Automation ID: `keep-proconsulting-context-vault-current`.

It reviews repository drift and maintains documentation only. It must not deploy, provision infrastructure, change application code, commit, push, or send messages. Stay quiet for unchanged/non-actionable state. Surface meaningful architectural changes, failures, or decisions requiring input. Local-file review requires this machine and the app to be available.

## Truth and safety rules

- Read source and check output; never label planned behavior as implemented or local code as production deployment.
- Never copy `.env`, API keys, passwords, session secrets, raw Ghost settings, private applicant files, or contact data.
- Do not scan arbitrary user directories. Inventory is restricted to project source/config paths.
- Note public endpoint names and environment variable names, never values of secrets.
- Check every wiki link, keep note titles stable, and create links for new architecture areas.
- Preserve user edits; use focused updates and append-only dated history where practical.
- `.obsidian/workspace*.json` and local Obsidian cache/state stay ignored.

## Feature-by-feature sessions

Start with [[Session Wall]], `session-state.json`, and [[Feature Ledger]]. Keep one active feature. `npm run session:status` validates structured state and regenerates the wall. `npm run session:verify` refreshes the source inventory, runs typecheck/tests/build, and records actual outcomes plus local log paths. It refuses a completed session if acceptance or current-source verification is incomplete. General checks never mark feature criteria complete automatically.

On a user request to continue, inspect repository drift and execute the wall's next incomplete action. Record blocked dependencies precisely; do not skip them or substitute unrelated features. The daily documentation heartbeat may report drift and stale checkpoints but must not silently pick another feature or change acceptance results without evidence.

## Delivery scope

A session should deliver a connected user workflow and its acceptance checks. A checkpoint records progress and supports continuation through related fixes. Small component or navigation changes can be completed together within the active workflow.

Prioritize implementing the remaining approved end-to-end features over meticulous refinement. Work in substantial connected batches, including web and mobile where applicable; record nonblocking polish for later. Avoid repeating checks on unchanged work. Fix blockers affecting safety, access, data integrity, or the current workflow and run the required checks at the checkpoint. Do not wait for another user prompt to select the next approved feature when independent work can continue.

### User priority for future sessions

Within the active user-selected scope, identify the next missing end-to-end workflow in [[Session Wall]] and [[Feature Ledger]]. Deliver its connected parts before nonblocking refinements. A review stays a review until the user requests implementation. A session should produce meaningful feature progress, not a cycle of small improvements to the same screen. Do not repeatedly test unchanged work; run focused checks for new behavior and required checkpoint checks. Security, authorization, data integrity, and blocking failures remain mandatory. Record concrete changes and remaining acceptance honestly; external deployment and device checks do not block independent implementation unless the feature itself depends on them.

This is a standing user instruction, including after context compaction or a new session: implement the missing functionality first, in substantial connected batches, and postpone nonblocking refinement. Do not restart an already implemented action because an old checkpoint says otherwise; inspect the source and latest evidence, update the checkpoint, and continue from the actual gap. At each handoff state what was built, what remains, and what was verified. Do not imply that elapsed time or a documentation heartbeat means feature development happened; report only work supported by repository evidence.

## Branch naming preference

Use descriptive project branch names without the `codex/` prefix. Do not create extra branches unless release isolation or the user’s request warrants one. Existing historical branch names in dated notes are not current checkout instructions. [[09 Git and Background Work]]

## Design continuation

1. Read the latest user direction. Resume from the top-level `activeFeature`, `acceptance` and `nextActions` in `session-state.json` and its generated [[Session Wall]]. [[Feature Ledger]] points to evidence. Files in `History/`, past sessions, old build notes and dated journals cannot select work. Use them only to check a specific claim, protected behaviour or open release requirement.
2. Use [[Design/Mobile Dashboard Execution]] for mobile. Use [[Web UI Redesign]] only for web work. Screen IDs identify routes. Delivery batches determine order. The user moved mobile first and paused web W0/W1. Preserve pending web evidence and the native Finance recovery checks. A design review, implementation, device acceptance and publication are independent.
3. When the user refines a plan, replace the obsolete directions in the owning guide. Merge any unique checks and remove old execution steps, visual rules, sample prompts and alternative start points. Keep a link at an old path if callers still use it. Update Home, the ledger, affected web and native references, the current decision and the session record together. Preserve human notes, verified results, source IDs, safety constraints and unresolved failures as evidence. Do not copy an outdated plan into an archive.
4. When resuming, read the relevant route rows and named tests. Check the source and unchanged work first. Reuse evidence and avoid repeating prior research. Record the revision, device or browser, role, mode, changed files, result and remaining external checks. Update the exact next action and files at the top level and regenerate the wall with `npm run session:status`. Update the active feature on the ledger at the same time. Run `npm run context:sync` after tracked source or documentation edits and `npm run session:verify` for code changes. Keep actual release state separate.
5. Keep the three startup records short. Move finished checkpoint evidence to the linked history before it obscures active work. Keep current unresolved safety gates visible. Retain PKR, legacy currency, access and draft safeguards regardless of visual changes. If the guides disagree with a later user decision, correct the older direction at its source and check that every entry leads to the same next action.
