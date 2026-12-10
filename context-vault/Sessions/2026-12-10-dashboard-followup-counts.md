# Dashboard follow-up count bounds

Web overview now retains the existing scoped first-page `hasMore` signal, and labels open and overdue counts as lower bounds when further tasks exist. Native Today similarly labels an overdue lower bound and warns when an older server does not provide page completeness. This does not query or claim a full exact total; results remain a changing view and current-scope filtering still applies.

Synthetic web rendered and authenticated route checks passed; native typecheck/lint passed and native commit `b060f5b` is local only. Real browser/device and deployment acceptance remain pending. No schema, worker or target changes.
