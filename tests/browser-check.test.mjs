import test from "node:test";
import assert from "node:assert/strict";
import { browserFailure, failBrowserCheck } from "./helpers/browser-check.mjs";

test("a hosted browser failure links to the test without raw browser or form content", () => {
  const error = {
    name: "TimeoutError",
    stack: [
      "TimeoutError: forbidden-output\n::error::extra-command",
      "    at waitForWorkspace (file:///local/tests/helpers/browser-check.mjs:4:60)",
      "    at async file:///local/scripts/check-lead-continuity.mjs:283:17",
    ].join("\n"),
  };
  const annotation = browserFailure("leads", error);
  assert.match(annotation, /^::error file=scripts\/check-lead-continuity\.mjs,line=283::CRM preview timeout/);
  assert.doesNotMatch(annotation, /forbidden-output|extra-command|local|\n/);
  assert.match(browserFailure("layout", new Error("hidden"), 7), /check-staff-layout\.mjs::CRM preview check failed at step 7/);
  assert.doesNotMatch(browserFailure("layout", { name: "::warning::unsafe" }, "unsafe"), /unsafe/);
});

test("emitting a check annotation still fails the job and preserves full errors locally", (t) => {
  const prior = process.env.GITHUB_ACTIONS;
  const log = t.mock.method(console, "error", () => {});
  const failure = new Error("private browser output");
  try {
    process.env.GITHUB_ACTIONS = "true";
    assert.throws(() => failBrowserCheck("layout", failure, 4), /preview did not pass/);
    assert.equal(log.mock.callCount(), 1);
    assert.doesNotMatch(log.mock.calls[0].arguments.join(" "), /private browser output/);
    delete process.env.GITHUB_ACTIONS;
    assert.throws(() => failBrowserCheck("leads", failure), (err) => err === failure);
    assert.equal(log.mock.callCount(), 1);
  } finally {
    if (prior === undefined) delete process.env.GITHUB_ACTIONS;
    else process.env.GITHUB_ACTIONS = prior;
  }
});
