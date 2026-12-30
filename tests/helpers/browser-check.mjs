// The private preview serves real server-rendered markup. Its controls are only
// safe to exercise after React has attached handlers and initialized the menu.
export async function waitForWorkspace(page) {
  await page.locator('.crm-shell[data-workspace-ready="true"]').waitFor();
}

// The checks use synthetic pages. Keep the public failure annotation independent
// of response bodies, URL parameters, form inputs, traces and local paths.
export function browserFailure(suite, error, stage) {
  const file = suite === "ceo-dashboard" ? "check-ceo-dashboard.mjs" :
    suite === "marketing-spend" ? "check-marketing-spend.mjs" :
    suite === "studio-review" ? "check-studio-review.mjs" :
    suite === "settings-review" ? "check-settings-review.mjs" :
    suite === "leads" ? "check-lead-continuity.mjs" :
    suite === "tasks" ? "check-task-return.mjs" :
    suite === "inbox" ? "check-reminder-inbox.mjs" :
    suite === "cases" ? "check-cases.mjs" :
    suite === "cohort-readiness" ? "check-cohort-readiness.mjs" :
    suite === "workload-return" ? "check-workload-return.mjs" :
    suite === "operational-reports" ? "check-operational-reports.mjs" :
    suite === "consultations" ? "check-consultations.mjs" :
    suite === "appointments" ? "check-appointments.mjs" : "check-staff-layout.mjs";
  const frame = String(error?.stack || "").split("\n").find((line) =>
    /^\s*at /.test(line) && line.includes("/scripts/" + file + ":")
  );
  const line = frame?.match(/:(\d+):\d+\)?$/)?.[1];
  const kind = error?.name === "TimeoutError" ? "timeout" :
    error?.name === "AssertionError" ? "assertion failed" : "check failed";
  const step = Number.isSafeInteger(stage) && stage > 0 ? " at step " + stage : "";
  return "::error file=scripts/" + file + (line ? ",line=" + line : "") +
    "::CRM preview " + kind + step + ". See the indicated test in this revision.";
}

export function failBrowserCheck(suite, error, stage) {
  if (process.env.GITHUB_ACTIONS === "true") {
    console.error(browserFailure(suite, error, stage));
    throw new Error("The CRM preview did not pass. See the check annotation.");
  }
  throw error;
}
