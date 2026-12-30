import { listDocuments, query } from "~/lib/appwrite.server";
import { espoLeadId } from "../../scripts/espo-lead-plan.mjs";
import {
  canAccessLead,
  canManage,
  closureStages,
  isRestrictedManager,
  stageLabel,
  stages,
  type Lead,
  type Staff,
} from "./domain";
import { espoReview } from "./enquiry-profile";
import { withOpenTasks, type TaskDate } from "./lead-task-dates.server";

type Base = Pick<Lead, "$id" | "owner" | "stage" | "version" | "nextFollowUp">;
type Private = Base & Pick<Lead, "details" | "duplicateOf">;
export type ResponseCoverage = {
  responses?: { current: number; earlier: number; undated: boolean } | { unavailable: true };
};
const unavailable = { unavailable: true } as const;

// One private lookup only for the stable IDs assigned by the importer. Never add
// details to the ordinary list query, tag scans, reports or bulk action context.
async function responseCounts<T extends Base>(staff: Staff, page: { documents: T[]; total: number }) {
  const counts = new Map<string, { current: number; earlier: number; active: boolean } | null>();
  if (staff.revocationPending || isRestrictedManager(staff) || page.documents.length > 25) return counts;
  const visible = new Map(
    page.documents
      .filter((row) => /^es[0-9a-f]{34}$/.test(row.$id) && canAccessLead(staff, row))
      .map((row) => [row.$id, row]),
  );
  if (!visible.size) return counts;
  try {
    const result = await listDocuments<Private>("leads", [
      query("select", undefined, [
        "$id",
        "owner",
        "version",
        "stage",
        "nextFollowUp",
        "duplicateOf",
        "details",
      ]),
      query("equal", "$id", [...visible.keys()]),
      ...(!canManage(staff) ? [query("equal", "owner", [staff.$id])] : []),
      query("limit", undefined, [visible.size]),
    ]);
    if (result.total !== result.documents.length || result.total > visible.size)
      throw Error("Incomplete page");
    const seen = new Set<string>();
    for (const row of result.documents) {
      const original = visible.get(row.$id);
      if (!original || seen.has(row.$id)) throw Error("Unverified page");
      seen.add(row.$id);
      if (!canAccessLead(staff, row) || row.owner !== original.owner) continue;
      if (
        !Number.isSafeInteger(row.version) ||
        row.version < 1 ||
        row.version !== original.version ||
        row.stage !== original.stage ||
        row.nextFollowUp !== original.nextFollowUp
      ) {
        counts.set(row.$id, null);
        continue;
      }
      try {
        const claim = JSON.parse(row.details).espo;
        if (claim?.system === "direct-lead-sheet-v1") continue;
        if (claim?.kind !== "espo-lead-v1" || espoLeadId(claim.system, claim.id) !== row.$id)
          throw Error("Unverified source");
        const summary = espoReview(row.details);
        if (summary.unavailable || !summary.fields.length) throw Error("Incomplete source");
        const current = summary.followUps.length;
        const earlier = summary.previous.length;
        if (current || earlier)
          counts.set(row.$id, {
            current,
            earlier,
            active: Boolean(
              current &&
              row.owner &&
              !row.duplicateOf &&
              stages.some((stage) => stage === row.stage) &&
              !closureStages.some((stage) => stage === row.stage) &&
              !["Converted", "Disqualified", "Not Interested"].includes(stageLabel(row.stage)),
            ),
          });
      } catch {
        counts.set(row.$id, null);
      }
    }
  } catch {
    counts.clear();
    for (const id of visible.keys()) counts.set(id, null);
  }
  return counts;
}

export async function withFollowUpCoverage<T extends Base>(
  staff: Staff,
  page: { documents: T[]; total: number },
): Promise<{ documents: (T & TaskDate & ResponseCoverage)[]; total: number }> {
  const [result, counts] = await Promise.all([withOpenTasks(staff, page), responseCounts(staff, page)]);
  if (!counts.size) return result;
  return {
    ...result,
    documents: result.documents.map((row) => {
      const summary = counts.get(row.$id);
      if (summary === undefined) return row;
      const responses = summary
        ? {
            current: summary.current,
            earlier: summary.earlier,
            undated: summary.active && !row.openTaskDueAt && !row.nextFollowUp && !row.checkTasks,
          }
        : unavailable;
      return { ...row, responses };
    }),
  };
}
