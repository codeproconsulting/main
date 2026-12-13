---
tags: [maintenance, documentation]
updated: 2026-10-29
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

The user explicitly wants the remaining approved features implemented as soon as practical. Start by identifying the next missing end-to-end workflow in [[Session Wall]] and [[Feature Ledger]], then implement its connected server, web, and mobile pieces where applicable before returning to cosmetic polish. A session should produce meaningful feature progress, not a cycle of small improvements to the same screen. Do not repeatedly test unchanged work; run focused checks for new behavior and required checkpoint checks. Security, authorization, data integrity, and blocking failures remain mandatory. Record concrete changes and remaining acceptance honestly; external deployment and device checks do not block independent implementation unless the feature itself depends on them.

This is a standing user instruction, including after context compaction or a new session: implement the missing functionality first, in substantial connected batches, and postpone nonblocking refinement. Do not restart an already implemented action because an old checkpoint says otherwise; inspect the source and latest evidence, update the checkpoint, and continue from the actual gap. At each handoff state what was built, what remains, and what was verified. Do not imply that elapsed time or a documentation heartbeat means feature development happened; report only work supported by repository evidence.

## Branch naming preference

Use descriptive project branch names without the `codex/` prefix. Do not create extra branches unless release isolation or the user’s request warrants one. Existing historical branch names in dated notes are not current checkout instructions. [[09 Git and Background Work]]

## Design continuation

The two design guides are standing work alongside the feature backlog. On every implementation resumption check [[Mobile UI Redesign]] and [[Web UI Redesign]] for approval and the first unfinished phase. Planning alone grants no implementation permission. After explicit approval, treat each selected design package as first-class work. A generic feature-first preference must not displace the approved design sequence. Keep one active package, save the previous feature return point and respect any limits on platform, phase or public pages.

Record approval scope, package, completed routes and modes, changed files, synthetic verification, failed checks, external blockers, next file and exact action in the guide cursor and session-state handoff before compaction or budget cutoff. Regenerate the wall at implementation checkpoints. Resume from evidence without repeating research. Work through approved web design packages first, then approved mobile packages unless the user redirects the sequence. Public website work needs its own scope. Preserve the PKR reporting requirement in [[Web UI Redesign#Finance currency requirement • PKR]] and the mobile companion. Never relabel legacy amounts. Check the numbered execution cards and resume from the first unverified step. Do not treat documentation-only heartbeats as development runs.
