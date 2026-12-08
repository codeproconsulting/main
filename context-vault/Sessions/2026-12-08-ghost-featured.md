# Ghost featured migration

New imports preserve explicit Ghost boolean or numeric 0/1 featured flags in Appwrite post metadata and report them during dry runs. The private source payload and its checksum retain their prior format, and retries skip existing posts rather than overwrite staff edits. Unknown values remain unset.

Synthetic import/retry and public rendering checks pass. Existing imported posts are not reconciled automatically; their source flags and editorial changes need review. Global featured placement across paginated results, target acceptance and public provider cutover remain open. [[../Feature Ledger]]

The read-only comparison command now classifies existing source/target discrepancies and writes a private local report. It flags later post versions, ambiguous identities and malformed metadata, without changing Appwrite. Synthetic command and comparison tests pass. Actual target comparison and reviewed reconciliation remain pending.
