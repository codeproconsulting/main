# Ghost featured migration

New imports preserve explicit Ghost boolean or numeric 0/1 featured flags in Appwrite post metadata and report them during dry runs. The private source payload and its checksum retain their prior format, and retries skip existing posts rather than overwrite staff edits. Unknown values remain unset.

Synthetic import/retry and public rendering checks pass. Existing imported posts are not reconciled automatically; their source flags and editorial changes need review. Global featured placement across paginated results, target acceptance and public provider cutover remain open. [[../Feature Ledger]]

The read-only comparison command now classifies existing source/target discrepancies and writes a private local report. It flags later post versions, ambiguous identities and malformed metadata, without changing Appwrite. Synthetic command and comparison tests pass. Actual target comparison and reviewed reconciliation remain pending.

Appwrite blog listings now optionally order featured articles first across pages; immigration also has pagination. The separately gated scan covers at most 10,000 published articles and detects some mid-scan changes, but ordering can still shift across separate requests and requires target compatibility/load testing. Recent feeds, sitemaps and Ghost ordering remain chronological. Synthetic tests cover cross-page placement, private exclusion and scan failures.

On 9 December a read-only comparison against the configured Appwrite target returned 30 source posts with unset target featured metadata; all 30 source flags are false, and all 30 target versions were reported as unedited version 1. The private report remains local. The wrapper command ended with a shell-variable error after the comparison; the generated JSON was independently parsed and its read-only result verified. No posts were changed, and this does not establish full migration, public route, media or cutover acceptance.

The private read-only comparison now includes the validated target article ID and positive version for unique, valid matches. This allows an editor to locate the target and identify stale review evidence; it does not apply changes. Four synthetic comparison/import tests pass. A supervised reconciliation workflow and target acceptance remain pending.
