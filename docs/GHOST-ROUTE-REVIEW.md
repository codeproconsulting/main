# Ghost route review before migration

Ghost remains the public provider. The validator described here is an offline consistency check; it does not verify that a URL was historically served, create redirects, import content, change DNS, deploy, or approve cutover.

Use the ignored local `migration-reports/ghost-import.json` produced by a reviewed import dry run as the plan. Keep the original export and the route review file private; store the review file outside the repository or inside the ignored `migration-reports/` directory. Never put credentials, Ghost settings, access-log entries containing visitor data, or customer information in the manifest, repository, or evidence references. Record a short non-sensitive reference to a separately retained review instead.

Create a separate private JSON file with a `routes` array. Each entry references the exact `id` from the plan's `posts` or `pages` list. Every post and page needs at least one decision, including an explicit decision for untagged content and the exported page. Multiple historic routes can point to the same destination for one item. Example values below are synthetic and are not proposed production routes:

```json
{
  "routes": [
    {
      "contentId": "synthetic-post",
      "action": "redirect",
      "from": "https://example.invalid/old-article",
      "to": "https://example.invalid/education/blog/article",
      "evidenceType": "live-route",
      "evidenceRef": "Synthetic review record"
    },
    {
      "contentId": "synthetic-page",
      "action": "exclude",
      "reason": "Synthetic editorial decision",
      "evidenceType": "operator-confirmation",
      "evidenceRef": "Synthetic review record"
    }
  ]
}
```

Use `keep` when source and destination are identical, `redirect` when they differ, or `exclude` for an explicit visibility decision; exclusions need a reason and no URLs. Evidence types are `live-route`, `access-logs`, and `operator-confirmation`. Sources and destinations must be canonical HTTPS URLs without credentials, query strings or fragments. The validator rejects ambiguous encoded path characters, duplicate sources, conflicting destinations, shared destinations across items, and redirect chains or loops. It does not establish whether case variants, host aliases, proxy rewrites, encoded paths, or external redirects have equivalent behavior; review these separately against the actual production configuration.

Run from the repository root, substituting the path to the private review file:

```sh
node scripts/validate-ghost-routes.mjs migration-reports/ghost-import.json /private/path/reviewed-routes.json
```

The output contains counts and generic validation errors, not route URLs or evidence references. A successful result means only that the supplied decisions are internally consistent and cover the plan. Verify the evidence independently, check actual historical traffic and routes, review media and rights, decide untagged visibility and the exported page, reconcile publication states, test the Appwrite-backed public pages and redirects in staging, and rehearse rollback before any separate cutover decision. Do not deactivate Ghost while any of those gates remain open.

The current import dry-run inventory records both `feature` and sanitized `inline` image references in its private `images` list. Review each reference's availability, reuse rights and intended destination separately. The list is not a complete media migration: it does not validate remote files, download assets, establish rights, enumerate every possible linked resource, or establish visual equivalence. Preserve earlier apply reports when creating a fresh dry run; the import script normally writes `migration-reports/ghost-import.json` in its working directory.

For a limited availability check, an operator may explicitly allowlist each reviewed HTTPS image hostname and run the read-only HEAD checker, using private paths and a new output filename:

```sh
node scripts/check-ghost-media.mjs /private/path/import-plan.json /private/path/new-media-check.json media.example.invalid
```

The hostname above is synthetic; choose actual hosts only after reviewing the private plan. The checker limits concurrency and time, pins a resolved public IPv4 address, sends no CRM credentials, does not follow redirects, and emits counts and per-reference indexes rather than URLs. A successful image content-type header does not inspect bytes, prove rights, validate file size, guarantee future availability, or establish that redirects and browser rendering work. Some services reject HEAD requests. Signed or query-bearing references may expire; protect the plan and never paste its URLs or tokens into logs or documentation. The checker does not migrate or download media.

For a bounded byte-signature review, add `--signature` to the same command with a different new output file. This performs a GET, streams at most 10 MiB per image without saving the image, and records size and SHA-256 only for matching JPEG, PNG, GIF, WebP or AVIF signatures. Other types, encoded responses, oversized files, mismatched signatures, errors and redirects are reported separately. A signature match is not a full decode, malware scan, reuse-rights determination, visual check or guarantee that a signed URL will remain valid. This mode still does not upload or migrate media.

Fresh dry-run plans also include candidate links from sanitized article HTML that resolve to the configured Ghost origin, or root-relative links when that origin is unavailable. The private `links` list strips query strings and fragments from targets and records only their presence; those details need separate careful review. Anchor-only links are excluded. The route validator summarizes candidate targets that match the supplied manifest and those still needing review, without printing URLs. An unmatched target may be a valid non-blog page; a match does not prove a redirect or destination works. Links in unsupported HTML, relative paths, scripts, metadata, or other hosts are not comprehensively inventoried. Review them separately before cutover.

To check current responses for reviewed candidate hosts, the optional read-only link checker uses HEAD requests and the same explicit hostname allowlist, public IPv4 pinning, timeouts and no-redirect policy as the media checker:

```sh
node scripts/check-ghost-links.mjs /private/path/import-plan.json /private/path/new-link-check.json site.example.invalid
```

The hostname is synthetic. The checker deduplicates targets, skips links whose original query, fragment or origin was omitted, and stores status categories and private-plan indexes rather than URLs. Add `--get` with a separate output file to issue bounded-header GET requests when a server handles HEAD differently; response bodies are not retained and redirects are not followed. A present-day response is not proof of a historical route, redirect destination, rendered page or public migration readiness. Review failures and redirects against the actual routing configuration and retained evidence.

New link-check reports bind their indexes to the exact candidate inventory using a digest. To create a private follow-up report for non-success responses, run:

```sh
node scripts/review-ghost-link-issues.mjs /private/path/import-plan.json /private/path/link-check.json /private/path/new-issue-review.json
```

The issue report contains indexes into the plan's `links` array and the combined `posts` followed by `pages` arrays, plus any exact planned-path matches. The command refuses a different or older unbound inventory and does not print the paths. The digest prevents accidental use of a stale inventory; it does not authenticate a report or prove a route. An exact path match is only a review hint, not permission to create a redirect. Review source articles and route evidence privately, and decide the correct destination before changing content or routing.
