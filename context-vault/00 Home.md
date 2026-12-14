---
title: ProConsulting Context Vault
tags: [proconsulting, context, index]
updated: 2026-10-29
---
# ProConsulting context vault

Open this **context-vault** folder as a vault in Obsidian. All project notes use Markdown and local wiki links; no community plugin is required.

This is the working memory for the public website, the CRM at **crm.proconsulting.uk**, the blog CMS, and the migration from Ghost to self-hosted Appwrite. Source code and verified infrastructure state take precedence over notes.

## Resume implementation

**Design queue · 13 December 2026.** Open [[Web UI Redesign]] first, then [[Mobile UI Redesign]], alongside [[Session Wall]]. Web takes priority. Office Finance reports must use PKR. The current GBP implementation still needs a compatible data and client transition before Finance acceptance. W0 and W1 web redesign are approved and source-staged; their visual and interaction acceptance remains pending. Later web packages and mobile redesign remain subject to their recorded approval scope. Resume the selected package even across context or budget limits. Follow [[05 Maintenance#Design continuation]] before selecting more feature work.

Open [[Session Wall]] first when continuing work. It tracks one feature, acceptance evidence, failures, and exact next actions. [[Feature Ledger]] tracks the complete scope across sessions.

The user wants missing end-to-end features implemented first, in substantial connected batches across web and mobile. Avoid repeated tiny refinements and redundant tests; defer nonblocking polish until the core feature work is complete. Safety and required verification still apply. Continue to the next approved feature without waiting for another prompt, and keep external acceptance and deployment status explicit. This preference survives context summaries and restarts; see [[05 Maintenance#User priority for future sessions]].

## Start here

- [[01 Architecture]] — systems, request flow, boundaries, and hostnames.
- [[02 File Map]] — important files and the generated implementation inventory.
- [[03 Implementation Status]] — implemented, verified, planned, and blocked work.
- [[04 Decisions]] — architectural decisions and their consequences.
- [[05 Maintenance]] — how to keep this vault current and safe.
- [[06 Deployment]] — VPS topology, environment variable names, and deployment gates.
- [[07 Data and Permissions]] — collections, roles, and current access rules.
- [[09 Git and Background Work]] — checkpoints, GitHub integration, and unattended-work boundaries.
- [[08 Roadmap]] — delivery phases and next work.
- [[Changes/2026-10-29]] — the initial implementation journal.
- [[File Updates]] — generated file changes since the previous inventory.
- [[Source Inventory]] — source-file hashes and paths for documentation drift checks.

## Canonical documents

The detailed approved plan lives at `docs/CRM-CMS-APPWRITE-IMPLEMENTATION-PLAN.md` in the repository root. Operational instructions live at `deploy/CRM-DEPLOYMENT.md`. Paths in notes are relative to the repository root unless specified otherwise. This vault supplements those documents rather than copying the full specification.

## Privacy boundary

No API keys, passwords, session tokens, `.env` contents, applicant information, or raw Ghost export settings belong here. Store names and purposes of configuration variables only. Record public hostnames and infrastructure verification results without secret-bearing output.

## Branch naming

The user requests project-specific branch names without the `codex/` prefix. The CRM development branch is `crm-workspace`, the focused migration release candidate is `espo-compat`, and the local mobile branch is `mobile-staff`. Preserve historical notes as history. [[09 Git and Background Work]]
