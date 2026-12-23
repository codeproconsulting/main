import { createHash } from "node:crypto";
import { firstContactDelayMinutes } from "./first-contact.server";
import {
  AppwriteError,
  createDocument,
  getDocument,
  updateDocument,
} from "~/lib/appwrite.server";
import {
  emptyEducationProfile,
  type EducationProfile,
} from "./education-profile";
import {
  readEntry,
  entryActor,
  optionalLead,
  sameEntry,
  requireCurrentReview,
  type EntryApproval,
} from "./manual-review.server";
import {
  allow,
  definitiveWriteRejection,
  serialized,
  staffAccessLock,
  UnconfirmedMutation,
} from "./crm.server";
import {
  canManage,
  type Activity,
  type Lead,
  type Staff,
  type Task,
} from "./domain";

// The profile shares the lead ID. A later deliberate education edit must never
// be replaced by a retried lead submission, even after an interrupted response.
async function seedIntake(id: string, intake: string, country: string) {
  const data = {
    ...emptyEducationProfile(),
    targetCountries: country,
    intake,
    leadId: id,
    version: 1,
  };
  try {
    await createDocument("education_profiles", data, id);
  } catch (error) {
    const row = await getDocument<
      EducationProfile & { leadId: string; version: number }
    >("education_profiles", id).catch(() => null);
    if (
      row &&
      row.leadId === id &&
      row.version === 1 &&
      row.intake === intake &&
      row.targetCountries === country
    )
      return;
    if (row || definitiveWriteRejection(error))
      throw new Response(
        "Enquiry exists. Its education profile needs review before the original submission can be confirmed.",
        { status: 503 },
      );
    throw new UnconfirmedMutation(
      "Manual enquiry intake needs reconciliation.",
    );
  }
}

export async function createManualLead(
  staff: Staff,
  form: FormData,
  approval?: EntryApproval,
) {
  const entry = readEntry(staff, form);
  const {
    id,
    name,
    email,
    phone,
    normalizedPhone,
    service,
    country,
    notes,
    intake,
    details,
  } = entry;
  if (intake && !approval)
    throw new Response("Review the enquiry before adding an intake.", {
      status: 400,
    });
  return serialized(`lead:${id}`, () =>
    serialized(staffAccessLock, async () => {
      const actor = await entryActor(staff, entry);
      const complete = async (initialDue?: string, separate?: boolean) => {
        if (intake) await seedIntake(id, intake, country);
        const data = {
          event: "Manual lead created",
          details: JSON.stringify({
            state: "completed",
            ...(initialDue ? { initialDue } : {}),
            ...(intake ? { intakeRecorded: true } : {}),
            ...(separate !== undefined
              ? { contactReviewed: true, separate }
              : {}),
          }),
        };
        try {
          await updateDocument("activities", id, data);
        } catch (error) {
          const current = await getDocument<Activity>("activities", id).catch(
            () => null,
          );
          if (
            current?.actor === actor.$id &&
            current.entityId === id &&
            current.event === data.event &&
            current.details === data.details
          )
            return;
          if (definitiveWriteRejection(error))
            throw new Response(
              "Enquiry exists. Retry the same submission to confirm its activity.",
              { status: 503 },
            );
          throw new UnconfirmedMutation(
            "Manual enquiry audit needs reconciliation.",
          );
        }
      };
      const existing = await optionalLead(id);
      if (existing) {
        sameEntry(actor, existing, entry);
        const journal = await getDocument<Activity>("activities", id).catch(
          (error) => {
            if (error instanceof AppwriteError && error.status === 404)
              return null;
            throw error;
          },
        );
        if (
          !journal ||
          journal.actor !== actor.$id ||
          journal.entityId !== id ||
          journal.entityType !== "lead"
        )
          throw new Response(
            "Check the original enquiry activity before continuing.",
            { status: 409 },
          );
        if (journal.event === "Manual lead created") return existing;
        if (journal.event !== "Manual lead creation requested")
          throw new Response(
            "Check the original enquiry activity before continuing.",
            { status: 409 },
          );
        let saved: { initialDue?: unknown; separate?: boolean };
        try {
          saved = JSON.parse(journal.details);
        } catch {
          throw new UnconfirmedMutation(
            "Manual enquiry intent needs reconciliation.",
          );
        }
        if (saved.initialDue !== undefined) {
          const taskId = createHash("sha256")
            .update(`manual-initial-follow-up:${id}`)
            .digest("hex")
            .slice(0, 36);
          const task = await getDocument<Task>("tasks", taskId).catch(
            () => null,
          );
          if (
            typeof saved.initialDue !== "string" ||
            !task ||
            task.leadId !== id ||
            task.owner !== existing.owner ||
            task.dueAt !== saved.initialDue ||
            task.title !== "Initial enquiry follow-up"
          )
            throw new UnconfirmedMutation(
              "Manual enquiry and initial follow-up need reconciliation.",
            );
        }
        await complete(saved.initialDue, saved.separate);
        return existing;
      }
      const separate = approval
        ? await requireCurrentReview(actor, entry, approval)
        : undefined;
      const owner = canManage(actor) ? "" : actor.$id;
      const policy =
        process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED === "true" &&
        Boolean(owner);
      const fingerprint = createHash("sha256")
        .update(
          JSON.stringify([
            name,
            email,
            phone,
            service,
            country,
            notes,
            owner,
            ...(intake ? [intake] : []),
          ]),
        )
        .digest("hex");
      let initialDue = policy
        ? new Date(
            Date.now() + firstContactDelayMinutes() * 60000,
          ).toISOString()
        : "";
      try {
        await createDocument(
          "activities",
          {
            actor: actor.$id,
            entityId: id,
            entityType: "lead",
            event: "Manual lead creation requested",
            details: JSON.stringify({
              state: "pending",
              fingerprint,
              ...(policy ? { initialDue } : {}),
              ...(separate !== undefined ? { separate } : {}),
            }),
          },
          id,
        );
      } catch (error) {
        if (!(error instanceof AppwriteError && error.status === 409)) {
          if (policy && !definitiveWriteRejection(error))
            throw new UnconfirmedMutation(
              "Manual enquiry intent needs reconciliation.",
            );
          throw error;
        }
        const pending = await getDocument<Activity>("activities", id);
        allow(
          pending.actor === actor.$id &&
            pending.entityId === id &&
            pending.entityType === "lead" &&
            pending.event === "Manual lead creation requested",
        );
        let saved: { initialDue?: unknown; fingerprint?: unknown };
        try {
          saved = JSON.parse(pending.details);
        } catch {
          throw new UnconfirmedMutation(
            "Manual enquiry intent needs reconciliation.",
          );
        }
        if (
          saved.fingerprint !== undefined &&
          saved.fingerprint !== fingerprint
        )
          throw new Response(
            "This form already requested different enquiry details. Use the original form or ask an administrator.",
            { status: 409 },
          );
        if (policy) {
          if (
            typeof saved.initialDue !== "string" ||
            !Number.isFinite(Date.parse(saved.initialDue)) ||
            typeof saved.fingerprint !== "string"
          )
            throw new UnconfirmedMutation(
              "Manual enquiry follow-up needs reconciliation.",
            );
          initialDue = saved.initialDue;
        } else if (saved.initialDue !== undefined)
          throw new UnconfirmedMutation(
            "Manual enquiry policy changed; its pending follow-up needs reconciliation.",
          );
      }
      if (policy) {
        const { createAssignmentNextAction } =
          await import("./next-action.server");
        const taskId = createHash("sha256")
          .update(`manual-initial-follow-up:${id}`)
          .digest("hex")
          .slice(0, 36);
        await createAssignmentNextAction({
          $id: taskId,
          leadId: id,
          owner,
          title: "Initial enquiry follow-up",
          dueAt: initialDue,
          status: "Open",
          outcome: "",
          version: 1,
        });
      }
      const payload = {
        name,
        email,
        phone,
        phoneKey: normalizedPhone,
        emailKey: email,
        service,
        country,
        source: "Manual entry",
        stage: "New",
        owner,
        ...(process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED === "true" && owner
          ? { assignedAt: new Date().toISOString() }
          : {}),
        priority: "Normal",
        nextFollowUp: initialDue,
        details,
        version: 1,
        ...(process.env.ENABLE_FIRST_CONTACT_TASKS === "true"
          ? { firstContactState: policy ? "skipped" : "pending" }
          : {}),
      };
      let lead;
      try {
        lead = await createDocument("leads", payload, id);
      } catch (error) {
        const current = await optionalLead(id).catch(() => null);
        if (
          current &&
          Object.entries(payload).every(
            ([key, value]) => current[key as keyof typeof payload] === value,
          )
        ) {
          lead = current;
        } else {
          if (!policy && definitiveWriteRejection(error)) throw error;
          throw new UnconfirmedMutation(
            "The lead creation outcome is uncertain. Ask an administrator to reconcile it before retrying.",
          );
        }
      }
      await complete(initialDue, separate);
      return lead;
    }),
  );
}
