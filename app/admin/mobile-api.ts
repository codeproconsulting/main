import {readEspoStatus,readEspoCatchup} from './espo-status.server';
import {activeCaseStages,caseList} from './case-list.server';
import {confirmAccess} from './work-access.server';
import { staffRelease } from "./staff-release.server";
import {officeToday} from "./office-date";
import {documentEmail,documentEmailEnabled} from './document-email.server';
import {acknowledgePaymentReview,createPaymentReference,inspectPaymentChange,pendingPaymentWork,listPaymentReferences,paymentReferenceHistory,paymentStatuses,updatePaymentReferenceStatus} from './payment-reference.server';
import {followUpOwners} from "./follow-up-owners.server";
import {parseTaskDueFilter,parseTaskClassification,parseTaskOwner} from "./task-due-filter";
import {inspectHandoff,pendingHandoffs} from './handoff-inspection.server';
import {documentExpiryReview} from "./document-expiry-review.server";
import {documentReadiness,exportDocumentReadiness} from './document-readiness.server';
import {applicationCohorts,exportApplicationCohorts} from './application-cohorts.server';
import {single as reportParam} from './enquiry-report-navigation';
import {requestedVersion,selectedMonths} from './report-period.server';
import {cohortConversionReport,exportCohortConversion} from './reports.server';
import {stageAgeReport} from './stage-age.server';
import {csvReviewRequest,csvProgress,csvDiscovery,inspectStageIntent,recoverStageIntent,inspectDeletion,recoverDeletion,requestCsvExecution,reconcileCsvJob,deleteCsvJob,inspectCsvRecovery,retireCsvJob,inspectCsvRetention,recoverCsvRetention} from './csv-review.server';
import {routingStaff,saveRoutingSpecialties} from './lead-routing.server';
import {parseRoutingSpecialties} from './routing-specialties';
import {bulkUpdateLeads} from './bulk-leads.server';
import {changeReminder,enquiryReminderSummary,readReminder,reminderAccess,reminderQueue} from "./enquiry-reminders.server";
import {canEditReminder} from "./enquiry-reminder";
import {taskTotals} from "./task-totals.server";
import {mobileLeadQuery, displayLeadPage,readLeadPage} from "./lead-page.server";
import { taskEnquiries, type TaskEnquiries } from "./task-enquiries.server";
import type {TaskDate} from "./lead-task-dates.server";
import {withFollowUpCoverage, type ResponseCoverage} from "./response-coverage.server";
import {counselorAvailability,saveCounselorAvailability,leadCounselorAvailability,counselorLeave,saveCounselorLeave,counselorAvailabilityOverrideAvailable} from './counselor-availability.server';
import {linkDocumentVersions} from './document-versions.server';
import {documentRequestHistory,recordDocumentRequest} from './document-requests.server';
import {communicationReview} from './communication-review.server';
import {staffTimezone,saveStaffTimezone} from './staff-timezone.server';
import {digestPreference,saveDigestPreference} from './digest-preference.server';
import {unreadReminderSummary} from "./notifications.server";
import {overdueDigestPreview} from './overdue-digest.server';
import {repairNextActionTask} from './next-action.server';
import {nextActionReviewPage,readNextAction,saveNextActionException} from './next-action.server';
import {inactivityPolicy,inactivityHealth,saveInactivityPolicy,inactivityTaskContext} from './inactivity-review.server';
import {applicationChecklist,applyApplicationChecklist,createDocumentFollowUp,checklistTemplates,saveChecklistTemplate} from './case-checklists.server';
import {partners,savePartner} from './partners.server';
import {messageFieldsEnabled,messageTemplates,messageTemplatesForLead,prepareMessageHandoff,saveMessageTemplate} from './message-templates.server';
import {appointmentCalendarFile} from './appointment-calendar.server';
import {applyOfflineFollowUp} from "./offline-follow-up.server";
import {leadTeamFilterOptions} from "./lead-team-filter.server";
import {bulkCreateFollowUps} from "./bulk-follow-ups.server";
import {collaborationOptions,addHandoffNote} from "./lead-collaboration.server";
import {immigrationProfileFor,saveImmigrationProfile,previewDuplicateImmigration,copyDuplicateImmigration} from "./immigration-profile.server";
import {qualificationFor,saveQualification} from "./lead-qualification.server";
import {leadTagsFor,changeLeadTag,bulkChangeLeadTags,previewDuplicateTags,copyDuplicateTags} from "./lead-tags.server";
import {educationProfileFor,saveEducationProfile,previewDuplicateEducation,copyDuplicateEducation} from "./education-profile.server";
import {communicationFor,saveCommunication} from "./communication-preferences.server";
import {customFieldsFor,setCustomFieldValue,listCustomDefinitions,createCustomDefinition,editCustomDefinition,setCustomFieldActive} from "./custom-fields.server";
import {editorialDesk} from "./editorial-desk.server";
import {bulkArchiveArticles} from "./article-bulk-archive.server";
import {readArticleRecovery,discardArticleRecovery,saveArticleRecoveryBody,saveArticleRecoveryMetadata,saveVisualArticleRecovery,readVisualArticleRecovery} from "./article-recovery.server";
import {contactChannels,contactOutcomes} from "./contact-attempt";
import {mobileArticle,mobileArticles,mobileArticleCanonical,mobileArticleFeatured,mobileArticleImageDetails,mobileArticleSocial,mobileArticleTags,mobileBodySource,mobileMediaLibrary,mobileMediaPreview,mobilePublicMedia,mobileRevision,mobileRevisions,mobileVisualBlocks} from "./mobile-content.server";
import {mobileArticleBlocks} from "./mobile-article-blocks.server";
import type {VisualStructureOperation} from "./mobile-visual-blocks.server";
import {mediaForm,setMobileMediaVisibility,uploadMobileMedia} from "./media.server";
import {requestEditorialReview,previewMobileVisual,appendMobileContent,createMobilePost,duplicatePost,restoreMobilePost,safeArticle,setMobileCover,updateMobileBody,updateMobileMetadata,updateMobilePublication,updateMobileVisualBlocks,updateArticleCanonical,updateArticleFeatured,updateArticleImageDetails,updateArticleSocial,updateArticleTags,type MobileAppendInput,type MobileBodyInput,type MobileCreateInput,type MobileMetadataInput,type MobilePublicationInput} from "./content.server";
import {recordContactAttempt} from "./contact-attempt.server";
import {lostReasonReport,exportLostReasons,agedEnquiries,enquiryAge,exportIntake,exportLeads,operationalReport,taskDeadlineEntries,taskDeadlineReport,workloadEnquiries,workloadReport} from "./reports.server";
import {noFirstContactStage} from "./domain";
import {firstResponseSettings,saveFirstResponsePolicy} from "./first-response-settings.server";
import {boundedUploadForm} from "./storage.server";
import {closedCaseStages} from "./reminder-policy";
import {caseReminderSettings,saveCaseReminders} from "./case-reminders.server";
import {delegateTask,taskContactContext,taskDelegationOptions} from "./task-delegation.server";
import {taskTypes} from "./domain";
import {saveTaskEscalation,taskEscalationSettings} from "./task-escalation.server";
import {leadViews,changeLeadView,describeViews,viewNamesEnabled,viewQueryFor} from "./lead-views.server";
import {createManualLead} from "./manual-leads.server";
import {manualEntryRequest} from "./manual-enquiry.server";
import {entryOptions} from "./manual-review.server";
import {leadServices} from "~/lib/lead-contact";
import {enquiryFields, espoReview, leadSheetFields} from "./enquiry-profile";
import { documentChecklist,documentCategories,documentLimit,documentStatuses,documentState,expiryDay } from "./document-domain";
import { documentsFor,reviewClientDocument,uploadClientDocument,downloadClientDocument } from "./documents.server";
import { findOlderUnread, noticesFor, readNotice } from "./notifications.server";
import { bookAppointment } from "./appointment-booking.server";
import {loadCaseTracking,saveCaseTracking,teamCasesForTracking} from './case-tracking.server';
import {caseFollowUps,teamCaseFollowUp} from './case-followups.server';
import {appointmentWeekToday,personalAppointmentWeek,teamAppointmentWeek,teamAppointmentDetail} from './appointment-week.server';
import {appointmentList} from './appointment-list.server';
import {saveAppointmentAttendees} from './appointment-attendees.server';
import {saveAppointmentNotes} from './appointment-notes.server';
import {appointmentServiceType,saveAppointmentServiceType} from './appointment-service-type.server';
import {parseStoredAppointmentAttendees} from './appointment-attendees';
import { leadAppointmentPage,reconcileAppointmentAssignment,appointmentFor, saveAppointment, type Appointment, caseFor, caseWithEnquiry, caseDeadlineFilters, matchesCaseDeadline, caseDetailFields, saveCase, updateCaseProgress, scopedRecords, type CaseRecord } from "./operations.server";
import { createCipheriv, createDecipheriv, randomBytes, randomUUID, scryptSync } from "node:crypto";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { appwrite, AppwriteError, configurationIssues, query } from "~/lib/appwrite.server";
import { openStaffSession, staffForSession } from "./auth.server";
import { boundedBody } from "~/lib/request-body.server";
import {executiveReport} from './executive.server';
import {emailDeliveryOverview} from './email-delivery.server';
import {changeFunding,officeLedger,fundingEnabled} from './office-ledger.server';
import { readMarketing, saveMarketing, exportMarketing } from './marketing.server';
import { marketingEnabled, officeCurrency, canUseFinance, expenseYear, exportExpenseYear, exportExpenses, expensePaymentMethods, expenseCategories, expenseMonth, recordExpense, inspectExpenseSubmission, voidExpense, saveOfficeBudget } from "./finance.server";
import {allow,previewDuplicate, resolveDuplicate, moveDuplicateTask, reconcileDuplicateStage, reconcileDuplicatePriority, reconcileDuplicateFollowUp, moveDuplicateConsultation, moveDuplicateApplication, moveDuplicateAppointment, moveDuplicateDocument, repointDuplicateReference, recoverRecurringTask, linkedContactProfile, addNote, activityFor, activityHistoryPage, listStaff, createTask, changeTask, followUpFor, leadTaskPage,leadFor, leadsFor, queuePage, scopedQueue, taskPage, updateLead } from "./crm.server";
import {unassignedClaimQueue,claimEnquiry} from "./lead-claim.server";
import {noteHistory,correctNote} from "./note-revisions.server";
import {contactMasterEnabled,contactMasterFor,saveContactMaster} from "./contact-master.server";
import {nativeExpenseReceipt,attachExpenseReceipt,downloadExpenseReceipt,receiptLimit} from "./expense-receipts.server";

import { consultationReport, consultationSummary, exportConsultationSummary, personalConsultations, personalConsultationSummary, exportPersonalConsultationSummary, consultationStaff, consultationPage, consultationPageSize, leadConsultations, checkConsultation, recordConsultation } from "./consultations.server";

import { canUseCRM, canManage, canEditContent, caseStages, caseStagesFor, isRestrictedManager, closureStages, priorities, stages, stageChoices, editStageChoices, type Staff, type Lead, type Task } from "./domain";

const duplicateLinkedFlags = {consultation:"CRM_DUPLICATE_CONSULTATION_MOVE_ENABLED",application:"CRM_DUPLICATE_APPLICATION_MOVE_ENABLED",appointment:"CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED",document:"CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED",reference:"CRM_DUPLICATE_REFERENCE_MOVE_ENABLED"} as const;
type DuplicateLinkedKind = keyof typeof duplicateLinkedFlags;
function duplicateLinkedEnabled(kind: string): kind is DuplicateLinkedKind {return Object.hasOwn(duplicateLinkedFlags,kind)&&process.env.CRM_MOBILE_DUPLICATE_LINKED_MOVE_ENABLED==="true"&&process.env[duplicateLinkedFlags[kind as DuplicateLinkedKind]]==="true";}
const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
const reply = (body: unknown, status = 200) => Response.json(body, { headers, status });

let signingSecret = "";
let key: Buffer;
function tokenKey() {
  const secret = process.env.SESSION_SECRET!;
  if (secret !== signingSecret) {
    key = scryptSync(secret, "proconsulting-mobile-v1", 32);
    signingSecret = secret;
  }
  return key;
}

function issueToken(session: string, expiresAt: number) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", tokenKey(), iv);
  const content = Buffer.concat([cipher.update(JSON.stringify({ session, expiresAt })), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), content]).toString("base64url");
}

function sessionFrom(request: Request) {
  const token = request.headers.get("Authorization")?.match(/^Bearer ([A-Za-z0-9_-]{40,2048})$/)?.[1];
  if (token) {
    try {
      const bytes = Buffer.from(token, "base64url");
      const cipher = createDecipheriv("aes-256-gcm", tokenKey(), bytes.subarray(0, 12));
      cipher.setAuthTag(bytes.subarray(12, 28));
      const { session, expiresAt } = JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString());
      if (typeof session === "string" && Date.now() < expiresAt) return session;
    } catch {
      // A malformed or tampered token has the same response as an expired one.
    }
  }
  throw new Response(null, { status: 401 });
}

async function mobileRequest(request: Request, operation: () => Promise<Response>) {
  const url = new URL(request.url);
  const expected = process.env.DASHBOARD_URL;
  if ((expected && url.origin !== new URL(expected).origin) ||
      (process.env.NODE_ENV === "production" && (!expected || url.protocol !== "https:")) ||
      request.headers.has("Origin") || request.headers.has("Sec-Fetch-Site")) {
    return reply({ error: "Use the mobile app on the CRM host." }, 403);
  }
  if (configurationIssues().length) return reply({ error: "CRM service unavailable." }, 503);
  try {
    return await operation();
  } catch (error) {
    const status = error instanceof Response || error instanceof AppwriteError ? error.status : 503;
    if (status === 404 && error instanceof Response) return reply({ error: "Record not found." }, 404);
    if ([401, 404].includes(status)) return reply({ error: "Please sign in again." }, 401);
    if (status === 403) return reply({ error: "Your account does not have access." }, 403);
    if (error instanceof Response && [400, 409, 413, 422].includes(status)) return reply({ error: await error.text() }, status);
    if (status === 429) return reply({ error: "Too many attempts. Try again shortly." }, 429);
    return reply({ error: "CRM service unavailable. Try again shortly." }, 503);
  }
}

function reminderId(request: Request){
  const params=new URL(request.url).searchParams;
  if(params.size!==1||!params.has("id")) throw new Response("Select one enquiry.",{status:400});
  return recordId(request);
}
function recordId(request: Request, label = "lead") {
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id)) throw new Response(`Invalid ${label} ID.`, { status: 400 });
  return id;
}

async function schedulePage<T extends {leadId:string; owner:string}>(staff: Staff, request: Request, collection: "cases" | "appointments", page: number): Promise<{records:T[];hasMore:boolean;leadId?:string}> {
  const leadId = new URL(request.url).searchParams.get("leadId");
  if (leadId === null) return scopedRecords<T>(staff,collection,page);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(leadId)) {
    throw new Response("Invalid lead ID.",{status:400});
  }
  await leadFor(staff,leadId);
  const result = await scopedQueue<T>(staff,collection,
    [query("equal","leadId",[leadId]),query("orderDesc","$createdAt")],page);
  const current = await mobileStaff(request);
  await leadFor(current,leadId);
  const records = canManage(current) ? result.records : result.records.filter(record => record.owner === current.$id);
  return {...result,records,leadId};
}

function editableLead(lead: Lead,staff?:Staff) {
  const { $id: id, name, stage, priority, version } = lead;
  const {fields:original,followUps,previous,revision,unavailable} = espoReview(lead.details);
  const leadSheet = leadSheetFields(lead.details);
  const profile = {email:lead.email,phone:lead.phone,country:lead.country,service:lead.service,
    enquiry:[...enquiryFields(lead.details),...original],receivedAtLabel:original.length||unavailable?"Imported":"Received",
    ...(revision?{espoRevision:revision,previousFollowUps:previous}:{}),...(unavailable?{espoReviewRequired:true}:{}),
    ...(leadSheet?{leadSheet}:{}),importedFollowUps:followUps,source:lead.source,receivedAt:lead.$createdAt,nextFollowUp:lead.nextFollowUp,...(process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED==="true"&&lead.owner?{assignedAt:Number.isFinite(Date.parse(lead.assignedAt||""))?lead.assignedAt:""}:{})};
  return {...(staff&&reminderAccess(staff)&&!lead.duplicateOf&&closureStages.some(s=>s===lead.stage)?{reopenReminderAvailable:true}:{}),...(staff&&reminderAccess(staff)&&canEditReminder(lead)?{enquiryReminderAvailable:true}:{}),...(process.env.CRM_PAYMENT_REFERENCES_ENABLED==='true'&&process.env.CRM_MOBILE_PAYMENT_REFERENCES_ENABLED==='true'&&process.env.CRM_PAYMENT_REFERENCE_INSPECTION_ENABLED==='true'&&process.env.CRM_MOBILE_PAYMENT_REFERENCE_INSPECTION_ENABLED==='true'&&staff?.role==='owner'?{paymentInspectionAvailable:true}:{}),...(process.env.CRM_PAYMENT_REFERENCES_ENABLED==='true'&&process.env.CRM_MOBILE_PAYMENT_REFERENCES_ENABLED==='true'&&staff?.role==='owner'?{paymentReferencesAvailable:true}:{}),...(process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED==='true'&&process.env.CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED==='true'?{appointmentServiceTypes:leadServices}:{}),...(process.env.CRM_OFFLINE_APPOINTMENT_DRAFT_ENABLED==="true"&&process.env.CRM_MOBILE_OFFLINE_APPOINTMENT_DRAFT_ENABLED==="true"&&!lead.duplicateOf?{offlineAppointmentDraftAvailable:true}:{}),...(process.env.CRM_HANDOFF_INSPECTION_ENABLED==='true'&&process.env.CRM_MOBILE_HANDOFF_INSPECTION_ENABLED==='true'&&staff&&canManage(staff)?{handoffInspectionAvailable:true}:{}),...(process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_OVERRIDE_ENABLED==='true'&&staff&&counselorAvailabilityOverrideAvailable(staff)?{availabilityOverrideAvailable:true}:{}),...(process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED==='true'&&process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_ENABLED==='true'?{counselorAvailabilityAvailable:true}:{}),...(process.env.CRM_NEXT_ACTION_ENABLED==="true"&&process.env.CRM_MOBILE_NEXT_ACTION_ENABLED==="true"&&!lead.duplicateOf?{nextActionAvailable:true}:{}),...(process.env.CRM_PARTNER_DIRECTORY_ENABLED==="true"&&process.env.CRM_MOBILE_PARTNER_DIRECTORY_ENABLED==="true"&&!lead.duplicateOf?{partnerDirectoryAvailable:true}:{}),...(process.env.CRM_MESSAGE_TEMPLATES_ENABLED==="true"&&process.env.CRM_MOBILE_MESSAGE_TEMPLATES_ENABLED==="true"&&process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED==="true"&&!lead.duplicateOf?{messageTemplatesAvailable:true}:{}),...(process.env.CRM_APPOINTMENT_ATTENDEES_ENABLED==="true"&&process.env.CRM_MOBILE_APPOINTMENT_ATTENDEES_ENABLED==="true"?{appointmentAttendeesAvailable:true}:{}),...(process.env.CRM_LEAD_COLLABORATION_ENABLED==="true"&&process.env.CRM_MOBILE_LEAD_COLLABORATION_ENABLED==="true"&&!lead.duplicateOf?{collaborationAvailable:true}:{}),...(process.env.CRM_IMMIGRATION_PROFILE_ENABLED==="true"&&process.env.CRM_MOBILE_IMMIGRATION_PROFILE_ENABLED==="true"?{immigrationProfileAvailable:true}:{}),...(process.env.CRM_LEAD_QUALIFICATION_ENABLED==="true"&&process.env.CRM_MOBILE_LEAD_QUALIFICATION_ENABLED==="true"?{qualificationAvailable:true}:{}),...(process.env.CRM_LEAD_TAGS_ENABLED==="true"&&process.env.CRM_MOBILE_LEAD_TAGS_ENABLED==="true"?{tagsAvailable:true}:{}),...(process.env.CRM_EDUCATION_PROFILE_ENABLED==="true"&&process.env.CRM_MOBILE_EDUCATION_PROFILE_ENABLED==="true"?{educationProfileAvailable:true}:{}),...(process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED==="true"&&process.env.CRM_MOBILE_COMMUNICATION_PREFERENCES_ENABLED==="true"&&!lead.duplicateOf?{communicationAvailable:true}:{}),...(process.env.CRM_CUSTOM_FIELDS_ENABLED==="true"&&process.env.CRM_MOBILE_CUSTOM_FIELDS_ENABLED==="true"&&!lead.duplicateOf?{customFieldsAvailable:true}:{}),...(process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED==="true"&&staff&&canManage(staff)?{appointmentReminderOffsetsAvailable:true}:{}),...(process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED==="true"?{reminderOffsetsAvailable:true,reminderOffsets:"0"}:{}),...(process.env.CRM_TASK_DETAILS_ENABLED==="true"?{taskDetailsAvailable:true,taskTypes,taskPriorities:priorities}:{}),contactLogAvailable:process.env.CRM_CONTACT_LOG_ENABLED==="true"&&!lead.duplicateOf,contactSubmissionId:randomUUID(),contactChannels,contactOutcomes,recurrenceAvailable:process.env.CRM_TASK_RECURRENCE_ENABLED==="true",linkedContactAvailable:Boolean(staff&&canManage(staff)&&lead.contactGroup), assignmentAvailable:Boolean(staff&&canManage(staff)),id, name, profile, stage, priority, version, stages:editStageChoices(stage), priorities, closureStages, activityAvailable: true, applicationListAvailable: true, appointmentListAvailable: true, followUpListAvailable: true, followUpNotesAvailable:!lead.duplicateOf, followUpNoteSubmissionId:lead.duplicateOf?undefined:randomUUID(), noteSubmissionId: randomUUID(), taskSubmissionId: randomUUID(), bookingSubmissionId: randomUUID(), bookingVersionCheck:true, applicationSubmissionId: lead.owner && !lead.duplicateOf ? randomUUID() : undefined, canSchedule: Boolean(lead.owner) && !lead.duplicateOf };
}

function taskDisplay(task:Task){
 return {...(process.env.CRM_TASK_DETAILS_ENABLED==="true"||task.taskType||task.taskPriority?{taskType:task.taskType||"General",taskPriority:task.taskPriority||"Normal"}:{}),...(task.status==="Completed"&&task.completedAt?{completedAt:task.completedAt}:{})};
}
function mobileTask(task:Task,labels:TaskEnquiries){return {...labels[task.$id],id:task.$id,title:task.title,dueAt:task.dueAt,...(task.delegatedFrom?{delegated:true}:{}),...taskDisplay(task)};}
function editableFollowUp(task: Task,staff?:Staff) {
  const { $id: id, title, leadId, dueAt, status, outcome, version } = task;
  return {...(process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED==="true"?{reminderOffsetsAvailable:true,reminderOffsets:task.reminderOffsets||"0"}:{}),...(process.env.CRM_TASK_DELEGATION_ENABLED==="true"?{delegationAvailable:Boolean(staff&&canManage(staff)&&task.status==="Open"),readOnly:Boolean(staff&&!canManage(staff)&&task.owner!==staff.$id),delegated:Boolean(task.delegatedFrom)}:{}),...taskDisplay(task),...(process.env.CRM_TASK_DETAILS_ENABLED==="true"?{taskDetailsAvailable:true,taskTypes,taskPriorities:priorities}:{}),...(task.recurrence?{recurrenceRecoveryAvailable:Boolean(staff&&canManage(staff)&&task.status==="Completed"&&task.recurrenceNext&&process.env.CRM_TASK_RECURRENCE_ENABLED==="true"),recurrence:task.recurrence,recurrenceAnchor:task.recurrenceAnchor,recurrenceNext:task.recurrenceNext}:{}),snoozeAvailable:true, id, title, leadId, dueAt, status, outcome, version };
}

function isJson(request: Request) {
  return request.headers.get("Content-Type")?.split(";")[0] === "application/json";
}
function teamLostReasonReportEnabled(){return process.env.CRM_APPOINTMENT_WEEK_ENABLED==='true'&&process.env.CRM_MOBILE_APPOINTMENT_WEEK_ENABLED==='true'&&process.env.CRM_MOBILE_TEAM_CALENDAR_ENABLED==='true'&&process.env.CRM_LEAD_QUALIFICATION_ENABLED==='true'&&process.env.CRM_LOST_REASON_REPORT_ENABLED==='true'&&process.env.CRM_MOBILE_LOST_REASON_REPORT_ENABLED==='true'&&process.env.CRM_MOBILE_TEAM_LOST_REASON_REPORT_ENABLED==='true';}
function teamCaseTrackingEnabled(){return process.env.CRM_APPOINTMENT_WEEK_ENABLED==='true'&&process.env.CRM_MOBILE_APPOINTMENT_WEEK_ENABLED==='true'&&process.env.CRM_MOBILE_TEAM_CALENDAR_ENABLED==='true'&&process.env.CRM_CASE_TRACKING_ENABLED==='true'&&process.env.CRM_MOBILE_TEAM_CASE_TRACKING_ENABLED==='true';}
function teamCaseReviewEnabled(){return teamCaseTrackingEnabled()&&process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED==='true'&&process.env.CRM_TEAM_CASE_REVIEW_ENABLED==='true'&&process.env.CRM_MOBILE_TEAM_CASE_REVIEW_ENABLED==='true';}
function teamCaseFollowUpsEnabled(){return teamCaseTrackingEnabled()&&process.env.CRM_CASE_FOLLOWUPS_ENABLED==='true'&&process.env.CRM_MOBILE_TEAM_CASE_FOLLOWUPS_ENABLED==='true';}
function teamCaseTaskActionsEnabled(){return teamCaseFollowUpsEnabled()&&process.env.CRM_MOBILE_TEAM_CASE_TASK_ACTIONS_ENABLED==='true';}

async function mobileStaff(request: Request) {
  const staff = await staffForSession(sessionFrom(request));
  if (isRestrictedManager(staff)) {
    throw new Response("Use the web lead workspace for team access.", { status: 403 });
  }
  return staff;
}

function mobileFollowUpBatch(){
  return process.env.CRM_BULK_FOLLOW_UPS_ENABLED==="true"&&process.env.CRM_MOBILE_BULK_FOLLOW_UPS_ENABLED==="true";
}
function mobileLeads({ documents, total }: {documents:(Awaited<ReturnType<typeof leadsFor>>["documents"][number] & TaskDate & ResponseCoverage)[];total:number}) {
  return {
    totalLeads: total, leadStages:stageChoices,firstContactFilterAvailable:true,referenceSearchAvailable:true,
    leads: documents.map(({ $id, name, service, country, stage, priority, nextFollowUp,openTaskDueAt,checkTasks,responses }) =>
      ({ id: $id, name, service, country, stage, priority, nextFollowUp,openTaskDueAt,checkTasks,...(responses?{responses}:{}) })),
  };
}

function mobileAppointment(record: Appointment,staff?:Staff){
 const {$id:id,leadId,title,startsAt,endsAt,status,location,version}=record;
 return {...(process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED==='true'&&process.env.CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED==='true'&&staff?{serviceTypeAvailable:true,serviceType:appointmentServiceType(record),serviceTypes:leadServices}:{}),...(process.env.CRM_APPOINTMENT_NOTES_ENABLED==='true'&&process.env.CRM_MOBILE_APPOINTMENT_NOTES_ENABLED==='true'&&staff?{notesAvailable:true}:{}),...(process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_OVERRIDE_ENABLED==='true'&&staff&&counselorAvailabilityOverrideAvailable(staff)?{availabilityOverrideAvailable:true}:{}),...(process.env.CRM_APPOINTMENT_ATTENDEES_ENABLED==='true'&&process.env.CRM_MOBILE_APPOINTMENT_ATTENDEES_ENABLED==='true'?{attendeesAvailable:true}:{}),...(process.env.CRM_APPOINTMENT_CALENDAR_ENABLED==='true'&&process.env.CRM_MOBILE_APPOINTMENT_CALENDAR_ENABLED==='true'&&status==='Booked'?{calendarFileAvailable:true}:{}),...(process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED==="true"?{reminderOffsets:record.reminderOffsets||"60,1440",reminderOffsetsAvailable:Boolean(staff&&canManage(staff))}:{}),id,leadId,title,startsAt,endsAt,status,location,version};
}

async function personalAgenda(staff:Staff,updatedAt:string,includeLocation:boolean) {
  const filters = [query("greaterThan","endsAt",[updatedAt]),query("orderAsc","startsAt"),
    query("select",undefined,["$id","leadId","title","startsAt","endsAt","status",...(includeLocation?["location"]:[])])];
  let page;
  try { page = await scopedQueue<Appointment>(staff,"appointments",filters,1,25,true); }
  catch (error) {
    // Older installations without the end-time range still return the previous future-only snapshot.
    if (error instanceof AppwriteError && error.status===404) return undefined;
    if (!(error instanceof AppwriteError && error.status===400)) throw error;
    try {
      const future=await scopedQueue<Appointment>(staff,"appointments",[query("greaterThanEqual","startsAt",[updatedAt]), ...filters.slice(1)],1,25,true);
      page={records:future.records,hasMore:true};
    } catch(fallback) {
      if (fallback instanceof AppwriteError && [400,404].includes(fallback.status)) return undefined;
      throw fallback;
    }
  }
  const {records,hasMore} = page;
  const booked = records.filter(record=>record.status==="Booked" && Date.parse(record.endsAt)>Date.parse(updatedAt) && Date.parse(record.endsAt)>Date.parse(record.startsAt));
  return { meetings:booked.slice(0,12).map(({$id:id,title,startsAt,endsAt,location})=>({id,title,startsAt,endsAt,...(includeLocation&&typeof location==="string"&&location.length<=1000?{location}: {})})), limited:hasMore || booked.length>12 };
}

// Opt in to filtering the full queue. Legacy clients still use the original page-local contract.
async function applicationQueue(staff:Staff,request:Request,filters?:{search:string;stage:string;deadline?:string;scope?:string;asOf?:string;page?:number}) {
  const q=new URL(request.url).searchParams;
  if(q.getAll("caseList").length!==1||q.get("caseList")!=="1"||
    [...q.keys()].some(key=>!["caseList","leadId","page"].includes(key)) ||
    filters && ((filters.page!==undefined&&(!Number.isSafeInteger(filters.page)||String(filters.page)!==q.get("page"))) ||
      [filters.scope,filters.asOf].some(item=>item!==undefined&&typeof item!=="string")))return reply({error:"Invalid application view."},400);
  for(const key of ["stage","deadline","scope","asOf"] as const) {
    const value=filters?.[key]; if(value)q.set(key,value);
  }
  const {view,canViewAll,expired,incomplete,unavailable,hasMore,records}=await caseList(staff,q);
  if(expired)return reply({error:"The deadline view expired. Refresh the first page."},409);
  if(unavailable)return reply({error:"The server cannot filter these applications. Clear the filters to see all cases."},503);
  const text=filters?.search.trim().toLowerCase();
  const matching=text?records.filter(row=>[row.institution,row.course,row.intake,row.country,row.applicant,row.$id].some(value=>value?.toLowerCase().includes(text))):records;
  return reply({caseList:1, ...view,canViewAll,hasMore,incomplete, leadId:q.get("leadId")||undefined,
    filterStages:caseStages,deadlineFilters:caseDeadlineFilters,applications:matching.map(({applicant,...row})=>({...mobileCase(row),applicant}))});
}

async function personalDeadlines(staff:Staff,now:string) {
 const upcoming=(filterStages:boolean)=>scopedQueue<CaseRecord>(staff,"cases",[
   query("greaterThanEqual","deadline",[now]),
   ...(filterStages?[query("equal","stage",activeCaseStages)]:[]),
   query("orderAsc","deadline"),
 ],1,25,true);
 let result, fallback=false;
 try {
   try { result=await upcoming(true); }
   catch(error){
     if(!(error instanceof AppwriteError && error.status===400))throw error;
     // Older installations can still use the existing owner/deadline index.
     // Closed cases may displace open rows, so never call this page complete.
     fallback=true;
     result=await upcoming(false);
   }
 } catch(error) {
   if(error instanceof AppwriteError && [400,404].includes(error.status)) return undefined;
   throw error;
 }
 const {records,hasMore}=result;
 const pending=records.filter(record=>activeCaseStages.includes(record.stage)&&Date.parse(record.deadline)>=Date.parse(now));
 return {items:pending.slice(0,12).map(record=>({id:record.$id,institution:record.institution,course:record.course,intake:record.intake,
  country:record.country,stage:record.stage,deadline:record.deadline})),limited:fallback||hasMore||pending.length>12};
}

async function personalApplications(staff:Staff) {
 try {
  const {records,hasMore}=await scopedQueue<CaseRecord>(staff,"cases",[query("orderDesc","$updatedAt")],1,25,true);
  return {limited:hasMore||records.length>12,items:records.slice(0,12).map(record=>({
   id:record.$id,institution:record.institution,kind:record.kind,course:record.course,country:record.country,
   intake:record.intake,stage:record.stage,deadline:record.deadline,
  }))};
 }catch(error){
  if(error instanceof AppwriteError && [400,404].includes(error.status))return undefined;
  throw error;
 }
}

function mobileCase(record: Omit<CaseRecord,'owner'|'notes'>,staff?:Staff) {
 const {$id:id,leadId,kind,institution,course,country,intake,stage,deadline,version}=record;
 return {...(process.env.CRM_CASE_CHECKLISTS_ENABLED==='true'&&process.env.CRM_MOBILE_CASE_CHECKLISTS_ENABLED==='true'?{caseChecklistTemplatesAvailable:true}:{}),...(process.env.CRM_CASE_FOLLOWUPS_ENABLED==='true'&&process.env.CRM_MOBILE_CASE_FOLLOWUPS_ENABLED==='true'?{caseFollowUpsAvailable:true}:{}),...(process.env.CRM_CASE_TRACKING_ENABLED==='true'&&process.env.CRM_MOBILE_CASE_TRACKING_ENABLED==='true'?{caseTrackingAvailable:true}:{}),...(process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED==="true"&&staff&&canManage(staff)&&Number.isFinite(Date.parse(record.deadline))&&!closedCaseStages.includes(record.stage)?{caseRemindersAvailable:true}:{}),id,leadId,kind,institution,course,country,intake,stage,deadline,version,detailEditing:true,documentChecklistAvailable:true,stages:caseStagesFor(kind)};
}

export function loader({ request, params }: LoaderFunctionArgs) {
  return mobileRequest(request, async () => {
    if(params.resource==="follow-up-totals"){
      const staff=await mobileStaff(request);
      if(!reminderAccess(staff))return reply({error:"Access denied."},403);
      if(process.env.CRM_TASK_DUE_FILTER_ENABLED!=="true")return reply({error:"Task totals are unavailable."},404);
      const search=new URL(request.url).searchParams;
      for(const key of search.keys()){
        if(!["owner","type","priority","asOf"].includes(key)||search.getAll(key).length!==1)
          return reply({error:"Invalid task filters."},400);
      }
      const classification=parseTaskClassification(search.get("type"),search.get("priority"));
      const owner=parseTaskOwner(staff,search.get("owner"));
      const totals=await taskTotals(staff,{...classification,owner,asOf:search.get("asOf")||""});
      if(!totals)return reply({error:"Refresh follow-up counts."},503);
      const current=await mobileStaff(request);
      allow(current.$id===staff.$id&&current.role===staff.role&&reminderAccess(current));
      return reply(totals);
    }
    if(params.resource==="enquiry-reminder-summary"){
      return reply(await enquiryReminderSummary(await mobileStaff(request)));
    }
    if (params.resource === "enquiry-reminders") {
      const staff = await mobileStaff(request);
      return reply(await reminderQueue(staff,new URL(request.url).searchParams));
    }
    if (params.resource === "enquiry-reminder") {
      const staff = await mobileStaff(request);
      return reply(await readReminder(staff,reminderId(request)));
    }
    if (params.resource === "staff-release") {
      await staffForSession(sessionFrom(request));
      return reply({ schema: 1, release: await staffRelease() });
    }
    if ((params.resource === "finance" || params.resource?.startsWith("finance-") || params.resource?.startsWith("expense-receipt")) && officeCurrency() === "PKR" && request.headers.get("X-CRM-Finance-Client") !== "currency-aware-v1") { allow(canUseFinance(await mobileStaff(request))); return reply({error:"Finance on this app version is unavailable while currency support is updated. Use the web workspace."},409); }
    if ((params.resource === "finance" && request.method !== "GET" || params.resource === "finance-draft-inspect" || params.resource === "finance-funding" || params.resource === "finance-marketing" || params.resource === "finance-marketing-export" || params.resource === "finance-filtered-export" || params.resource === "finance-month-export" || params.resource === "finance-year-export")) {
      const expected = request.headers.get("X-CRM-Finance-Currency"), currency = officeCurrency();
      if ((expected && expected !== currency) || (currency === "PKR" && expected !== currency)) { allow(canUseFinance(await mobileStaff(request))); return reply({error:"Finance currency changed. Reload before continuing."},409); }
    }
    if(params.resource==='handoff-inspection'){if(process.env.CRM_MOBILE_HANDOFF_INSPECTION_ENABLED!=='true')return reply({error:'Handoff inspection unavailable.'},404);const staff=await mobileStaff(request),leadId=recordId(request,'enquiry'),url=new URL(request.url),audit=url.searchParams.get('audit')||'',after=url.searchParams.get('after')||'';const result=audit?{report:await inspectHandoff(staff,leadId,audit)}:{discovery:await pendingHandoffs(staff,leadId,after)};const fresh=await mobileStaff(request);if(fresh.$id!==staff.$id||!canManage(fresh))return reply({error:'Management access changed.'},403);return reply(result);}
    if(params.resource==='next-action-task-repair'){if(process.env.CRM_MOBILE_NEXT_ACTION_ENABLED!=='true'||process.env.CRM_NEXT_ACTION_ENABLED!=='true')return reply({error:'Follow-up repair is unavailable.'},404);const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:'Management access required.'},403);const id=recordId(request,'enquiry'),result=await leadTaskPage(staff,id,'Open',queuePage(new URL(request.url).searchParams.get('page'))),fresh=await mobileStaff(request);if(!canManage(fresh))return reply({error:'Management access required.'},403);const lead=await leadFor(fresh,id);if(lead.version!==result.leadVersion)return reply({error:'Enquiry changed. Reload.'},409);return reply({leadVersion:result.leadVersion,hasMore:result.hasMore,tasks:result.records.filter(task=>result.repairIds.includes(task.$id)).map(task=>({id:task.$id,title:task.title,dueAt:task.dueAt,version:task.version}))});}
    if(params.resource==='next-action-appointment-repair'){if(process.env.CRM_MOBILE_NEXT_ACTION_ENABLED!=='true')return reply({error:'Appointment repair is unavailable.'},404);const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:'Management access required.'},403);return reply(await leadAppointmentPage(staff,recordId(request,'enquiry'),new URL(request.url).searchParams.get('after')||''));}
    if(params.resource==='next-action-review'){if(process.env.CRM_MOBILE_NEXT_ACTION_ENABLED!=='true')return reply({error:'Next-action review is unavailable.'},404);return reply(await nextActionReviewPage(await mobileStaff(request),new URL(request.url).searchParams.get('after')||''));}
    if(params.resource==='next-action'){if(process.env.CRM_MOBILE_NEXT_ACTION_ENABLED!=='true')return reply({error:'Next-action guidance is unavailable.'},404);return reply(await readNextAction(await mobileStaff(request),recordId(request,'enquiry')));}
    if(params.resource==='inactivity-settings'){if(process.env.CRM_MOBILE_INACTIVITY_REVIEW_ENABLED!=='true')return reply({error:'Inactivity review is unavailable.'},404);const staff=await mobileStaff(request);return reply({policy:await inactivityPolicy(staff),health:await inactivityHealth(staff),workerEnabled:process.env.ENABLE_INACTIVITY_REVIEW==='true'});}
    if(params.resource==='checklist-template-settings'){
      if(process.env.CRM_MOBILE_CHECKLIST_TEMPLATE_SETTINGS_ENABLED!=='true')return reply({error:'Checklist settings are unavailable.'},404);
      const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:'Management access required.'},403);
      return reply({templates:await checklistTemplates(staff,true),categories:documentCategories,newId:randomUUID()});
    }
    if(params.resource==='application-checklist'){if(process.env.CRM_MOBILE_CASE_CHECKLISTS_ENABLED!=='true')return reply({error:'Application checklists are unavailable.'},404);const result=await applicationChecklist(await mobileStaff(request),recordId(request,'application'));return reply({...result,documentEmailAvailable:documentEmailEnabled(true),documentFollowUpsAvailable:result.documentFollowUpsAvailable&&process.env.CRM_MOBILE_DOCUMENT_FOLLOWUPS_ENABLED==='true'});}
    if(params.resource==='partner-settings'){
      if(process.env.CRM_MOBILE_PARTNER_SETTINGS_ENABLED!=='true')return reply({error:'Partner settings are unavailable.'},404);
      const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:'Management access required.'},403);
      const url=new URL(request.url),result=await partners(staff,url.searchParams.get('after')||'',true,url.searchParams.get('q')||'');
      return reply({...result,newId:randomUUID()});
    }
    if(params.resource==='partners'){if(process.env.CRM_MOBILE_PARTNER_DIRECTORY_ENABLED!=='true')return reply({error:'Partner directory is unavailable.'},404);const staff=await mobileStaff(request),id=recordId(request,'enquiry'),lead=await leadFor(staff,id);if(lead.duplicateOf)throw new Response('Archived enquiry.',{status:409});const result=await partners(staff,new URL(request.url).searchParams.get('after')||'',false,new URL(request.url).searchParams.get('q')||'');const fresh=await mobileStaff(request),latest=await leadFor(fresh,id);if(latest.version!==lead.version||latest.duplicateOf)throw new Response('Enquiry changed. Reload.',{status:409});return reply(result);}
    if(params.resource==='message-template-settings'){
      if(process.env.CRM_MOBILE_MESSAGE_TEMPLATE_SETTINGS_ENABLED!=='true')return reply({error:'Template settings are unavailable.'},404);
      const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:'Management access required.'},403);
      return reply({templates:await messageTemplates(staff,true),newId:randomUUID(),fieldsAvailable:messageFieldsEnabled()});
    }
    if(params.resource==='message-templates'){if(process.env.CRM_MOBILE_MESSAGE_TEMPLATES_ENABLED!=='true')return reply({error:'Communication templates are unavailable.'},404);return reply(await messageTemplatesForLead(await mobileStaff(request),recordId(request,'enquiry')));}
    if(params.resource==='article-visual-blocks'){
      if(process.env.CRM_MOBILE_ARTICLE_VISUAL_ENABLED!=='true')return reply({error:'Visual editing is not enabled.'},404);
      const refresh=()=>mobileStaff(request);return reply({...await mobileVisualBlocks(await refresh(),refresh,recordId(request,'article')),...(process.env.CRM_MOBILE_ARTICLE_VIDEO_ENABLED==='true'?{videoAvailable:true}:{})});
    }
    if(params.resource==='article-recovery-visual'){
      if(process.env.CRM_ARTICLE_RECOVERY_ENABLED!=='true'||process.env.CRM_MOBILE_ARTICLE_RECOVERY_ENABLED!=='true'||process.env.CRM_MOBILE_ARTICLE_VISUAL_ENABLED!=='true'||process.env.CRM_MOBILE_ARTICLE_VISUAL_RECOVERY_ENABLED!=='true')return reply({error:'Visual recovery is not enabled.'},404);
      const refresh=()=>mobileStaff(request),id=recordId(request,'article'),url=new URL(request.url),version=Number(url.searchParams.get('version')),revision=Number(url.searchParams.get('revision'));
      if(!Number.isSafeInteger(version)||version<1||!Number.isSafeInteger(revision)||revision<1)return reply({error:'Invalid visual recovery version.'},400);
      return reply(await readVisualArticleRecovery(await refresh(),id,version,revision,refresh));
    }
    if(params.resource==='article-recovery'){
      if(process.env.CRM_ARTICLE_RECOVERY_ENABLED!=='true'||process.env.CRM_MOBILE_ARTICLE_RECOVERY_ENABLED!=='true')return reply({error:'Article recovery is not enabled.'},404);
      const refresh=()=>mobileStaff(request),draft=await readArticleRecovery(await refresh(),recordId(request,'article'),refresh);return reply({draft:draft?.content===null?null:draft,revision:draft?.revision??0});
    }
    if(params.resource==='article-canonical'){if(process.env.CRM_ARTICLE_CANONICAL_ENABLED!=='true')return reply({error:'Canonical setting is not enabled.'},404);const refresh=()=>mobileStaff(request);return reply(await mobileArticleCanonical(await refresh(),refresh,recordId(request,'article')));}
    if(params.resource==='article-social'){if(process.env.CRM_ARTICLE_SOCIAL_ENABLED!=='true')return reply({error:'Social metadata is not enabled.'},404);const refresh=()=>mobileStaff(request);return reply(await mobileArticleSocial(await refresh(),refresh,recordId(request,'article')));}
    if(params.resource==='article-image-details'){if(process.env.CRM_ARTICLE_IMAGE_DETAILS_ENABLED!=='true')return reply({error:'Image description is not enabled.'},404);const refresh=()=>mobileStaff(request);return reply(await mobileArticleImageDetails(await refresh(),refresh,recordId(request,'article')));}
    if(params.resource==='article-featured'){if(process.env.CRM_ARTICLE_FEATURED_ENABLED!=='true')return reply({error:'Featured setting is not enabled.'},404);const refresh=()=>mobileStaff(request);return reply(await mobileArticleFeatured(await refresh(),refresh,recordId(request,'article')));}
    if(params.resource==='article-tags'){if(process.env.CRM_ARTICLE_TAGS_ENABLED!=='true')return reply({error:'Article tags are not enabled.'},404);const refresh=()=>mobileStaff(request);return reply(await mobileArticleTags(await refresh(),refresh,recordId(request,'article')));}
    if(params.resource==='article-body-source'){
      if(process.env.CRM_MOBILE_ARTICLE_BODY_ENABLED!=='true')return reply({error:'Article editing is not enabled.'},404);
      const refresh=()=>mobileStaff(request);return reply(await mobileBodySource(await refresh(),refresh,recordId(request,'article')));
    }
    if(params.resource==='article-media-library'||params.resource==='article-media-preview'){
      if(process.env.CRM_MOBILE_ARTICLE_MEDIA_LIBRARY_ENABLED!=='true')return reply({error:'Image library is not enabled.'},404);
      const refresh=()=>mobileStaff(request),staff=await refresh();
      return params.resource==='article-media-preview'?await mobileMediaPreview(staff,refresh,recordId(request,'image')):reply(await mobileMediaLibrary(staff,refresh,new URL(request.url).searchParams.get('page')));
    }
    if(params.resource==='article-media-upload'){
      if(process.env.CRM_MOBILE_ARTICLE_MEDIA_UPLOAD_ENABLED!=='true')return reply({error:'Image upload is not enabled.'},404);
      const staff=await mobileStaff(request);if(!canEditContent(staff))return reply({error:'Content access required.'},403);
      return reply({submissionId:randomUUID(),maxBytes:5*1024*1024});
    }
    if(params.resource==='article-cover-images'){
      if(process.env.CRM_MOBILE_ARTICLE_COVER_ENABLED!=='true'&&process.env.CRM_MOBILE_ARTICLE_VISUAL_ENABLED!=='true')return reply({error:'Image selection is not enabled.'},404);
      const refresh=()=>mobileStaff(request),staff=await refresh();return reply(await mobilePublicMedia(staff,refresh,new URL(request.url).searchParams.get('page')));
    }
    if(params.resource==='article-revisions'||params.resource==='article-revision'){
      if(process.env.CRM_MOBILE_ARTICLE_REVISIONS_ENABLED!=='true')return reply({error:'Article history is not enabled.'},404);
      const refresh=()=>mobileStaff(request),staff=await refresh(),url=new URL(request.url),id=recordId(request,'article');
      return reply(params.resource==='article-revisions'?await mobileRevisions(staff,refresh,id,url.searchParams.get('page')):await mobileRevision(staff,refresh,id,url.searchParams.get('revision')||''));
    }
    if(params.resource==='article-duplicate'){
      if(process.env.CRM_ARTICLE_DUPLICATE_ENABLED!=='true')return reply({error:'Article duplication is not enabled.'},404);
      const staff=await mobileStaff(request);if(!canEditContent(staff))return reply({error:'Content access required.'},403);return reply({submissionId:randomUUID()});
    }
    if(params.resource==='article-create'){
      if(process.env.CRM_MOBILE_ARTICLE_CREATE_ENABLED!=='true')return reply({error:'Article creation is not enabled.'},404);
      const staff=await mobileStaff(request);if(!canEditContent(staff))return reply({error:'Content access required.'},403);
      return reply({submissionId:randomUUID()});
    }

    if(params.resource==="note-history"){
      const staff=await mobileStaff(request),id=recordId(request),noteId=new URL(request.url).searchParams.get("note")||"";
      return reply({history:await noteHistory(staff,id,noteId)});
    }
    if(params.resource==="expense-receipt")return reply(await nativeExpenseReceipt(await mobileStaff(request),recordId(request)));
    if(params.resource==="expense-receipt-upload")return reply({error:"Method not allowed."},405);
    if(params.resource==="expense-receipt-download"){
      const response=await downloadExpenseReceipt(await mobileStaff(request),recordId(request));response.headers.set("X-Robots-Tag","noindex, nofollow");return response;
    }
    if(params.resource === "bulk-follow-ups"){
      if(process.env.CRM_BULK_FOLLOW_UPS_ENABLED!=="true"||process.env.CRM_MOBILE_BULK_FOLLOW_UPS_ENABLED!=="true")return reply({error:"Bulk follow-ups are unavailable."},404);const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:"Management access required."},403);const page=queuePage(new URL(request.url).searchParams.get("page")),[result,team]=await Promise.all([leadsFor(staff,"","",page,"",""),listStaff()]);return reply({batchId:randomUUID(),page,hasMore:page<10000&&page*25<result.total,leads:result.documents.map(item=>({id:item.$id,name:item.name,stage:item.stage,leadVersion:item.version,assigned:Boolean(item.owner),ownerName:team.find(person=>person.$id===item.owner)?.name||(item.owner?"Assigned counselor":"Unassigned")}))});
    }
    if(params.resource === "leads-bulk"){
      if(process.env.CRM_MOBILE_BULK_LEADS_ENABLED!=="true")return reply({error:"Bulk enquiry updates are unavailable."},404);const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:"Management access required."},403);const url=new URL(request.url),page=queuePage(url.searchParams.get("page")),search=(url.searchParams.get("q")||"").trim();if(search.length>254||(search&&search.length<3))return reply({error:"Enter between 3 and 254 characters to search."},400);const result=await leadsFor(staff,search,"",page,"","");return reply({page,search,hasMore:page<10000&&page*25<result.total,stages:stageChoices,priorities,leads:result.documents.map(item=>({id:item.$id,name:item.name,stage:item.stage,priority:item.priority||"Normal",leadVersion:item.version}))});
    }
    if(params.resource === "lead-tags-bulk"){
      if(process.env.CRM_LEAD_TAGS_ENABLED!=="true"||process.env.CRM_MOBILE_LEAD_TAGS_ENABLED!=="true")return reply({error:"Tags are unavailable."},404);const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:"Management access required."},403);const page=queuePage(new URL(request.url).searchParams.get("page")),result=await leadsFor(staff,"","",page,"","");return reply({page,hasMore:page<10000&&page*25<result.total,leads:result.documents.map(item=>({id:item.$id,name:item.name,stage:item.stage,leadVersion:item.version}))});
    }
    if(params.resource === "lead-tags"){
      if(process.env.CRM_LEAD_TAGS_ENABLED!=="true"||process.env.CRM_MOBILE_LEAD_TAGS_ENABLED!=="true")return reply({error:"Tags are unavailable."},404);const staff=await mobileStaff(request);return reply(await leadTagsFor(staff,recordId(request,"lead")));
    }
    if(params.resource === "lead-qualification"){
      if(process.env.CRM_LEAD_QUALIFICATION_ENABLED!=="true"||process.env.CRM_MOBILE_LEAD_QUALIFICATION_ENABLED!=="true")return reply({error:"Qualification is unavailable."},404);const staff=await mobileStaff(request);return reply(await qualificationFor(staff,recordId(request,"lead")));
    }
    if(params.resource === "lead-handoff"){
      if(process.env.CRM_LEAD_COLLABORATION_ENABLED!=="true"||process.env.CRM_MOBILE_LEAD_COLLABORATION_ENABLED!=="true")return reply({error:"Handoff is unavailable."},404);const staff=await mobileStaff(request);return reply({...await collaborationOptions(staff,recordId(request,"lead"),new URL(request.url).searchParams.get("after")||""),submissionId:randomUUID()});
    }
    if(params.resource === "lead-immigration-profile"){
      if(process.env.CRM_IMMIGRATION_PROFILE_ENABLED!=="true"||process.env.CRM_MOBILE_IMMIGRATION_PROFILE_ENABLED!=="true")return reply({error:"Immigration profiles are unavailable."},404);const staff=await mobileStaff(request);return reply(await immigrationProfileFor(staff,recordId(request,"lead")));
    }
    if(params.resource === "lead-education-profile"){
      if(process.env.CRM_EDUCATION_PROFILE_ENABLED!=="true"||process.env.CRM_MOBILE_EDUCATION_PROFILE_ENABLED!=="true")return reply({error:"Education profiles are unavailable."},404);const staff=await mobileStaff(request);return reply(await educationProfileFor(staff,recordId(request,"lead")));
    }
    if(params.resource==='communication-review'){
      if(process.env.CRM_MOBILE_COMMUNICATION_REVIEW_ENABLED!=='true')return reply({error:'Communication review is unavailable.'},404);const url=new URL(request.url);return reply(await communicationReview(await mobileStaff(request),url.searchParams.get('filter')||'all',url.searchParams.get('after')||''));
    }
    if(params.resource === "lead-communication"){
      if(process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED!=="true"||process.env.CRM_MOBILE_COMMUNICATION_PREFERENCES_ENABLED!=="true")return reply({error:"Communication preferences are unavailable."},404);const staff=await mobileStaff(request);return reply(await communicationFor(staff,recordId(request,"lead")));
    }
    if(params.resource === "custom-field-settings"){
      if(process.env.CRM_CUSTOM_FIELDS_ENABLED!=="true"||process.env.CRM_MOBILE_CUSTOM_FIELD_SETTINGS_ENABLED!=="true")return reply({error:"Custom field settings are unavailable."},404);
      const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:"Management access required."},403);const fields=await listCustomDefinitions(staff);const current=await mobileStaff(request);if(current.$id!==staff.$id||!canManage(current))return reply({error:"Management access changed."},403);return reply({fields,stages:stageChoices,createWithStages:true});
    }
    if(params.resource === "lead-custom-fields"){
      if(process.env.CRM_CUSTOM_FIELDS_ENABLED!=="true"||process.env.CRM_MOBILE_CUSTOM_FIELDS_ENABLED!=="true")return reply({error:"Custom fields are unavailable."},404);const staff=await mobileStaff(request);return reply(await customFieldsFor(staff,recordId(request,"lead")));
    }
    if(params.resource === "contact-master"){
      const staff=await mobileStaff(request),id=recordId(request);
      return reply({available:contactMasterEnabled(),master:await contactMasterFor(staff,id)});
    }
    if(params.resource === "claim-queue")return reply(await unassignedClaimQueue(await mobileStaff(request),queuePage(new URL(request.url).searchParams.get("page"))));
    if(params.resource === "identity"){
      const staff=await mobileStaff(request);
      const includeEntry=new URL(request.url).searchParams.get("entry")==="1"&&canUseCRM(staff);
      return reply({staffId:staff.$id,role:staff.role,...(includeEntry?entryOptions(true):{})});
    }
    if(params.resource === "case-reminders")return reply(await caseReminderSettings(await mobileStaff(request),recordId(request,"application")));
    if(params.resource === "duplicate-preview"){
      if(process.env.CRM_MOBILE_DUPLICATE_REVIEW_ENABLED!=="true")return reply({error:"Duplicate review is not enabled."},404);
      const staff=await mobileStaff(request),id=recordId(request),target=new URL(request.url).searchParams.get("target")||"";
      if(!canManage(staff))return reply({error:"Management access required."},403);
      const search=new URL(request.url).searchParams,kind=search.get("linkedKind")||"",linkedPage=queuePage(search.get("linkedPage"));
      if(kind&&!duplicateLinkedEnabled(kind))return reply({error:"This linked record review is not enabled."},404);
      const before=await leadFor(staff,id),page=queuePage(search.get("taskPage")),result=await previewDuplicate(staff,id,target,true,page,kind==="consultation"?linkedPage:1,kind==="application"?linkedPage:1,kind==="appointment"?linkedPage:1,kind==="document"?linkedPage:1,kind==="reference"?linkedPage:1);
      const current=await mobileStaff(request);if(!canManage(current))return reply({error:"Management access required."},403);
      const [after,retained]=await Promise.all([leadFor(current,id),leadFor(current,target)]);
      if(!before.contactGroup||before.contactGroup!==after.contactGroup||after.contactGroup!==retained.contactGroup||after.version!==result.source.version||retained.version!==result.retained.version)return reply({error:"The enquiries changed. Reload the review."},409);
      const immigration=process.env.CRM_MOBILE_DUPLICATE_IMMIGRATION_REVIEW_ENABLED==="true"&&process.env.CRM_DUPLICATE_IMMIGRATION_REVIEW_ENABLED==="true"&&process.env.CRM_IMMIGRATION_PROFILE_ENABLED==="true"?await previewDuplicateImmigration(current,id,target):undefined;
      if(immigration&&(immigration.sourceLeadVersion!==result.source.version||immigration.retainedLeadVersion!==result.retained.version))return reply({error:"The enquiries changed. Reload the review."},409);
      const education=process.env.CRM_MOBILE_DUPLICATE_EDUCATION_REVIEW_ENABLED==="true"&&process.env.CRM_DUPLICATE_EDUCATION_REVIEW_ENABLED==="true"&&process.env.CRM_EDUCATION_PROFILE_ENABLED==="true"?await previewDuplicateEducation(current,id,target):undefined;
      if(education&&(education.sourceLeadVersion!==result.source.version||education.retainedLeadVersion!==result.retained.version))return reply({error:"The enquiries changed. Reload the review."},409);
      const tags=process.env.CRM_MOBILE_DUPLICATE_TAG_REVIEW_ENABLED==="true"&&process.env.CRM_DUPLICATE_TAG_REVIEW_ENABLED==="true"&&process.env.CRM_LEAD_TAGS_ENABLED==="true"?await previewDuplicateTags(current,id,target):undefined;
      if(tags&&(tags.sourceLeadVersion!==result.source.version||tags.retainedLeadVersion!==result.retained.version))return reply({error:"The enquiries changed. Reload the review."},409);
      const fields=process.env.CRM_MOBILE_DUPLICATE_FIELDS_ENABLED==="true";
      const priority=fields&&result.fieldReview?{source:result.fieldReview.source.priority,retained:result.fieldReview.retained.priority}:undefined;
      const stage=fields&&process.env.CRM_MOBILE_DUPLICATE_STAGE_REVIEW_ENABLED==="true"&&result.stageReviewAvailable?{source:result.source.stage,retained:result.retained.stage,blocker:result.stageReviewBlocker}:undefined;
      const followUp=fields&&result.followUpDateAvailable?{source:result.sourceFollowUpDate,retained:result.retainedFollowUpDate}:undefined;
      const linkedKinds=Object.keys(duplicateLinkedFlags).filter(duplicateLinkedEnabled);
      const linked=kind==="consultation"?{kind,page:result.consultationPage,total:result.consultationTotal,items:result.consultations.map(item=>({id:item.$id,label:item.counselorName,detail:[item.destination,item.heldOn].filter(Boolean).join(" · ")}))}:kind==="application"?{kind,page:result.applicationPage,total:result.applicationTotal,items:result.applications.map(item=>({id:item.$id,label:item.institution,detail:[item.kind,item.course,item.stage].filter(Boolean).join(" · "),version:item.version}))}:kind==="appointment"?{kind,page:result.appointmentPage,total:result.appointmentTotal,items:result.appointments.map(item=>({id:item.$id,label:item.title,detail:[item.startsAt,item.status].filter(Boolean).join(" · "),version:item.version}))}:kind==="document"?{kind,page:result.documentPage,total:result.documentTotal,items:result.documents.map(item=>({id:item.$id,label:item.name,detail:[item.category,item.status,...(!item.scannedAt?["Scan required"]:[])].filter(Boolean).join(" · "),version:item.reviewVersion??0}))}:kind==="reference"?{kind,page:result.referencePage,total:result.referenceTotal,items:result.references.map(item=>({id:item.$id,label:item.name,detail:item.stage,version:item.version}))}:undefined;
      const readiness=result.readiness.map(({label,blocked,kind,webEnabled,manual})=>({label,blocked,kind,manual,nativeEnabled:webEnabled&&(kind==="date"?process.env.CRM_MOBILE_DUPLICATE_FIELDS_ENABLED==="true":kind==="task"?process.env.CRM_MOBILE_DUPLICATE_TASK_MOVE_ENABLED==="true":duplicateLinkedEnabled(kind))}));
      return reply({source:result.source,retained:result.retained,checks:result.checks,readiness,plan:result.mergePlan,...(tags?{tags}:{}),...(education?{education}:{}),...(immigration?{immigration}:{}),...(process.env.CRM_MOBILE_DUPLICATE_FIELD_COMPARISON_ENABLED==="true"&&result.fieldReview?{fieldComparison:result.fieldReview,...(process.env.CRM_DUPLICATE_CONTACT_GUARD_ENABLED==="true"?{contactCommitGuard:true}:{})}:{}),...(process.env.CRM_MOBILE_DUPLICATE_TASK_MOVE_ENABLED==="true"?{tasks:{page:result.taskPage,total:result.taskTotal,blocker:result.moveBlocker,items:result.movableTasks}}:{}),...(priority||followUp||stage?{decisions:{...(priority?{priority}:{}),...(followUp?{followUp}:{}),...(stage?{stage}:{})}}:{}),...(linkedKinds.length?{linkedKinds}:{}),...(linked?{linked:{...linked,blocker:result.consultationBlocker}}:{})});
    }
    if(params.resource === "contact-enquiries"){
      const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:"Management access required."},403);
      const id=recordId(request),page=queuePage(new URL(request.url).searchParams.get("page"));
      const before=await leadFor(staff,id);
      const result=await linkedContactProfile(staff,id,page);
      const current=await mobileStaff(request),after=await leadFor(current,id);
      if(!canManage(current))return reply({error:"Management access required."},403);
      if(!after.contactGroup||before.contactGroup!==after.contactGroup||before.version!==after.version)return reply({error:"Contact links changed. Reopen the contact from its enquiry."},409);
      return reply({...(process.env.CRM_MOBILE_DUPLICATE_REVIEW_ENABLED==="true"&&!before.duplicateOf?{duplicateReviewAvailable:true}:{}),...(contactMasterEnabled()&&!before.duplicateOf?{contactMasterAvailable:true}:{}),anchor:{id:result.anchor.$id,name:result.anchor.name},page,total:result.total,hasMore:page<10000&&page*25<result.total,enquiries:result.enquiries.map(row=>({id:row.$id,name:row.name,service:row.service,country:row.country,stage:row.stage,counselor:row.counselor,receivedAt:row.$createdAt}))});
    }
    if(params.resource === "lead-teams"){
      if(process.env.CRM_LEAD_TEAM_FILTER_ENABLED!=="true"||process.env.CRM_MOBILE_LEAD_TEAM_FILTER_ENABLED!=="true")return reply({error:"Team filtering is unavailable."},404);return reply(await leadTeamFilterOptions(await mobileStaff(request)));
    }
    if(params.resource === "routing-specialties"){
      if(process.env.CRM_ROUTING_SPECIALTIES_ENABLED!=="true"||process.env.CRM_MOBILE_ROUTING_SPECIALTIES_ENABLED!=="true")return reply({error:"Routing specialties are unavailable."},404);const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:"Management access required."},403);return reply({branchAvailable:process.env.CRM_ROUTING_BRANCH_ENABLED==='true'&&process.env.CRM_MOBILE_ROUTING_BRANCH_ENABLED==='true',people:(await routingStaff(staff)).filter(person=>person.active&&!person.revocationPending&&person.role==='counselor').map(person=>({id:person.$id,name:person.name,expected:person.routingSpecialties||'',value:parseRoutingSpecialties(person.routingSpecialties)}))});
    }
    if(params.resource === "follow-up-owners"){
      const staff=await mobileStaff(request);return reply(await followUpOwners(staff,new URL(request.url).searchParams.get("after")||""));
    }
    if(params.resource === "lead-owners"){
      const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:"Management access required."},403);
      return reply({people:(await listStaff()).filter(person=>person.active&&!person.revocationPending&&canUseCRM(person)&&!isRestrictedManager(person)).map(person=>({id:person.$id,name:person.name}))});
    }
    if(params.resource === "lead-assignment"){
      const staff=await mobileStaff(request);
      if(!canManage(staff))return reply({error:"Management access required."},403);
      const lead=await leadFor(staff,recordId(request));
      const people=(await listStaff()).filter(person=>person.active&&canUseCRM(person)&&!isRestrictedManager(person));
      return reply({id:lead.$id,owner:lead.owner,version:lead.version,people:people.map(person=>({id:person.$id,name:person.name}))});
    }
    if(["document-upload","document-review"].includes(params.resource||""))return reply({error:"Method not allowed."},405);
    if(params.resource === "task-delegation"){const staff=await mobileStaff(request);return reply(await taskDelegationOptions(staff,recordId(request,"follow-up")));}
    if(params.resource === "first-response-settings"){
      const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:"Management access required."},403);
      const people=await firstResponseSettings(staff);if(!people)return reply({error:"First-response settings unavailable."},404);
      if(!canManage(await mobileStaff(request)))return reply({error:"Management access changed."},403);
      return reply({people,assignedFirstContactConfigured:process.env.CRM_ASSIGNED_FIRST_CONTACT_ESCALATION_ENABLED==="true"&&process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED==="true",assignmentTimingConfigured:process.env.CRM_ASSIGNED_FIRST_CONTACT_FROM_ASSIGNMENT_ENABLED==="true"&&process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED==="true"});
    }
    if(params.resource === "counselor-leave"){
      if(process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_ENABLED!=="true")return reply({error:"Leave settings are unavailable."},404);
      return reply(await counselorLeave(await mobileStaff(request)));
    }
    if(params.resource === "counselor-availability"){
      if(process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_ENABLED!=="true")return reply({error:"Availability settings are unavailable."},404);
      return reply(await counselorAvailability(await mobileStaff(request)));
    }
    if(params.resource === "lead-counselor-availability"){
      if(process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_ENABLED!=="true")return reply({error:"Availability settings are unavailable."},404);
      return reply(await leadCounselorAvailability(await mobileStaff(request),recordId(request,"lead")));
    }
    if(params.resource === "staff-timezone"){
      if(process.env.CRM_MOBILE_STAFF_TIMEZONE_ENABLED!=="true")return reply({error:"Display timezone settings are unavailable."},404);
      const staff=await staffForSession(sessionFrom(request));return reply(await staffTimezone(staff));
    }
    if(params.resource === "overdue-digest-preference"){
      if(process.env.CRM_MOBILE_OVERDUE_DIGEST_ENABLED!=="true")return reply({error:"Digest preference is unavailable."},404);
      return reply(await digestPreference(await mobileStaff(request)));
    }
    if(params.resource === "overdue-digest-preview"){
      if(process.env.CRM_MOBILE_OVERDUE_DIGEST_ENABLED!=="true")return reply({error:"Overdue digest is unavailable."},404);
      const staff=await mobileStaff(request),page=queuePage(new URL(request.url).searchParams.get("page"));const result=await overdueDigestPreview(staff,page);const timezone=process.env.CRM_STAFF_TIMEZONE_ENABLED==="true"&&process.env.CRM_MOBILE_STAFF_TIMEZONE_ENABLED==="true"?(await staffTimezone(staff)).timezone:undefined;return reply({...result,...(timezone?{timezone}:{})});
    }
    if(params.resource === "task-escalations"){
      const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:"Management access required."},403);
      const people=await taskEscalationSettings(staff);
      if(!canManage(await mobileStaff(request)))return reply({error:"Management access changed."},403);
      return reply({workerEnabled:process.env.ENABLE_TASK_ESCALATIONS==="true",people});
    }
    if(params.resource === "lead-views"){
      const expanded=process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED==='true'&&process.env.CRM_MOBILE_LEAD_VIEWS_EXTENDED_ENABLED==='true'&&new URL(request.url).searchParams.get('expanded')==='1';
      const permissionViews=expanded&&new URL(request.url).searchParams.get('permission')==='1'&&process.env.CRM_MOBILE_LEAD_PERMISSION_FILTER_ENABLED==='true'&&process.env.CRM_LEAD_PERMISSION_SAVED_VIEWS_ENABLED==='true'&&process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED==='true'&&process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED==='true';
      const staff=await mobileStaff(request),detailed=new URL(request.url).searchParams.get("details")==="1";
      const views=await leadViews(staff,expanded,permissionViews);
      const display=views&&detailed?await describeViews(staff,views,true):null;
      return reply({views:display?display.map(({stage,priority,filters,revision,name,blocked,ownerLabel,teamLabel})=>({
        stage,priority,revision,...(name?{name}:{}),...(blocked?{blocked}:{}),...(ownerLabel?{ownerLabel}:{}),...(teamLabel?{teamLabel}:{}),
        ...(Object.keys(filters).length?{filters}:{})
      })):views?.map(({stage,priority,filters})=>({stage,priority,...(expanded&&Object.keys(filters).length?{filters}:{})}))??null,
        ...(detailed?{viewReviewAvailable:true,viewNamesAvailable:viewNamesEnabled()}:{}),
        ...(expanded?{expandedAvailable:true}:{}),...(permissionViews?{permissionViewsAvailable:true}:{})});
    }
    if(params.resource === "manual-enquiry") return reply({error:"Use POST."},405);
    if(params.resource === "offline-manual-lead")return reply({error:"Use POST."},405);
    if(params.resource === "manual-lead"){
      const staff=await mobileStaff(request);
      if(!staff.active||!canUseCRM(staff))return reply({error:"Your account does not have access."},403);
      return reply({submissionId:randomUUID(),services:leadServices,assignment:canManage(staff)?"unassigned":"self",...entryOptions(true)});
    }
    if(params.resource==='team-case-review-reminders'){
      if(!teamCaseReviewEnabled())return reply({error:'Team review reminders are unavailable.'},404);
      const staff=await staffForSession(sessionFrom(request));
      allow(isRestrictedManager(staff));
      const query = new URL(request.url).searchParams;
      const after = query.get('after') || '';
      if (query.get('seek') === 'unread') return reply({ unreadPage: await findOlderUnread(staff, after) });
      const {notices,next}=await noticesFor(staff,after);
      return reply({next,reminders:notices.map(notice=>({id:notice.$id,title:notice.title,eventAt:notice.eventAt,read:notice.read,target:'case',targetId:notice.sourceId}))});
    }
    if(params.resource === "team-document-expiry-review"){
      if(process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED!=="true"||process.env.CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED!=="true"||process.env.CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED!=="true")return reply({error:"Team document expiry review is unavailable."},404);
      const staff=await staffForSession(sessionFrom(request));allow(isRestrictedManager(staff));return reply(await documentExpiryReview(staff,new URL(request.url).searchParams.get('after')||''));
    }
    if(params.resource === "document-expiry-review"){
      if(process.env.CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED!=="true")return reply({error:"Document expiry review is unavailable."},404);
      return reply(await documentExpiryReview(await mobileStaff(request),new URL(request.url).searchParams.get('after')||''));
    }
    if(params.resource === "reminder-summary"){
      if(process.env.CRM_REMINDER_SUMMARY_ENABLED!=="true"||process.env.CRM_MOBILE_REMINDER_SUMMARY_ENABLED!=="true")return reply({error:"Reminder summary is unavailable."},404);
      return reply(await unreadReminderSummary(await mobileStaff(request)));
    }
    if (params.resource === "reminders") {
      const staff = await mobileStaff(request);
      const query = new URL(request.url).searchParams;
      const after = query.get('after') || '';
      if (query.get('seek') === 'unread') return reply({ unreadPage: await findOlderUnread(staff, after) });
      const { notices, next } = await noticesFor(staff, after);
      return reply({next,...(process.env.CRM_OVERDUE_DIGEST_ENABLED==="true"&&process.env.CRM_MOBILE_OVERDUE_DIGEST_ENABLED==="true"?{digestPreviewAvailable:true}:{}), reminders:notices.map(notice=>({
        id:notice.$id, title:notice.title, eventAt:notice.eventAt, read:notice.read,
        ...(["task-escalation","first-response","assigned-first-contact"].includes(notice.kind)?{escalation:true}:{}),target:notice.kind==="case-review"?"case":notice.kind==="task-escalation"?"task":["first-response","assigned-first-contact","handoff"].includes(notice.kind)?"lead":notice.kind, targetId:notice.kind==="handoff"?notice.entityId:notice.sourceId,
      }))});
    }
    if(params.resource==='team-case-task'){
      if(!teamCaseTaskActionsEnabled())return reply({error:'Team follow-up actions are unavailable.'},404);
      const staff=await staffForSession(sessionFrom(request));allow(isRestrictedManager(staff));const task=new URL(request.url).searchParams.get('task')||'';
      return reply(await teamCaseFollowUp(staff,recordId(request,'application'),task));
    }
    if(params.resource==='case-followups'||params.resource==='team-case-followups'){
      const team=params.resource==='team-case-followups';if(team?!teamCaseFollowUpsEnabled():process.env.CRM_MOBILE_CASE_FOLLOWUPS_ENABLED!=='true')return reply({error:'Application follow-ups are unavailable.'},404);
      const staff=team?await staffForSession(sessionFrom(request)):await mobileStaff(request);if(team)allow(isRestrictedManager(staff));const raw=new URL(request.url).searchParams.get('page')||'1';if(!/^(?:[1-9]|1\d|20)$/.test(raw))return reply({error:'Invalid follow-up page.'},400);
      return reply(await caseFollowUps(staff,recordId(request,'application'),Number(raw)));
    }
    if(params.resource==='team-case-list'||params.resource==='team-case-tracking'){
      if(!teamCaseTrackingEnabled())return reply({error:'Team application tracking is unavailable.'},404);
      const staff=await staffForSession(sessionFrom(request));allow(isRestrictedManager(staff));
      return reply(params.resource==='team-case-list'?await teamCasesForTracking(staff,new URL(request.url).searchParams.get('after')||''):await loadCaseTracking(staff,recordId(request,'application')));
    }
    if(params.resource==='case-tracking'){
      if(process.env.CRM_MOBILE_CASE_TRACKING_ENABLED!=='true')return reply({error:'Application tracking is unavailable.'},404);
      return reply(await loadCaseTracking(await mobileStaff(request),recordId(request,'application')));
    }
    if(params.resource === "appointments"){
      const params=new URL(request.url).searchParams, page=queuePage(params.get("page"));
      const staff=await mobileStaff(request);
      if (params.has("window")) {
        if (params.has("leadId") || params.has("after") || isRestrictedManager(staff))
          return reply({error:"Choose the personal appointment list."},400);
        const result=await appointmentList(staff,params);
        const {scope,window,asOf}=result.view;
        return reply({page,scope,window,asOf,canViewAll:result.canViewAll,expired:result.expired,
          unavailable:result.unavailable,hasMore:result.hasMore,
          weekAvailable:process.env.CRM_APPOINTMENT_WEEK_ENABLED==='true'&&process.env.CRM_MOBILE_APPOINTMENT_WEEK_ENABLED==='true',
          appointments:result.records.map(row=>({...mobileAppointment(row),...(process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED==='true'&&process.env.CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED==='true'?{serviceType:appointmentServiceType(row)}:{})}))});
      }
      const {records,hasMore,leadId}=await schedulePage<Appointment>(staff,request,"appointments",page);
      return reply({page,hasMore,leadId,weekAvailable:process.env.CRM_APPOINTMENT_WEEK_ENABLED==='true'&&process.env.CRM_MOBILE_APPOINTMENT_WEEK_ENABLED==='true'&&!isRestrictedManager(staff),appointments:records.map(record=>({...mobileAppointment(record),...(process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED==='true'&&process.env.CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED==='true'?{serviceType:appointmentServiceType(record)}:{})}))});
    }
    if(params.resource==='team-appointment-week'||params.resource==='team-appointment-detail'){
      if(process.env.CRM_APPOINTMENT_WEEK_ENABLED!=='true'||process.env.CRM_MOBILE_APPOINTMENT_WEEK_ENABLED!=='true'||process.env.CRM_MOBILE_TEAM_CALENDAR_ENABLED!=='true')return reply({error:'Team calendar is unavailable.'},404);
      const staff=await staffForSession(sessionFrom(request));
      if(params.resource==='team-appointment-detail')return reply(await teamAppointmentDetail(staff,recordId(request,'appointment')));
      const url=new URL(request.url);return reply(await teamAppointmentWeek(staff,url.searchParams.get('date')||appointmentWeekToday(),url.searchParams.get('after')||''));
    }
    if(params.resource === 'appointment-week'){
      if(process.env.CRM_MOBILE_APPOINTMENT_WEEK_ENABLED!=='true')return reply({error:'Weekly calendar is unavailable.'},404);
      const url=new URL(request.url),raw=url.searchParams.get('page')||'1';if(!/^(?:[1-9]|1\d|20)$/.test(raw))return reply({error:'Invalid calendar page.'},400);
      const scope=url.searchParams.get('scope')||'mine';if(scope!=='mine'&&scope!=='all')return reply({error:'Invalid calendar scope.'},400);
      return reply(await personalAppointmentWeek(await mobileStaff(request),url.searchParams.get('date')||appointmentWeekToday(),Number(raw),scope));
    }
    if(params.resource==='appointment-notes'){
      if(process.env.CRM_APPOINTMENT_NOTES_ENABLED!=='true'||process.env.CRM_MOBILE_APPOINTMENT_NOTES_ENABLED!=='true')return reply({error:'Appointment notes are unavailable.'},404);
      const staff=await mobileStaff(request),id=recordId(request,'appointment'),record=await appointmentFor(staff,id);const fresh=await mobileStaff(request),latest=await appointmentFor(fresh,id);if(fresh.$id!==staff.$id||latest.version!==record.version||latest.leadId!==record.leadId||latest.owner!==record.owner)throw new Response('Appointment changed. Reload.',{status:409});if(typeof latest.notes!=='string'||latest.notes.length>10000)throw new Response('Appointment notes need administrator review.',{status:409});return reply({version:latest.version,notes:latest.notes});
    }
    if(params.resource === 'appointment-attendees'){
      if(process.env.CRM_APPOINTMENT_ATTENDEES_ENABLED!=='true'||process.env.CRM_MOBILE_APPOINTMENT_ATTENDEES_ENABLED!=='true')return reply({error:'Appointment attendees are unavailable.'},404);
      const staff=await mobileStaff(request),record=await appointmentFor(staff,recordId(request,'appointment'));
      return reply({version:record.version,attendees:parseStoredAppointmentAttendees(record.attendees)});
    }
    if(params.resource === "appointment"){const staff=await mobileStaff(request);return reply(mobileAppointment(await appointmentFor(staff,recordId(request,"appointment")),staff));}
    if(params.resource === 'appointment-calendar'){if(process.env.CRM_MOBILE_APPOINTMENT_CALENDAR_ENABLED!=='true')return reply({error:'Calendar export is unavailable.'},404);const staff=await mobileStaff(request);return reply({calendar:await appointmentCalendarFile(staff,recordId(request,'appointment'))});}
    if (params.resource === "applications") {
      if(new URL(request.url).searchParams.has("caseList"))return applicationQueue(await mobileStaff(request),request);
      const page=queuePage(new URL(request.url).searchParams.get("page"));
      const {records,hasMore,leadId}=await schedulePage<CaseRecord>(await mobileStaff(request),request,"cases",page);
      return reply({page,hasMore,leadId,filterStages:caseStages,deadlineFilters:caseDeadlineFilters,applications:records.map(record=>mobileCase(record))});
    }
    if(params.resource === "team-document-expiry-download"){
      if(process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_PREVIEW_ENABLED!=="true"||process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED!=="true"||process.env.CRM_DOCUMENT_VERSIONING_ENABLED!=="true"||process.env.CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED!=="true"||process.env.CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED!=="true"||process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED!=="true")return reply({error:"Team document preview is unavailable."},404);
      const refresh=()=>staffForSession(sessionFrom(request)),staff=await refresh();allow(isRestrictedManager(staff));const response=await downloadClientDocument(staff,recordId(request,"document"),refresh,true);response.headers.set("X-Robots-Tag","noindex, nofollow");return response;
    }
    if(params.resource === "document-download"){
      const refresh=()=>mobileStaff(request);
      const response=await downloadClientDocument(await refresh(),recordId(request,"document"),refresh);
      response.headers.set("X-Robots-Tag","noindex, nofollow");return response;
    }
    if(params.resource==='document-requests'){
      if(process.env.CRM_MOBILE_DOCUMENT_REQUEST_HISTORY_ENABLED!=='true')return reply({error:'Document request history is unavailable.'},404);const staff=await mobileStaff(request),id=recordId(request,'lead'),url=new URL(request.url);return reply({...await documentRequestHistory(staff,id,url.searchParams.get('after')||''),submissionId:randomUUID(),categories:documentCategories,channels:contactChannels});
    }
    if(params.resource === "lead-documents"){
      const staff=await mobileStaff(request),id=recordId(request,"lead");
      const {lead,documents,versionLinksVersion}=await documentsFor(staff,id);
      await leadFor(await mobileStaff(request),id);
      return reply({leadId:id,...(versionLinksVersion!==undefined&&process.env.CRM_MOBILE_DOCUMENT_VERSIONING_ENABLED==="true"?{documentVersioning:{leadVersion:lead.version,linkVersion:versionLinksVersion}}:{}),documentRequestsAvailable:process.env.CRM_DOCUMENT_REQUEST_HISTORY_ENABLED==="true"&&process.env.CRM_MOBILE_DOCUMENT_REQUEST_HISTORY_ENABLED==="true",statuses:documentStatuses,upload:{submissionId:randomUUID(),categories:documentCategories,maxBytes:documentLimit},documents:documents.map(doc=>({id:doc.$id,name:doc.name||doc.category,category:doc.category,mime:["application/pdf","image/jpeg","image/png","image/webp"].includes(doc.mime)?doc.mime:"",canDownload:Number.isFinite(Date.parse(doc.scannedAt||""))&&["application/pdf","image/jpeg","image/png","image/webp"].includes(doc.mime),status:doc.status,state:documentState(doc),...(versionLinksVersion!==undefined&&process.env.CRM_MOBILE_DOCUMENT_VERSIONING_ENABLED==="true"?{superseded:!!doc.superseded,replaces:doc.replaces||"",replacedBy:doc.replacedBy||""}:{}),expiryDay:expiryDay(doc.expiresAt),reviewVersion:doc.reviewVersion??0,reviewNotes:doc.reviewNotes??"",canReview:Number.isFinite(Date.parse(doc.scannedAt||""))}))});
    }
    if (params.resource === "application-documents") {
      const staff = await mobileStaff(request), id = recordId(request,"application");
      const {leadId} = await caseFor(staff,id);
      const {documents} = await documentsFor(staff,leadId,"checklist");
      if ((await caseFor(await mobileStaff(request),id)).leadId !== leadId) return reply({error:"Application changed. Reload and try again."},409);
      return reply({checklist:documentChecklist(documents)});
    }
    if (params.resource === "application") {
      const staff=await mobileStaff(request);
      const {record,lead}=await caseWithEnquiry(staff,recordId(request,"application"));
      await confirmAccess(staff);
      return reply({...mobileCase(record,staff), applicant:lead.name||'Unnamed enquiry'});
    }
    if (params.resource === "follow-up") {
      const staff=await mobileStaff(request),id=recordId(request,"follow-up"),task=await followUpFor(staff,id);
      const inactivity=await inactivityTaskContext(staff,id);
      if(process.env.CRM_TASK_DELEGATION_ENABLED!=="true"){
        const labels=await taskEnquiries(staff,[task]),current=await mobileStaff(request);
        allow(current.$id===staff.$id&&current.role===staff.role);
        return reply({...editableFollowUp(task,staff),...labels[task.$id],...(inactivity?{inactivity}: {})});
      }
      const context=await taskContactContext(staff,id);if(context.version!==task.version)throw new Response("Task changed. Reload before opening its contact.",{status:409});
      return reply({...editableFollowUp(task,staff),enquiryAvailable:context.enquiryAvailable,taskContact:context.contact,...(inactivity?{inactivity}:{})});
    }
    if (params.resource === "article-desk") {
      const refresh=()=>mobileStaff(request);
      return reply(await editorialDesk(await refresh(),refresh,'mobile'));
    }
    if (params.resource === "articles") {
      const refresh=()=>mobileStaff(request),url=new URL(request.url);
      return reply(await mobileArticles(await refresh(),refresh,url.searchParams.get('page'),url.searchParams.get('status'),url.searchParams.get('section'),url.searchParams.get('search'),url.searchParams.get('author')));
    }
    if (params.resource === "article") {
      const refresh=()=>mobileStaff(request);
      return reply(await mobileArticle(await refresh(),refresh,recordId(request,'article'),new URL(request.url).searchParams.get('body')==='1'));
    }
    if (params.resource === 'document-readiness' || params.resource === 'document-readiness-export') {
      if (process.env.CRM_MOBILE_DOCUMENT_READINESS_REPORT_ENABLED !== 'true')
        return reply({error:'Document readiness is unavailable.'},404);
      const refresh=()=>mobileStaff(request),staff=await refresh(),q=new URL(request.url).searchParams;
      const after=reportParam(q,'after')||'';
      if(params.resource==='document-readiness')return reply(await documentReadiness(staff,refresh,after));
      const expected=requestedVersion(q),csv=await exportDocumentReadiness(staff,refresh,after,expected);
      return reply({csv:await csv.text(),...(expected?{snapshot:csv.headers.get('X-Report-Snapshot')}:{})});
    }
    if (params.resource==='application-cohorts'||params.resource==='application-cohorts-export'||
        params.resource==='cohort-conversion'||params.resource==='cohort-conversion-export') {
      const applications=params.resource.startsWith('application-');
      if ((applications?process.env.CRM_MOBILE_APPLICATION_COHORTS_ENABLED:process.env.CRM_MOBILE_COHORT_CONVERSION_ENABLED)!=='true')
        return reply({error:applications?'Application cohort reporting is unavailable.':'Cohort reporting is unavailable.'},404);
      const refresh=()=>mobileStaff(request),staff=await refresh(),q=new URL(request.url).searchParams,period=selectedMonths(q,'months',12)!;
      if (!params.resource.endsWith('-export'))return reply(applications?
        await applicationCohorts(staff,refresh,period):await cohortConversionReport(staff,refresh,period));
      const expected=requestedVersion(q);
      const csv=applications?await exportApplicationCohorts(staff,refresh,period,expected):await exportCohortConversion(staff,refresh,period,expected);
      return reply({csv:await csv.text(),...(expected?{snapshot:csv.headers.get('X-Report-Snapshot')}:{})});
    }
    if(params.resource==='stage-age'){if(process.env.CRM_MOBILE_STAGE_AGE_REPORT_ENABLED!=='true')return reply({error:'Stage age report is unavailable.'},404);const refresh=()=>mobileStaff(request);return reply(await stageAgeReport(await refresh(),refresh,reportParam(new URL(request.url).searchParams,'page')));}
    if (params.resource === "aged-enquiries") {
      const refresh=()=>mobileStaff(request),url=new URL(request.url);
      return reply(await agedEnquiries(await refresh(),refresh,enquiryAge(reportParam(url.searchParams,'days')),reportParam(url.searchParams,'page'),reportParam(url.searchParams,'asOf')));
    }
    if (params.resource === "task-deadline-entries") {
      const refresh=()=>mobileStaff(request),url=new URL(request.url);
      return reply(await taskDeadlineEntries(await refresh(),refresh,url.searchParams.get('owner')||'',url.searchParams.get('page'),url.searchParams.get('filter')||'all',url.searchParams.get('asOf')));
    }
    if (params.resource === "task-deadline-report") {
      const refresh=()=>mobileStaff(request);
      return reply(await taskDeadlineReport(await refresh(),refresh));
    }
    if (params.resource === "workload-enquiries") {
      const refresh=()=>mobileStaff(request),url=new URL(request.url);
      return reply(await workloadEnquiries(await refresh(),refresh,reportParam(url.searchParams,'owner')||'',reportParam(url.searchParams,'page')));
    }
    if (params.resource === "workload-report") {
      const refresh=()=>mobileStaff(request);
      return reply(await workloadReport(await refresh(),refresh,reportParam(new URL(request.url).searchParams,'owners')));
    }
    if(params.resource==='csv-job-discovery'){if(process.env.CRM_MOBILE_CSV_REVIEW_ENABLED!=='true')return reply({error:'CSV jobs are unavailable.'},404);const refresh=()=>mobileStaff(request);return reply(await csvDiscovery(await refresh(),new URL(request.url).searchParams.get('after')||'',refresh));}
    if(params.resource==='csv-job'){if(process.env.CRM_MOBILE_CSV_REVIEW_ENABLED!=='true')return reply({error:'CSV jobs are unavailable.'},404);const refresh=()=>mobileStaff(request);return reply(await csvProgress(await refresh(),new URL(request.url).searchParams.get('job')||'',refresh));}
    if(params.resource==='detailed-lead-export'){
      if(process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED!=='true'||process.env.CRM_MOBILE_DETAILED_LEAD_EXPORT_ENABLED!=='true')return reply({error:'Detailed export is unavailable.'},404);
      const refresh=()=>mobileStaff(request),csv=await exportLeads(await refresh(),refresh,true,5*1024*1024);return reply({csv:await csv.text()});
    }
    if (params.resource === "intake-export") {
      const refresh=()=>mobileStaff(request);
      const query=new URL(request.url).searchParams;
      const expected=requestedVersion(query);
      const csv=await exportIntake(await refresh(),refresh,selectedMonths(query,'months',12)!,expected);
      return reply({csv:await csv.text(),...(expected?{snapshot:csv.headers.get('X-Report-Snapshot')}:{})});
    }
    if (params.resource === "intake-report") {
      const refresh=()=>mobileStaff(request);
      const report=await operationalReport(await refresh(),refresh,selectedMonths(new URL(request.url).searchParams,'months',12)!);
      return reply({asOf:report.asOf,teamScoped:report.teamScoped,intake:report.intake,total:report.total,truncated:report.truncated,...(process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED==="true"&&process.env.CRM_MOBILE_DETAILED_LEAD_EXPORT_ENABLED==="true"?{detailedLeadExportAvailable:true}:{})});
    }
    if (params.resource === "lost-reason-report") {
      if(process.env.CRM_MOBILE_LOST_REASON_REPORT_ENABLED!=="true")return reply({error:"Report unavailable."},404);
      const team=new URL(request.url).searchParams.get("team")==="1";
      if(team&&!teamLostReasonReportEnabled())return reply({error:"Team report unavailable."},404);
      const refresh=async()=>{const actor=team?await staffForSession(sessionFrom(request)):await mobileStaff(request);if(team)allow(isRestrictedManager(actor)&&actor.managerScope==="team");return actor;};
      return reply({...await lostReasonReport(await refresh(),refresh,selectedMonths(new URL(request.url).searchParams)),...(process.env.CRM_LOST_REASON_EXPORT_ENABLED==="true"?{exportAvailable:true}:{})});
    }
    if(params.resource==="lost-reason-export"){
      if(process.env.CRM_MOBILE_LOST_REASON_REPORT_ENABLED!=="true")return reply({error:"Report unavailable."},404);
      const team=new URL(request.url).searchParams.get("team")==="1";if(team&&!teamLostReasonReportEnabled())return reply({error:"Team report unavailable."},404);
      const refresh=async()=>{const actor=team?await staffForSession(sessionFrom(request)):await mobileStaff(request);if(team)allow(isRestrictedManager(actor)&&actor.managerScope==="team");return actor;};
      const query=new URL(request.url).searchParams;
      const expected=requestedVersion(query);
      const response=await exportLostReasons(await refresh(),refresh,selectedMonths(query),expected);
      return reply({csv:await response.text(),...(expected?{snapshot:response.headers.get("X-Report-Snapshot")}:{})});
    }
    if (params.resource === "connection-report") {
      const refresh=()=>mobileStaff(request);
      const query=new URL(request.url).searchParams;
      const report=await operationalReport(await refresh(),refresh,12,selectedMonths(query));
      return reply({asOf:report.asOf,teamScoped:report.teamScoped,connection:report.connection,total:report.total,truncated:report.truncated,...(query.has('months')?{coverage:report.connectionCoverage}:{})});
    }
    if(params.resource === "csv-review"){
      if(process.env.CRM_MOBILE_CSV_REVIEW_ENABLED!=="true"||process.env.CRM_CSV_REVIEW_ENABLED!=="true")return reply({error:"CSV review is unavailable."},404);const refresh=()=>mobileStaff(request),staff=await refresh();allow(staff.active&&!staff.revocationPending&&["owner","admin"].includes(staff.role));if(request.method==="GET"){const people=(await consultationStaff()).filter(person=>person.active&&!person.revocationPending&&person.role==="counselor").map(person=>({id:person.$id,name:person.name}));const [espoStatus,espoCatchup]=await Promise.all([readEspoStatus(staff),readEspoCatchup(staff)]);const current=await refresh();allow(current.$id===staff.$id&&current.active&&!current.revocationPending&&["owner","admin"].includes(current.role));return reply({espoStatus,espoCatchup,submissionId:randomUUID(),...(process.env.CRM_CSV_STAGE_IDEMPOTENCY_ENABLED==='true'?{stageRecoveryAvailable:true,stageId:randomUUID()}:{}),...(process.env.CRM_CSV_DISCOVERY_ENABLED==='true'&&process.env.CRM_CSV_STAGE_IDEMPOTENCY_ENABLED==='true'&&process.env.CRM_CSV_STAGE_ENABLED==='true'?{discoveryAvailable:true}:{}),people,stages:stageChoices,stageIntentRecoveryAvailable:process.env.CRM_CSV_STAGE_ENABLED==='true'&&process.env.CRM_CSV_STAGE_IDEMPOTENCY_ENABLED==='true'&&process.env.CRM_CSV_STAGE_INTENT_RECOVERY_ENABLED==='true',deletionRecoveryAvailable:process.env.CRM_CSV_STAGE_ENABLED==='true'&&process.env.CRM_CSV_DELETE_ENABLED==='true'&&process.env.CRM_CSV_DELETION_RECOVERY_ENABLED==='true',jobsAvailable:process.env.CRM_CSV_STAGE_ENABLED==='true',retentionRecoveryAvailable:process.env.CRM_CSV_STAGE_ENABLED==='true'&&process.env.CRM_CSV_RETENTION_RECOVERY_ENABLED==='true',retentionAvailable:process.env.CRM_CSV_STAGE_ENABLED==='true'&&process.env.CRM_CSV_RETENTION_ENABLED==='true',inspectAvailable:process.env.CRM_CSV_STAGE_ENABLED==='true'&&process.env.CRM_CSV_INSPECT_ENABLED==='true',reconcileAvailable:process.env.CRM_CSV_STAGE_ENABLED==='true'&&process.env.CRM_CSV_RECONCILE_ENABLED==='true',deleteAvailable:process.env.CRM_CSV_STAGE_ENABLED==='true'&&process.env.CRM_CSV_DELETE_ENABLED==='true',jobRequestsAvailable:process.env.CRM_CSV_STAGE_ENABLED==='true'&&process.env.CRM_CSV_PREFLIGHT_ENABLED==='true'&&process.env.CRM_CSV_EXECUTION_ENABLED==='true'&&process.env.CRM_ESPO_IMPORT_ENABLED==='true'});}if(request.method!=="POST")return reply({error:"Method not allowed."},405);return reply(await csvReviewRequest(staff,request,refresh));
    }
    if(params.resource === "my-consultation-summary"){const refresh=()=>mobileStaff(request),staff=await refresh(),params=new URL(request.url).searchParams;if(params.get("export")==="1"){const csv=await exportPersonalConsultationSummary(staff,params,refresh);return reply({csv:await csv.text()});}return reply({...await personalConsultationSummary(staff,params,refresh),...(process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_EXPORT_ENABLED==="true"?{exportAvailable:true}:{})});}
    if(params.resource === "my-consultations"){
      const refresh=()=>mobileStaff(request),staff=await refresh();return reply({...await personalConsultations(staff,new URL(request.url).searchParams,refresh),...(process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_ENABLED==="true"?{summaryAvailable:true}:{})});
    }
    if (params.resource === "consultation-report") {
      const params=new URL(request.url).searchParams,refresh=()=>mobileStaff(request),staff=await refresh();
      if(params.get("export")==="1"){const csv=await exportConsultationSummary(staff,params,refresh);return reply({csv:await csv.text()});}
      if(params.get("summary")==="1")return reply(await consultationSummary(staff,params,refresh));
      const result = await consultationReport(staff, params);
      return reply({summaryAvailable:process.env.CRM_CONSULTATION_SUMMARY_ENABLED==="true",
        history: result.history.map(({ $id, leadId, leadName, destination, counselorName, heldOn }) =>
          ({ id: $id, leadId, leadName, destination, counselorName, heldOn })),
        people: result.people, total: result.total, page: result.page,
        hasMore: result.page < 10_000 && result.page * consultationPageSize < result.total,
        filters: { destination: result.destination, counselor: result.counselor, from: result.from, through: result.through },
      });
    }
    if(params.resource==='payment-recovery-queue'){
      if(process.env.CRM_MOBILE_PAYMENT_RECOVERY_QUEUE_ENABLED!=='true'||process.env.CRM_MOBILE_PAYMENT_REFERENCES_ENABLED!=='true'||process.env.CRM_MOBILE_PAYMENT_REFERENCE_INSPECTION_ENABLED!=='true')return reply({error:'Payment recovery queue unavailable.'},404);
      return reply(await pendingPaymentWork(await mobileStaff(request),queuePage(new URL(request.url).searchParams.get('page'))));
    }
    if(params.resource==='payment-reference-history'){
      if(process.env.CRM_MOBILE_PAYMENT_REFERENCES_ENABLED!=='true')return reply({error:'Payment references unavailable.'},404);
      const staff=await mobileStaff(request),url=new URL(request.url),result=await paymentReferenceHistory(staff,recordId(request,'enquiry'),url.searchParams.get('payment')||'',queuePage(url.searchParams.get('page')));
      return reply({...result,records:result.records.map(({ $id,$createdAt,fromStatus,toStatus,reason,version,state,actor })=>({id:$id,createdAt:$createdAt,fromStatus,toStatus,reason,version,state,actor}))});
    }
    if(params.resource==='payment-references'){
      if(process.env.CRM_MOBILE_PAYMENT_REFERENCES_ENABLED!=='true')return reply({error:'Payment references unavailable.'},404);
      const staff=await mobileStaff(request),page=queuePage(new URL(request.url).searchParams.get('page'));
      const result=await listPaymentReferences(staff,recordId(request,'enquiry'),page);
      return reply({...result,records:result.records.map(({ $id,reference,status,version,lastChangeReason })=>({id:$id,reference,status,version,lastChangeReason})),submissionId:randomUUID(),statuses:paymentStatuses});
    }
    if (params.resource === "consultations") {
      const staff = await mobileStaff(request);
      const search = new URL(request.url).searchParams;
      const page = consultationPage(search);
      if (search.getAll("selected").length > 1) return reply({error:"Invalid consultation reference."},400);
      const result = await leadConsultations(staff, recordId(request), page, search.get("selected") ?? "");
      return reply({
        ...(result.pinned ? { pinned:result.pinned } : {}),
        lead: result.lead, people: result.people, manager: result.manager, receiptAvailable: true,
        history: result.history.documents.map(({ $id, destination, counselorName, heldOn }) => ({ id: $id, destination, counselorName, heldOn })),
        page, hasMore: page < 10_000 && page * consultationPageSize < result.history.total,
        total: result.history.total, submissionId: randomUUID(),
        today: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString().slice(0, 10),
      });
    }
    if (params.resource === "email-delivery") {
      const refresh=()=>mobileStaff(request);
      return reply(await emailDeliveryOverview(await refresh(),new URL(request.url).searchParams,refresh));
    }
    if (params.resource === "executive") {
      const refresh=()=>mobileStaff(request),actor=await refresh();
      const period=new URL(request.url).searchParams.get("period")??"today";
      if(period!=="today"&&period!=="month")return reply({error:"Invalid team period."},400);
      return reply(await executiveReport(actor,refresh,period));
    }
    if (params.resource === "finance-funding") {
      const refresh=()=>mobileStaff(request);
      return reply(await officeLedger(await refresh(),new URL(request.url).searchParams.get("month")||"",refresh));
    }
    if (params.resource === "finance-marketing") {
      const refresh=()=>mobileStaff(request);
      const report=await readMarketing(await refresh(),new URL(request.url).searchParams.get('month')||'',refresh);
      return reply({...report,nativeExportAvailable:process.env.CRM_MOBILE_FINANCE_EXPORT_ENABLED==='true'});
    }
    if (params.resource === "finance-month-export") {
      if(process.env.CRM_MOBILE_FINANCE_EXPORT_ENABLED!=="true")return reply({error:"Finance export is unavailable."},404);const refresh=()=>mobileStaff(request),staff=await refresh(),month=new URL(request.url).searchParams.get("month")||"";const result=await exportExpenses(staff,month,refresh);return reply({csv:await result.text()});
    }
    if (params.resource === "finance-year-export") {
      if(process.env.CRM_MOBILE_FINANCE_EXPORT_ENABLED!=="true")return reply({error:"Finance export is unavailable."},404);const refresh=()=>mobileStaff(request),staff=await refresh(),year=new URL(request.url).searchParams.get("year")||"";const result=await exportExpenseYear(staff,year,refresh);return reply({csv:await result.text()});
    }
    if (params.resource === "finance-year") {
      const year = new URL(request.url).searchParams.get("year") || officeToday().slice(0,4);
      const staff=await mobileStaff(request),report=await expenseYear(staff,year),current=await mobileStaff(request);allow(current.$id===staff.$id&&canUseFinance(current));return reply({...report,marketingAvailable:marketingEnabled(),nativeExportAvailable:process.env.CRM_MOBILE_FINANCE_EXPORT_ENABLED==="true"});
    }
    if (params.resource === "finance") {
      const staff = await mobileStaff(request);
      const month = new URL(request.url).searchParams.get("month") || officeToday().slice(0,7);
      const report=await expenseMonth(staff,month),current=await mobileStaff(request);allow(current.$id===staff.$id&&canUseFinance(current));return reply({ ...report,fundingAvailable:fundingEnabled()&&month<=officeToday().slice(0,7),marketingAvailable:marketingEnabled(),paymentRecoveryAvailable:process.env.CRM_PAYMENT_REFERENCES_ENABLED==='true'&&process.env.CRM_PAYMENT_REFERENCE_INSPECTION_ENABLED==='true'&&process.env.CRM_PAYMENT_RECOVERY_QUEUE_ENABLED==='true'&&process.env.CRM_MOBILE_PAYMENT_RECOVERY_QUEUE_ENABLED==='true'&&process.env.CRM_MOBILE_PAYMENT_REFERENCES_ENABLED==='true'&&process.env.CRM_MOBILE_PAYMENT_REFERENCE_INSPECTION_ENABLED==='true',nativeExportAvailable:process.env.CRM_MOBILE_FINANCE_EXPORT_ENABLED==="true",draftAvailable:process.env.CRM_MOBILE_FINANCE_DRAFT_ENABLED==="true",filteredExportAvailable:process.env.CRM_MOBILE_FINANCE_EXPORT_ENABLED==="true"&&process.env.CRM_MOBILE_FINANCE_FILTERED_EXPORT_ENABLED==="true",receiptNativeAvailable:true, categories: expenseCategories, paymentMethods: expensePaymentMethods, submissionId: randomUUID() });
    }
    if(params.resource==="lead-activity-history"){
      const staff=await mobileStaff(request),result=await activityHistoryPage(staff,recordId(request),new URL(request.url).searchParams.get("after")||""),team=canManage(staff)?await listStaff():[],fresh=await mobileStaff(request);allow(fresh.$id===staff.$id&&(!canManage(staff)||canManage(fresh)));await leadFor(fresh,recordId(request));const names=new Map(team.map(person=>[person.$id,person.name]));
      return reply({next:result.next,activities:result.activities.map(({actor,...entry})=>({...entry,...(entry.changes?{changes:entry.changes.map(change=>change.field==="owner"?{...change,from:change.from?(change.from===staff.$id?"You":names.get(change.from)||"Team member"):"Unassigned",to:change.to?(change.to===staff.$id?"You":names.get(change.to)||"Team member"):"Unassigned"}:change)}:{}),author:actor==="system-repair"&&(entry.event.startsWith("Handoff record repair")||entry.event.startsWith("Handoff review closure"))?"Supervised system repair":actor===staff.$id?"You":names.get(actor)||"Team member"}))});
    }
    if (params.resource === "lead-activity") {
      const staff = await mobileStaff(request);
      const lead = await leadFor(staff, recordId(request));
      const [activities, team] = await Promise.all([
        activityFor(staff, lead), canManage(staff) ? listStaff() : [],
      ]);
      const names = new Map(team.map(person => [person.$id, person.name]));
      return reply({ noteCorrectionsAvailable:true, ...(process.env.CRM_ACTIVITY_HISTORY_ENABLED==="true"?{historyAvailable:true}:{}), activities: activities.map(({actor, ...entry}) => ({
        ...entry, ...(entry.changes?{changes:entry.changes.map(change=>change.field==="owner"?{...change,from:change.from?(change.from===staff.$id?"You":names.get(change.from)||"Team member"):"Unassigned",to:change.to?(change.to===staff.$id?"You":names.get(change.to)||"Team member"):"Unassigned"}:change)}:{}), author: actor === "system-repair" && (entry.event.startsWith("Handoff record repair")||entry.event.startsWith("Handoff review closure")) ? "Supervised system repair" : actor === staff.$id ? "You" : names.get(actor) || "Team member",
      })) });
    }
    if (params.resource === "lead") {
      const staff = await mobileStaff(request),lead=await leadFor(staff,recordId(request));
      let customFieldsStatus:''|'missing'|'unavailable'='';if(process.env.CRM_CUSTOM_FIELDS_ENABLED==='true'&&process.env.CRM_MOBILE_CUSTOM_FIELDS_ENABLED==='true'&&!lead.duplicateOf)try{if((await customFieldsFor(staff,lead.$id)).missingCurrent)customFieldsStatus='missing';}catch(error){if(error instanceof Response&&[302,401,403,404].includes(error.status))throw error;customFieldsStatus='unavailable';}
      let communicationStatus:''|'restricted'|'unavailable'='';if(process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED==='true'&&process.env.CRM_MOBILE_COMMUNICATION_PREFERENCES_ENABLED==='true'&&!lead.duplicateOf)try{const preferences=await communicationFor(staff,lead.$id);if(preferences.value.doNotContact||preferences.value.permission==='withdrawn')communicationStatus='restricted';}catch(error){if(error instanceof Response&&[302,401,403,404].includes(error.status))throw error;communicationStatus='unavailable';}
      return reply({...editableLead(lead,staff),...(customFieldsStatus?{customFieldsStatus}:{}),...(communicationStatus?{communicationStatus}:{})});
    }
    if (params.resource === "follow-up-history") {
      const staff=await mobileStaff(request);
      const url=new URL(request.url), status=url.searchParams.get("status") || "Completed";
      if (!["Open","Completed","Cancelled"].includes(status)) return reply({error:"Invalid task status."},400);
      const page=queuePage(url.searchParams.get("page"));
      const leadId=url.searchParams.get("leadId");
      if(leadId!==null){
        if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(leadId))return reply({error:"Invalid lead ID."},400);
        await leadFor(staff,leadId);
      }
      const filters=[...(leadId?[query("equal","leadId",[leadId])]:[]),query("equal","status",[status]),query("orderDesc","$updatedAt")];
      let records:Task[],hasMore:boolean,hiddenAssignments=false;
      const nextActionReview=Boolean(leadId&&process.env.CRM_NEXT_ACTION_ENABLED==="true"&&process.env.CRM_MOBILE_NEXT_ACTION_ENABLED==="true");
      if(leadId&&(process.env.CRM_TASK_DELEGATION_ENABLED==="true"||nextActionReview)){
       ({records,hasMore}=await leadTaskPage(staff,leadId,status,page));
      }else({records,hasMore}=await scopedQueue<Task>(staff,"tasks",filters,page,25,!canManage(staff)));
      const labels=await taskEnquiries(staff,records);
      const currentStaff=await mobileStaff(request);
      allow(currentStaff.$id===staff.$id&&currentStaff.role===staff.role);
      if(leadId)await leadFor(currentStaff,leadId);
      if(nextActionReview&&process.env.CRM_TASK_DELEGATION_ENABLED!=="true"&&!canManage(currentStaff)){hiddenAssignments=records.some(task=>task.owner!==currentStaff.$id);records=records.filter(task=>task.owner===currentStaff.$id);}
      return reply({page,hasMore,leadId:leadId||undefined,...(hiddenAssignments?{hiddenAssignments:true}:{}),tasks:records.map(task=>({...editableFollowUp(task,currentStaff),...labels[task.$id]}))});
    }
    if (params.resource === "follow-ups") {
      const staff = await mobileStaff(request);
      const search=new URL(request.url).searchParams,page=queuePage(search.get("page"));
      const due=parseTaskDueFilter(search.get("due"),search.get("asOf"),page),classification=parseTaskClassification(search.get("type"),search.get("priority")),owner=parseTaskOwner(staff,search.get("owner"));
      const { records, hasMore } = await taskPage(staff, page,25,due,classification,owner);
      const labels=await taskEnquiries(staff,records);
      const current=await mobileStaff(request);
      allow(current.$id===staff.$id&&current.role===staff.role);
      return reply({ page, hasMore, due:due.filter, asOf:due.asOf, type:classification.type,priority:classification.priority,owner,tasks: records.map(task=>mobileTask(task,labels)) });
    }
    if (params.resource !== "workspace") return reply({ error: "Unknown resource." }, 404);
    const staff = await mobileStaff(request);
    const updatedAt = new Date().toISOString();
    const viewer = {staffId:staff.$id,role:staff.role};
    const timezoneProfile=process.env.CRM_STAFF_TIMEZONE_ENABLED==="true"&&process.env.CRM_MOBILE_STAFF_TIMEZONE_ENABLED==="true"?{staffId:staff.$id,timezone:staff.displayTimezone||"Asia/Karachi"}:undefined;
    if(!canUseCRM(staff)&&canEditContent(staff))return reply({viewer,contentOnly:true,updatedAt,timezoneProfile,totalLeads:0,leads:[],tasks:[],leadsHaveMore:false,tasksHaveMore:false});
    const includeAgenda = new URL(request.url).searchParams.get("agenda")==="1";
    const [leads, { records: tasks, hasMore }, agenda, deadlines, applications] = await Promise.all([
      leadsFor(staff).then(page=>withFollowUpCoverage(staff,page)), taskPage(staff,1), includeAgenda ? personalAgenda(staff,updatedAt,process.env.CRM_MOBILE_OFFLINE_AGENDA_LOCATION_ENABLED==="true"&&new URL(request.url).searchParams.get("agendaLocation")==="1") : undefined,
      new URL(request.url).searchParams.get("deadlines")==="1" ? personalDeadlines(staff,updatedAt) : undefined,
      new URL(request.url).searchParams.get("applications")==="1" ? personalApplications(staff) : undefined,
    ]);
    const manualPool=process.env.CRM_OFFLINE_MANUAL_LEAD_ENABLED==="true"&&new URL(request.url).searchParams.get("offlineManualLead")==="1"?Array.from({length:new URL(request.url).searchParams.get("offlineManualLeadPool")==="1"&&process.env.CRM_OFFLINE_MANUAL_LEAD_QUEUE_ENABLED==="true"?5:1},()=>randomUUID()):undefined;
    const offlineTaskForms=process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED==="true"&&new URL(request.url).searchParams.get("offlineFollowUps")==="1"?await Promise.all(tasks.filter(task=>task.owner===staff.$id&&task.status==='Open'&&!task.delegatedFrom&&!task.recurrence&&Number.isSafeInteger(task.version)&&task.version>0).map(async task=>{try{const lead=await leadFor(staff,task.leadId);return lead.owner===staff.$id&&!lead.duplicateOf&&!['Archived','Lost','Not eligible'].includes(lead.stage)?{taskId:task.$id,version:task.version,submissionId:randomUUID()}:null;}catch(error){if(error instanceof Response&&[403,404].includes(error.status))return null;throw error;}})):undefined;
    const offlineAppointments=process.env.CRM_OFFLINE_APPOINTMENT_DRAFT_ENABLED==="true"&&process.env.CRM_MOBILE_OFFLINE_APPOINTMENT_DRAFT_ENABLED==="true"&&new URL(request.url).searchParams.get("offlineAppointments")==="1"?await Promise.all(leads.documents.filter(lead=>lead.owner&&!['Archived','Lost','Not eligible'].includes(lead.stage)&&Number.isSafeInteger(lead.version)&&lead.version>0).map(async lead=>{try{const fresh=await leadFor(staff,lead.$id);return fresh.owner&&!fresh.duplicateOf&&fresh.version===lead.version&&!['Archived','Lost','Not eligible'].includes(fresh.stage)?{leadId:fresh.$id,leadVersion:fresh.version,submissionId:randomUUID()}:null;}catch(error){if(error instanceof Response&&[403,404].includes(error.status))return null;throw error;}})):undefined;
    const taskLabels=await taskEnquiries(staff,tasks);
    // The slow parts of a workspace read can span an access change.
    // Do not return the old role's records or offline forms to a changed account.
    const current = await mobileStaff(request);
    allow(current.$id === viewer.staffId && current.role === viewer.role);
    return reply({
      viewer,
      documentExpiryAvailable:process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED==="true"&&process.env.CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED==="true"&&process.env.CRM_DOCUMENT_VERSIONING_ENABLED==="true",
      reminderSummaryAvailable:process.env.CRM_REMINDER_SUMMARY_ENABLED==="true"&&process.env.CRM_MOBILE_REMINDER_SUMMARY_ENABLED==="true",
      checklistTemplateSettingsAvailable:canManage(staff)&&process.env.CRM_CASE_CHECKLISTS_ENABLED==="true"&&process.env.CRM_MOBILE_CHECKLIST_TEMPLATE_SETTINGS_ENABLED==="true",
      partnerSettingsAvailable:canManage(staff)&&process.env.CRM_PARTNER_DIRECTORY_ENABLED==="true"&&process.env.CRM_MOBILE_PARTNER_SETTINGS_ENABLED==="true",
      emailDeliveryAvailable:["owner","admin"].includes(staff.role),
      messageTemplateSettingsAvailable:canManage(staff)&&process.env.CRM_MESSAGE_TEMPLATES_ENABLED==="true"&&process.env.CRM_MOBILE_MESSAGE_TEMPLATE_SETTINGS_ENABLED==="true",
      customFieldSettingsAvailable:canManage(staff)&&process.env.CRM_CUSTOM_FIELDS_ENABLED==="true"&&process.env.CRM_MOBILE_CUSTOM_FIELD_SETTINGS_ENABLED==="true",csvReviewAvailable:["owner","admin"].includes(staff.role)&&process.env.CRM_CSV_REVIEW_ENABLED==="true"&&process.env.CRM_MOBILE_CSV_REVIEW_ENABLED==="true",personalConsultationsAvailable:staff.role==="counselor"&&process.env.CRM_PERSONAL_CONSULTATIONS_ENABLED==="true",routingSpecialtiesAvailable:canManage(staff)&&process.env.CRM_ROUTING_SPECIALTIES_ENABLED==="true"&&process.env.CRM_MOBILE_ROUTING_SPECIALTIES_ENABLED==="true",bulkLeadsAvailable:canManage(staff)&&process.env.CRM_MOBILE_BULK_LEADS_ENABLED==="true",bulkLeadPageAvailable:canManage(staff)&&process.env.CRM_MOBILE_BULK_LEADS_ENABLED==="true",permissionFilterAvailable:process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED==="true"&&process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED==="true"&&process.env.CRM_MOBILE_LEAD_PERMISSION_FILTER_ENABLED==="true",communicationReviewAvailable:process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED==="true"&&process.env.CRM_COMMUNICATION_REVIEW_ENABLED==="true"&&process.env.CRM_MOBILE_COMMUNICATION_REVIEW_ENABLED==="true",intakeFilterAvailable:process.env.CRM_EDUCATION_PROFILE_ENABLED==="true"&&process.env.CRM_INTAKE_FILTER_ENABLED==="true"&&process.env.CRM_MOBILE_INTAKE_FILTER_ENABLED==="true",...(canManage(staff)&&process.env.CRM_DOCUMENT_READINESS_REPORT_ENABLED==="true"&&process.env.CRM_MOBILE_DOCUMENT_READINESS_REPORT_ENABLED==="true"&&process.env.CRM_CASE_CHECKLISTS_ENABLED==="true"&&process.env.CRM_DOCUMENT_VERSIONING_ENABLED==="true"?{documentReadinessAvailable:true}:{}),...(canManage(staff)&&process.env.CRM_APPLICATION_COHORTS_ENABLED==="true"&&process.env.CRM_MOBILE_APPLICATION_COHORTS_ENABLED==="true"?{applicationCohortsAvailable:true}:{}),...(canManage(staff)&&process.env.CRM_COHORT_CONVERSION_ENABLED==="true"&&process.env.CRM_MOBILE_COHORT_CONVERSION_ENABLED==="true"?{cohortConversionAvailable:true}:{}),...(canManage(staff)&&process.env.CRM_STAGE_AGE_REPORT_ENABLED==="true"&&process.env.CRM_MOBILE_STAGE_AGE_REPORT_ENABLED==="true"?{stageAgeReportAvailable:true}:{}),lostReasonReportAvailable:canManage(staff)&&process.env.CRM_LEAD_QUALIFICATION_ENABLED==="true"&&process.env.CRM_LOST_REASON_REPORT_ENABLED==="true"&&process.env.CRM_MOBILE_LOST_REASON_REPORT_ENABLED==="true",nextActionReviewAvailable:canManage(staff)&&process.env.CRM_NEXT_ACTION_ENABLED==="true"&&process.env.CRM_MOBILE_NEXT_ACTION_ENABLED==="true",tagFilterAvailable:process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED==="true"&&process.env.CRM_LEAD_TAG_FILTER_ENABLED==="true"&&process.env.CRM_MOBILE_LEAD_TAG_FILTER_ENABLED==="true",teamFilterAvailable:canManage(staff)&&process.env.CRM_LEAD_TEAM_FILTER_ENABLED==="true"&&process.env.CRM_MOBILE_LEAD_TEAM_FILTER_ENABLED==="true",bulkFollowUpsAvailable:canManage(staff)&&mobileFollowUpBatch(),bulkFollowUpPageAvailable:canManage(staff)&&mobileFollowUpBatch(),sourceDateFilterAvailable:process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED==="true",serviceDestinationFilterAvailable:process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED==="true",tagBulkAvailable:canManage(staff)&&process.env.CRM_LEAD_TAGS_ENABLED==="true"&&process.env.CRM_MOBILE_LEAD_TAGS_ENABLED==="true",inactivitySettingsAvailable:canManage(staff)&&process.env.CRM_INACTIVITY_REVIEW_ENABLED==="true"&&process.env.CRM_MOBILE_INACTIVITY_REVIEW_ENABLED==="true",escalationSettingsAvailable:canManage(staff),claimAvailable:staff.role==="counselor"&&process.env.CRM_LEAD_CLAIM_ENABLED==="true",updatedAt, timezoneProfile, agenda, deadlines, applications,
      ...entryOptions(true),
      ...(manualPool?{offlineManualLead:{...entryOptions(true),staffId:staff.$id,expiresAt:Date.parse(updatedAt)+86400000,submissionId:manualPool[0],...(manualPool.length>1?{submissionIds:manualPool,queueAvailable:true}:{}),services:leadServices,assignment:canManage(staff)?"unassigned":"self"}}:{}),
      ...(process.env.CRM_OFFLINE_LEAD_EDIT_ENABLED==="true"&&new URL(request.url).searchParams.get("offlineLeadEdits")==="1"?{offlineLeadEdits:{staffId:staff.$id,expiresAt:Date.parse(updatedAt)+86400000,stages,forms:leads.documents.filter(lead=>lead.owner===staff.$id&&Number.isSafeInteger(lead.version)&&lead.version>0).map(lead=>({leadId:lead.$id,leadVersion:lead.version,submissionId:randomUUID()}))}}:{}),
      ...(process.env.CRM_OFFLINE_FOLLOW_UP_CREATE_ENABLED==="true"&&new URL(request.url).searchParams.get("offlineCreateFollowUps")==="1"?{offlineCreateFollowUps:{staffId:staff.$id,expiresAt:Date.parse(updatedAt)+86400000,forms:leads.documents.filter(lead=>lead.owner&&!['Archived','Lost','Not eligible'].includes(lead.stage)&&Number.isSafeInteger(lead.version)&&lead.version>0).map(lead=>({leadId:lead.$id,leadVersion:lead.version,submissionId:randomUUID()}))}}:{}),
      ...(offlineAppointments?{offlineAppointments:{staffId:staff.$id,expiresAt:Date.parse(updatedAt)+86400000,...(process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED==='true'&&process.env.CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED==='true'?{serviceTypes:leadServices}:{}),forms:offlineAppointments.filter(form=>form!==null)}}:{}),
      ...(offlineTaskForms?{offlineFollowUps:{staffId:staff.$id,expiresAt:Date.parse(updatedAt)+86400000,forms:offlineTaskForms.filter(form=>form!==null)}}:{}),
      ...(new URL(request.url).searchParams.get("offlineNotes")==="1"?{offlineNotes:{staffId:staff.$id,expiresAt:Date.parse(updatedAt)+86400000,forms:leads.documents.map(lead=>({leadId:lead.$id,submissionId:randomUUID()}))}}:{}),
      ...mobileLeads(leads),
      leadsHaveMore: leads.total > 25,
      tasksHaveMore: hasMore,
      enquiryRemindersAvailable:reminderAccess(current),
      ...(reminderAccess(current)&&process.env.CRM_TASK_DUE_FILTER_ENABLED==="true"?{taskTotalsAvailable:true}:{}),
      taskDueFilterAvailable:process.env.CRM_TASK_DUE_FILTER_ENABLED==="true",
      taskClassificationFilterAvailable:process.env.CRM_TASK_DETAILS_ENABLED==="true"&&process.env.CRM_TASK_CLASSIFICATION_FILTER_ENABLED==="true",
      taskOwnerFilterAvailable:canManage(staff)&&process.env.CRM_TASK_OWNER_FILTER_ENABLED==="true",
      tasks: tasks.map(task=>mobileTask(task,taskLabels)),
    });
  });
}

export function action({ request, params }: ActionFunctionArgs) {
  return mobileRequest(request, async () => {
    if(params.resource==="enquiry-reminder"){
      if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const staff=await mobileStaff(request);
      const text=await (await boundedBody(request,4096,"Reminder")).text();
      let input:unknown;
      try { input=JSON.parse(text); } catch { return reply({error:"Invalid reminder change."},400); }
      return reply(await changeReminder(staff,reminderId(request),input));
    }
    if ((params.resource === "finance" || params.resource?.startsWith("finance-") || params.resource?.startsWith("expense-receipt")) && officeCurrency() === "PKR" && request.headers.get("X-CRM-Finance-Client") !== "currency-aware-v1") { allow(canUseFinance(await mobileStaff(request))); return reply({error:"Finance on this app version is unavailable while currency support is updated. Use the web workspace."},409); }
    if ((params.resource === "finance" && request.method !== "GET" || params.resource === "finance-draft-inspect" || params.resource === "finance-funding" || params.resource === "finance-marketing" || params.resource === "finance-marketing-export" || params.resource === "finance-filtered-export" || params.resource === "finance-month-export" || params.resource === "finance-year-export")) {
      const expected = request.headers.get("X-CRM-Finance-Currency"), currency = officeCurrency();
      if ((expected && expected !== currency) || (currency === "PKR" && expected !== currency)) { allow(canUseFinance(await mobileStaff(request))); return reply({error:"Finance currency changed. Reload before continuing."},409); }
    }
    if(params.resource==='inactivity-settings'){if(process.env.CRM_MOBILE_INACTIVITY_REVIEW_ENABLED!=='true')return reply({error:'Inactivity review is unavailable.'},404);if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);const staff=await mobileStaff(request),raw=await(await boundedBody(request,4096,'Inactivity policy')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='days,enabled,reason,trackingSince,version')return reply({error:'Invalid inactivity policy.'},400);return reply(await saveInactivityPolicy(staff,body));}
    if(params.resource==='document-request-email'){
      if(!documentEmailEnabled(true))return reply({error:"Document email is unavailable."},404);
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request);
      const caseId=recordId(request,"application");
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const raw=await (await boundedBody(request,1500,"Document email")).text();
      let input:unknown;
      try{input=JSON.parse(raw);}catch{return reply({error:"Invalid document email action."},400);}
      const result=await documentEmail(staff,caseId,input,true);
      return reply({...result,caseId});
    }
    if(params.resource==='document-follow-up'){if(process.env.CRM_MOBILE_DOCUMENT_FOLLOWUPS_ENABLED!=='true')return reply({error:'Document follow-ups are unavailable.'},404);if(request.method!=='POST')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);const staff=await mobileStaff(request),raw=await(await boundedBody(request,4096,'Document follow-up')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='caseVersion,category,dueAt,submissionId,version')return reply({error:'Invalid document follow-up.'},400);return reply(await createDocumentFollowUp(staff,recordId(request,'application'),body));}
    if(params.resource==='application-checklist'){if(process.env.CRM_MOBILE_CASE_CHECKLISTS_ENABLED!=='true')return reply({error:'Application checklists are unavailable.'},404);if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);const staff=await mobileStaff(request),raw=await(await boundedBody(request,4096,'Application checklist')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='caseVersion,reason,templateId,templateVersion,version')return reply({error:'Invalid checklist selection.'},400);return reply(await applyApplicationChecklist(staff,recordId(request,'application'),body));}
    if(params.resource==='message-handoff'){if(process.env.CRM_MOBILE_MESSAGE_TEMPLATES_ENABLED!=='true')return reply({error:'Communication templates are unavailable.'},404);if(request.method!=='POST')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);const staff=await mobileStaff(request),raw=await(await boundedBody(request,4096,'Message handoff')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='leadVersion,preferencesVersion,templateId,templateVersion')return reply({error:'Invalid template selection.'},400);return reply(await prepareMessageHandoff(staff,recordId(request,'enquiry'),body));}
    if(params.resource === "offline-follow-up"){
      if(process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED!=="true")return reply({error:"Offline follow-up updates are unavailable."},404);if(request.method!=="POST")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);const staff=await mobileStaff(request),id=recordId(request,"follow-up"),raw=await(await boundedBody(request,8192,"Offline follow-up")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=="intent,outcome,submissionId,version")return reply({error:"Invalid offline follow-up."},400);return reply(await applyOfflineFollowUp(staff,id,body));
    }
    if(params.resource === "bulk-follow-ups"){
      if(!mobileFollowUpBatch())return reply({error:"Bulk follow-ups are unavailable."},404);
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const staff=await mobileStaff(request);
      if(!canManage(staff))return reply({error:"Management access required."},403);
      const raw=await(await boundedBody(request,16384,"Bulk follow-ups")).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||
        !["batchId,dueAt,entries,title","batchId,dueAt,entries,title,view","batchId,dueAt,entries,reminderOffsets,title,view"].includes(Object.keys(body).sort().join(',')))
        return reply({error:"Invalid bulk follow-ups."},400);
      const view=Object.hasOwn(body,"view")?mobileLeadQuery(staff,body.view,true):undefined;
      return reply(await bulkCreateFollowUps(staff,body,()=>mobileStaff(request),view));
    }
    if(params.resource === "lead-handoff"){
      if(process.env.CRM_LEAD_COLLABORATION_ENABLED!=="true"||process.env.CRM_MOBILE_LEAD_COLLABORATION_ENABLED!=="true")return reply({error:"Handoff is unavailable."},404);if(request.method!=="POST")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);const staff=await mobileStaff(request),id=recordId(request,"lead"),raw=await(await boundedBody(request,32768,"Handoff note")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=="object"||Array.isArray(body)||! ["leadVersion,note,recipient,submissionId","leadVersion,note,recipients,submissionId"].includes(Object.keys(body).sort().join(',')))return reply({error:"Invalid handoff."},400);return reply(await addHandoffNote(staff,id,body));
    }
    if(params.resource === "lead-immigration-profile"){
      if(process.env.CRM_IMMIGRATION_PROFILE_ENABLED!=="true"||process.env.CRM_MOBILE_IMMIGRATION_PROFILE_ENABLED!=="true")return reply({error:"Immigration profiles are unavailable."},404);if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);const staff=await mobileStaff(request),id=recordId(request,"lead"),raw=await(await boundedBody(request,65536,"Immigration profile")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=="leadVersion,reason,value,version")return reply({error:"Invalid immigration profile."},400);return reply(await saveImmigrationProfile(staff,id,body));
    }
    if(params.resource === "lead-qualification"){
      if(process.env.CRM_LEAD_QUALIFICATION_ENABLED!=="true"||process.env.CRM_MOBILE_LEAD_QUALIFICATION_ENABLED!=="true")return reply({error:"Qualification is unavailable."},404);if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);const staff=await mobileStaff(request),id=recordId(request,"lead"),raw=await(await boundedBody(request,8192,"Qualification")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=="leadVersion,reason,value,version")return reply({error:"Invalid qualification."},400);return reply(await saveQualification(staff,id,body));
    }
    if(params.resource === "routing-specialties"){
      if(process.env.CRM_ROUTING_SPECIALTIES_ENABLED!=="true"||process.env.CRM_MOBILE_ROUTING_SPECIALTIES_ENABLED!=="true")return reply({error:"Routing specialties are unavailable."},404);if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);const staff=await mobileStaff(request),raw=await(await boundedBody(request,8192,"Routing specialties")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=="expected,reason,value")return reply({error:"Invalid routing specialties."},400);if(body.value&&typeof body.value==='object'&&Object.hasOwn(body.value,'branches')&&process.env.CRM_MOBILE_ROUTING_BRANCH_ENABLED!=='true')return reply({error:'Branch matching is unavailable.'},404);return reply(await saveRoutingSpecialties(staff,recordId(request,'staff'),body));
    }
    if (params.resource === "leads-bulk-page") {
      if(process.env.CRM_MOBILE_BULK_LEADS_ENABLED!=="true"&&!mobileFollowUpBatch())return reply({error:"Bulk enquiry updates are unavailable."},404);
      if(request.method!=="POST" || !isJson(request))return reply({error:"Use a JSON POST."},405);
      const staff=await mobileStaff(request);
      if(!canManage(staff))return reply({error:"Management access required."},403);
      const raw=await (await boundedBody(request,8192,"Review page")).text();
      const view=mobileLeadQuery(staff,await Promise.resolve(raw).then(JSON.parse).catch(()=>null),true);
      const result=await readLeadPage(staff,view);
      return reply({
        page:view.page, stages:stageChoices, priorities,
        ...(mobileFollowUpBatch()?{followUpBatchId:randomUUID(),reminderOffsetsAvailable:process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED==="true"}:{}),
        leads:result.documents.map(row=>({id:row.$id,name:row.name,stage:row.stage,
          priority:row.priority||"Normal",ownerId:row.owner||"",leadVersion:row.version})),
      });
    }
    if(params.resource === "leads-bulk"){
      if(process.env.CRM_MOBILE_BULK_LEADS_ENABLED!=="true")return reply({error:"Bulk enquiry updates are unavailable."},404);if(request.method!=="POST")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);const staff=await mobileStaff(request),raw=await(await boundedBody(request,16384,"Bulk enquiry updates")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||!["entries,owner,priority,reason,stage","entries,owner,priority,reason,stage,view"].includes(Object.keys(body).sort().join(','))||!Array.isArray(body.entries)||!body.entries.length||body.entries.length>10||body.entries.some((entry:unknown)=>!entry||typeof entry!=="object"||Array.isArray(entry)||Object.keys(entry).sort().join(',')!=="id,leadVersion"||typeof (entry as {id?:unknown}).id!=="string"||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test((entry as {id:string}).id)||!Number.isSafeInteger((entry as {leadVersion?:unknown}).leadVersion)||(entry as {leadVersion:number}).leadVersion<1)||new Set(body.entries.map((entry:{id:string})=>entry.id)).size!==body.entries.length||[body.owner,body.priority,body.reason,body.stage].some(value=>typeof value!=="string")||body.owner.length>36||body.priority.length>20||body.stage.length>50||body.reason.length>2000)return reply({error:"Invalid bulk enquiry update."},400);
      if (!canManage(staff)) return reply({error:"Management access required."},403);
      const view=Object.hasOwn(body,"view")?mobileLeadQuery(staff,body.view,true):undefined;
      const form=new FormData();
      if(view) {
        form.set("permission",view.permission);
        form.set("tag",view.tag);
        form.set("intake",view.intake);
      }
      form.set("bulkOwner",body.owner);form.set("bulkPriority",body.priority);form.set("bulkStage",body.stage);form.set("reason",body.reason);for(const entry of body.entries)form.append("selected",`${entry.id}:${entry.leadVersion}`);return reply({results:await bulkUpdateLeads(staff,form,{refresh:()=>mobileStaff(request),view})});
    }
    if(params.resource === "lead-tags-bulk"){
      if(process.env.CRM_LEAD_TAGS_ENABLED!=="true"||process.env.CRM_MOBILE_LEAD_TAGS_ENABLED!=="true")return reply({error:"Tags are unavailable."},404);if(request.method!=="POST")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);const staff=await mobileStaff(request),raw=await(await boundedBody(request,8192,"Bulk tags")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=="entries,operation,reason,tag")return reply({error:"Invalid bulk tag change."},400);return reply(await bulkChangeLeadTags(staff,body.entries,body.operation,body.tag,body.reason,()=>mobileStaff(request)));
    }
    if(params.resource === "lead-tags"){
      if(process.env.CRM_LEAD_TAGS_ENABLED!=="true"||process.env.CRM_MOBILE_LEAD_TAGS_ENABLED!=="true")return reply({error:"Tags are unavailable."},404);if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);const staff=await mobileStaff(request),id=recordId(request,"lead"),raw=await(await boundedBody(request,8192,"Tag change")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=="leadVersion,operation,reason,tag,version"||!Number.isSafeInteger(body.version))return reply({error:"Invalid tag change."},400);return reply(await changeLeadTag(staff,id,body));
    }
    if(params.resource==='article-bulk-archive'){
      if(process.env.CRM_ARTICLE_BULK_ARCHIVE_ENABLED!=='true'||process.env.CRM_MOBILE_ARTICLE_BULK_ARCHIVE_ENABLED!=='true')return reply({error:'Bulk archive is not enabled.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),raw=await(await boundedBody(request,4096,'Bulk archive')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).join(',')!=='entries'||!Array.isArray(body.entries))return reply({error:'Invalid archive selection.'},400);
      return reply(await bulkArchiveArticles(staff,body.entries,refresh));
    }
    if(params.resource==='article-visual-preview'){
      if(process.env.CRM_MOBILE_ARTICLE_VISUAL_ENABLED!=='true')return reply({error:'Visual editing is not enabled.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article');
      const body=await boundedBody(request,2*1024*1024,'Article preview').then(blob=>blob.text()).then(text=>{try{return JSON.parse(text);}catch{return null;}});
      if(!body||typeof body!=='object'||Array.isArray(body)||!Number.isSafeInteger(body.version))return reply({error:'Invalid preview.'},400);
      const keys=Object.keys(body).sort().join(',');
      if(keys==='changes,version'&&Array.isArray(body.changes))return reply(await previewMobileVisual(staff,id,body.version,body.changes,refresh));
      if(keys!=='operation,version'||!body.operation||typeof body.operation!=='object'||Array.isArray(body.operation))return reply({error:'Choose one change to preview.'},400);
      if(['video','video-edit','video-delete'].includes(body.operation.type)&&process.env.CRM_MOBILE_ARTICLE_VIDEO_ENABLED!=='true')return reply({error:'Video insertion is unavailable.'},404);
      return reply(await previewMobileVisual(staff,id,body.version,[],refresh,body.operation as VisualStructureOperation));
    }
    if(params.resource==='article-visual-structure'){
      if(process.env.CRM_MOBILE_ARTICLE_VISUAL_ENABLED!=='true')return reply({error:'Visual editing is not enabled.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,1024*1024,'Article block')).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==2||!Number.isSafeInteger(body.version)||!body.operation||typeof body.operation!=='object'||Array.isArray(body.operation))return reply({error:'Invalid block operation.'},400);
      if(['video','video-edit','video-delete'].includes(body.operation.type)&&process.env.CRM_MOBILE_ARTICLE_VIDEO_ENABLED!=='true')return reply({error:'Video insertion is unavailable.'},404);
      return reply(await updateMobileVisualBlocks(staff,id,body.version,[],refresh,body.operation as VisualStructureOperation));
    }
    if(params.resource==='article-visual-blocks'){
      if(process.env.CRM_MOBILE_ARTICLE_VISUAL_ENABLED!=='true')return reply({error:'Visual editing is not enabled.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,2*1024*1024,'Article blocks')).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==2||!Number.isSafeInteger(body.version)||!Array.isArray(body.changes))return reply({error:'Invalid article blocks.'},400);
      return reply(await updateMobileVisualBlocks(staff,id,body.version,body.changes,refresh));
    }
    if(params.resource==='article-body'||params.resource==='article-body-preview'){
      if(process.env.CRM_MOBILE_ARTICLE_BODY_ENABLED!=='true')return reply({error:'Article editing is not enabled.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,2*1024*1024,'Article content')).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null),keys=params.resource==='article-body'?['version','body','acceptSanitization']:['version','body'];
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==keys.length||keys.some(key=>!Object.hasOwn(body,key))||!Number.isSafeInteger(body.version)||body.version<1||typeof body.body!=='string'||body.body.length>500000)return reply({error:'Invalid article content.'},400);
      if(params.resource==='article-body')return reply(await updateMobileBody(staff,id,body as MobileBodyInput,refresh));
      const current=await mobileBodySource(staff,refresh,id);if(current.version!==body.version)return reply({error:'This article changed. Reload before previewing.'},409);
      const sanitized=safeArticle(body.body);return reply({bodyVersion:1,body:mobileArticleBlocks(sanitized),sanitizedChanged:sanitized!==body.body,sourceNeedsReview:current.sourceNeedsReview});
    }
    if(params.resource==='article-media-visibility'){
      if(process.env.CRM_MOBILE_ARTICLE_MEDIA_LIBRARY_ENABLED!=='true')return reply({error:'Image library is not enabled.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'image'),raw=await(await boundedBody(request,2048,'Image visibility')).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==2||typeof body.published!=='boolean'||typeof body.expected!=='boolean')return reply({error:'Invalid image visibility fields.'},400);
      return reply(await setMobileMediaVisibility(staff,id,body.published,body.expected,refresh));
    }
    if(params.resource==='article-media-upload'){
      if(process.env.CRM_MOBILE_ARTICLE_MEDIA_UPLOAD_ENABLED!=='true')return reply({error:'Image upload is not enabled.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
      const refresh=()=>mobileStaff(request),staff=await refresh(),form=await mediaForm(request),keys=['submissionId','file','alt','caption'];
      if([...form.keys()].length!==keys.length||keys.some(key=>form.getAll(key).length!==1))return reply({error:'Invalid image upload fields.'},400);
      const file=form.get('file'),alt=form.get('alt'),caption=form.get('caption'),submissionId=form.get('submissionId');
      if(!(file instanceof File)||typeof alt!=='string'||typeof caption!=='string'||typeof submissionId!=='string')return reply({error:'Invalid image upload fields.'},400);
      return reply(await uploadMobileMedia(staff,file,alt,caption,submissionId,refresh));
    }
    if(params.resource==='article-cover'){
      if(process.env.CRM_MOBILE_ARTICLE_COVER_ENABLED!=='true')return reply({error:'Article cover selection is not enabled.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,2048,'Article cover')).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==2||typeof body.mediaId!=='string'||!Number.isSafeInteger(body.version))return reply({error:'Invalid cover fields.'},400);
      return reply(await setMobileCover(staff,id,body.mediaId,body.version,refresh));
    }
    if(params.resource==='article-restore'){
      if(process.env.CRM_MOBILE_ARTICLE_REVISIONS_ENABLED!=='true')return reply({error:'Article history is not enabled.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,2048,'Article restore')).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(key=>!['revisionId','version','restoreEditorial','restoreSocial','restoreCanonical'].includes(key))||typeof body.revisionId!=='string'||!Number.isSafeInteger(body.version)||body.restoreEditorial!==undefined&&typeof body.restoreEditorial!=='boolean'||body.restoreSocial!==undefined&&typeof body.restoreSocial!=='boolean'||body.restoreCanonical!==undefined&&typeof body.restoreCanonical!=='boolean')return reply({error:'Invalid revision fields.'},400);
      return reply(await restoreMobilePost(staff,id,body.revisionId,body.version,refresh,body.restoreEditorial===true,body.restoreSocial===true,body.restoreCanonical===true));
    }
    if(params.resource==='article-recovery-visual'){
      if(process.env.CRM_ARTICLE_RECOVERY_ENABLED!=='true'||process.env.CRM_MOBILE_ARTICLE_RECOVERY_ENABLED!=='true'||process.env.CRM_MOBILE_ARTICLE_VISUAL_ENABLED!=='true'||process.env.CRM_MOBILE_ARTICLE_VISUAL_RECOVERY_ENABLED!=='true')return reply({error:'Visual recovery is not enabled.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,2*1024*1024,'Visual recovery')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||!['changes,postVersion,previousChanges,revision','changes,form,postVersion,previousChanges,revision'].includes(Object.keys(body).sort().join(','))||!Number.isSafeInteger(body.postVersion)||!Number.isSafeInteger(body.revision))return reply({error:'Invalid visual recovery.'},400);
      return reply(await saveVisualArticleRecovery(staff,id,body.postVersion,body.revision,body.changes,body.previousChanges,refresh,body.form));
    }
    if(params.resource==='article-recovery-metadata'){
      if(process.env.CRM_ARTICLE_RECOVERY_ENABLED!=='true'||process.env.CRM_MOBILE_ARTICLE_RECOVERY_ENABLED!=='true'||process.env.CRM_MOBILE_ARTICLE_METADATA_RECOVERY_ENABLED!=='true'||process.env.CRM_MOBILE_ARTICLE_METADATA_ENABLED!=='true')return reply({error:'Article recovery is not enabled.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,32768,'Recovery details')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='details,postVersion,revision'||!Number.isSafeInteger(body.postVersion)||!Number.isSafeInteger(body.revision))return reply({error:'Invalid recovery details.'},400);
      return reply(await saveArticleRecoveryMetadata(staff,id,body.postVersion,body.revision,body.details,refresh));
    }
    if(params.resource==='article-recovery-body'){
      if(process.env.CRM_ARTICLE_RECOVERY_ENABLED!=='true'||process.env.CRM_MOBILE_ARTICLE_RECOVERY_ENABLED!=='true')return reply({error:'Article recovery is not enabled.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,2*1024*1024,'Recovery content')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='body,postVersion,revision'||!Number.isSafeInteger(body.postVersion)||!Number.isSafeInteger(body.revision)||typeof body.body!=='string')return reply({error:'Invalid recovery content.'},400);
      return reply(await saveArticleRecoveryBody(staff,id,body.postVersion,body.revision,body.body,refresh));
    }
    if(params.resource==='article-recovery'){
      if(process.env.CRM_ARTICLE_RECOVERY_ENABLED!=='true'||process.env.CRM_MOBILE_ARTICLE_RECOVERY_ENABLED!=='true')return reply({error:'Article recovery is not enabled.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,1024,'Recovery discard')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='intent,revision'||body.intent!=='discard'||!Number.isSafeInteger(body.revision))return reply({error:'Invalid recovery discard.'},400);
      return reply(await discardArticleRecovery(staff,id,body.revision,refresh));
    }
    if(params.resource==='article-canonical'){
      if(process.env.CRM_ARTICLE_CANONICAL_ENABLED!=='true')return reply({error:'Canonical setting is not enabled.'},404);if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,4096,'Canonical setting')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==2||!Number.isSafeInteger(body.version)||typeof body.canonical!=='string')return reply({error:'Invalid canonical setting.'},400);return reply(await updateArticleCanonical(staff,id,body.version,body.canonical,refresh));
    }
    if(params.resource==='article-social'){
      if(process.env.CRM_ARTICLE_SOCIAL_ENABLED!=='true')return reply({error:'Social metadata is not enabled.'},404);if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,16384,'Social metadata')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==2||!Number.isSafeInteger(body.version)||!body.values||typeof body.values!=='object')return reply({error:'Invalid social metadata.'},400);return reply(await updateArticleSocial(staff,id,body.version,body.values,refresh));
    }
    if(params.resource==='article-image-details'){
      if(process.env.CRM_ARTICLE_IMAGE_DETAILS_ENABLED!=='true')return reply({error:'Image description is not enabled.'},404);if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,8192,'Image description')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==3||!Number.isSafeInteger(body.version)||typeof body.alt!=='string'||typeof body.caption!=='string')return reply({error:'Invalid image description.'},400);return reply(await updateArticleImageDetails(staff,id,body.version,body.alt,body.caption,refresh));
    }
    if(params.resource==='article-featured'){
      if(process.env.CRM_ARTICLE_FEATURED_ENABLED!=='true')return reply({error:'Featured setting is not enabled.'},404);if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,1024,'Featured setting')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==2||!Number.isSafeInteger(body.version)||typeof body.featured!=='boolean')return reply({error:'Invalid featured setting.'},400);return reply(await updateArticleFeatured(staff,id,body.version,body.featured,refresh));
    }
    if(params.resource==='article-tags'){
      if(process.env.CRM_ARTICLE_TAGS_ENABLED!=='true')return reply({error:'Article tags are not enabled.'},404);if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,4096,'Article tags')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==2||!Number.isSafeInteger(body.version)||!body.operation||typeof body.operation!=='object')return reply({error:'Invalid tag fields.'},400);return reply(await updateArticleTags(staff,id,body.version,body.operation,refresh));
    }
    if(params.resource==='article-duplicate'){
      if(process.env.CRM_ARTICLE_DUPLICATE_ENABLED!=='true')return reply({error:'Article duplication is not enabled.'},404);if(request.method!=='POST')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,4096,'Article duplication')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null),keys=['submissionId','version','title','slug'];
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==keys.length||keys.some(key=>!Object.hasOwn(body,key)))return reply({error:'Invalid duplication fields.'},400);return reply(await duplicatePost(staff,id,body,refresh));
    }
    if(params.resource==='article-create'){
      if(process.env.CRM_MOBILE_ARTICLE_CREATE_ENABLED!=='true')return reply({error:'Article creation is not enabled.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),raw=await(await boundedBody(request,65536,'Article creation')).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null),keys=['submissionId','title','slug','section','text'];
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==keys.length||keys.some(key=>!Object.hasOwn(body,key)))return reply({error:'Invalid article fields.'},400);
      return reply(await createMobilePost(staff,body as MobileCreateInput,refresh));
    }
    if(params.resource==='article-append'){
      if(process.env.CRM_MOBILE_ARTICLE_APPEND_ENABLED!=='true')return reply({error:'Article content editing is not enabled.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,65536,'Article content')).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null),keys=['version','heading','text'];
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==keys.length||keys.some(key=>!Object.hasOwn(body,key)))return reply({error:'Invalid article content.'},400);
      return reply(await appendMobileContent(staff,id,body as MobileAppendInput,refresh));
    }
    if(params.resource==='article-review'){
      if(process.env.CRM_MOBILE_ARTICLE_PUBLICATION_ENABLED!=='true')return reply({error:'Editorial review is not enabled.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article');
      const body=await boundedBody(request,2048,'Article review').then(blob=>blob.text()).then(text=>{try{return JSON.parse(text);}catch{return null;}});
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==1||!Object.hasOwn(body,'version')||!Number.isSafeInteger(body.version))return reply({error:'A current article version is required.'},400);
      return reply(await requestEditorialReview(staff,id,{version:body.version},refresh));
    }
    if(params.resource==='article-publication'){
      if(process.env.CRM_MOBILE_ARTICLE_PUBLICATION_ENABLED!=='true')return reply({error:'Article publication is not enabled.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,2048,'Article publication')).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null),keys=['version','status','publishedAt'];
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==keys.length||keys.some(key=>!Object.hasOwn(body,key)))return reply({error:'Invalid publication fields.'},400);
      return reply(await updateMobilePublication(staff,id,body as MobilePublicationInput,refresh));
    }
    if(params.resource==='article-metadata'){
      if(process.env.CRM_MOBILE_ARTICLE_METADATA_ENABLED!=='true')return reply({error:'Article editing is not enabled.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),staff=await refresh(),id=recordId(request,'article'),raw=await(await boundedBody(request,16384,'Article metadata')).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null),keys=['version','title','excerpt','metaTitle','metaDescription','author'];
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==keys.length||keys.some(key=>!Object.hasOwn(body,key)))return reply({error:'Invalid article fields.'},400);
      return reply(await updateMobileMetadata(staff,id,body as MobileMetadataInput,refresh));
    }
    if(params.resource === "duplicate-linked-move"){
      if(process.env.CRM_MOBILE_DUPLICATE_REVIEW_ENABLED!=="true")return reply({error:"Duplicate review is not enabled."},404);
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request);if(!canManage(staff))return reply({error:"Management access required."},403);
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const body=await(await boundedBody(request,4096,"Duplicate linked record move")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||typeof body.kind!=="string"||typeof body.target!=="string"||typeof body.recordId!=="string"||typeof body.reason!=="string"||!Number.isSafeInteger(body.version)||!Number.isSafeInteger(body.targetVersion)||(body.kind!=="consultation"&&!Number.isSafeInteger(body.recordVersion)))return reply({error:"Invalid duplicate linked record move."},400);
      if(!duplicateLinkedEnabled(body.kind))return reply({error:"This linked record move is not enabled."},404);
      const form=new FormData();for(const [key,value] of Object.entries({retainedEnquiry:body.target,reason:body.reason,version:body.version,targetVersion:body.targetVersion}))form.set(key,String(value));
      if(body.kind==="consultation"){form.set("consultationId",body.recordId);await moveDuplicateConsultation(staff,id,form);}
      else if(body.kind==="application"){form.set("applicationId",body.recordId);form.set("applicationVersion",String(body.recordVersion));await moveDuplicateApplication(staff,id,form);}
      else if(body.kind==="appointment"){form.set("appointmentId",body.recordId);form.set("appointmentVersion",String(body.recordVersion));await moveDuplicateAppointment(staff,id,form);}
      else if(body.kind==="document"){form.set("documentId",body.recordId);form.set("documentVersion",String(body.recordVersion));await moveDuplicateDocument(staff,id,form);}
      else {form.set("referenceId",body.recordId);form.set("referenceVersion",String(body.recordVersion));await repointDuplicateReference(staff,id,form);}
      return reply({saved:true});
    }
    if(params.resource === "duplicate-immigration-copy"){
      if(process.env.CRM_MOBILE_DUPLICATE_REVIEW_ENABLED!=="true"||process.env.CRM_MOBILE_DUPLICATE_IMMIGRATION_REVIEW_ENABLED!=="true")return reply({error:"Duplicate immigration review is not enabled."},404);
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request);if(!canManage(staff))return reply({error:"Management access required."},403);
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const body=await(await boundedBody(request,4096,"Duplicate immigration review")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||typeof body.retainedId!=="string"||typeof body.reason!=="string"||!Array.isArray(body.selected)||![body.sourceLeadVersion,body.retainedLeadVersion,body.sourceProfileVersion,body.retainedProfileVersion].every(Number.isSafeInteger))return reply({error:"Invalid immigration review."},400);
      await copyDuplicateImmigration(staff,id,body);return reply({saved:true});
    }
    if(params.resource === "duplicate-education-copy"){
      if(process.env.CRM_MOBILE_DUPLICATE_REVIEW_ENABLED!=="true"||process.env.CRM_MOBILE_DUPLICATE_EDUCATION_REVIEW_ENABLED!=="true")return reply({error:"Duplicate education review is not enabled."},404);
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request);if(!canManage(staff))return reply({error:"Management access required."},403);
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const body=await(await boundedBody(request,4096,"Duplicate education review")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||typeof body.retainedId!=="string"||typeof body.reason!=="string"||!Array.isArray(body.selected)||![body.sourceLeadVersion,body.retainedLeadVersion,body.sourceProfileVersion,body.retainedProfileVersion].every(Number.isSafeInteger))return reply({error:"Invalid education review."},400);
      await copyDuplicateEducation(staff,id,body);return reply({saved:true});
    }
    if(params.resource === "duplicate-tag-copy"){
      if(process.env.CRM_MOBILE_DUPLICATE_REVIEW_ENABLED!=="true"||process.env.CRM_MOBILE_DUPLICATE_TAG_REVIEW_ENABLED!=="true")return reply({error:"Duplicate tag review is not enabled."},404);
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request);if(!canManage(staff))return reply({error:"Management access required."},403);
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const body=await(await boundedBody(request,4096,"Duplicate tag copy")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||typeof body.retainedId!=="string"||typeof body.reason!=="string"||!Array.isArray(body.selected)||![body.sourceLeadVersion,body.retainedLeadVersion,body.sourceTagVersion,body.retainedTagVersion].every(Number.isSafeInteger))return reply({error:"Invalid duplicate tag review."},400);
      await copyDuplicateTags(staff,id,body);return reply({saved:true});
    }
    if(params.resource === "duplicate-field-decision"){
      if(process.env.CRM_MOBILE_DUPLICATE_REVIEW_ENABLED!=="true"||process.env.CRM_MOBILE_DUPLICATE_FIELDS_ENABLED!=="true")return reply({error:"Duplicate field decisions are not enabled."},404);
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request);if(!canManage(staff))return reply({error:"Management access required."},403);
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const body=await(await boundedBody(request,4096,"Duplicate field decision")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||!["priority","followUp","stage"].includes(body.kind)||!["source","retained"].includes(body.choice)||typeof body.target!=="string"||typeof body.reason!=="string"||!Number.isSafeInteger(body.version)||!Number.isSafeInteger(body.targetVersion))return reply({error:"Invalid duplicate field decision."},400);
      if(body.kind==="stage"&&process.env.CRM_MOBILE_DUPLICATE_STAGE_REVIEW_ENABLED!=="true")return reply({error:"Duplicate stage review is not enabled."},404);
      const form=new FormData();for(const [key,value] of Object.entries({retainedEnquiry:body.target,reason:body.reason,version:body.version,targetVersion:body.targetVersion,[body.kind==="priority"?"priorityChoice":body.kind==="stage"?"stageChoice":"dateChoice"]:body.choice}))form.set(key,String(value));
      if(body.kind==="priority")await reconcileDuplicatePriority(staff,id,form);else if(body.kind==="stage")await reconcileDuplicateStage(staff,id,form);else await reconcileDuplicateFollowUp(staff,id,form);
      return reply({saved:true});
    }
    if(params.resource === "duplicate-task-move"){
      if(process.env.CRM_MOBILE_DUPLICATE_REVIEW_ENABLED!=="true"||process.env.CRM_MOBILE_DUPLICATE_TASK_MOVE_ENABLED!=="true")return reply({error:"Duplicate task movement is not enabled."},404);
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request);if(!canManage(staff))return reply({error:"Management access required."},403);
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const body=await(await boundedBody(request,4096,"Duplicate follow-up move")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||typeof body.target!=="string"||typeof body.taskId!=="string"||typeof body.reason!=="string"||![body.version,body.targetVersion,body.taskVersion].every(Number.isSafeInteger))return reply({error:"Invalid duplicate follow-up move."},400);
      const form=new FormData();for(const [key,value] of Object.entries({retainedEnquiry:body.target,taskId:body.taskId,reason:body.reason,version:body.version,targetVersion:body.targetVersion,taskVersion:body.taskVersion}))form.set(key,String(value));
      await moveDuplicateTask(staff,id,form);return reply({saved:true});
    }
    if(params.resource === "duplicate-archive"){
      if(process.env.CRM_MOBILE_DUPLICATE_REVIEW_ENABLED!=="true")return reply({error:"Duplicate review is not enabled."},404);
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request);if(!canManage(staff))return reply({error:"Management access required."},403);
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const body=await(await boundedBody(request,4096,"Duplicate decision")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||typeof body.target!=="string"||typeof body.reason!=="string"||!Number.isSafeInteger(body.version)||!Number.isSafeInteger(body.targetVersion))return reply({error:"Invalid duplicate decision."},400);
      const form=new FormData();for(const [key,value] of Object.entries({intent:"mark-duplicate",retainedEnquiry:body.target,reason:body.reason,version:body.version,targetVersion:body.targetVersion}))form.set(key,String(value));
      await resolveDuplicate(staff,id,form);return reply({saved:true});
    }
    if(params.resource === "claim-enquiry"){
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);const staff=await mobileStaff(request),id=recordId(request);if(!isJson(request))return reply({error:"Expected JSON."},415);
      const body=await(await boundedBody(request,1024,"Claim")).text().then(JSON.parse).catch(()=>null);if(!body||!Number.isSafeInteger(body.version))return reply({error:"Invalid claim version."},400);return reply(await claimEnquiry(staff,id,body.version));
    }

    if(params.resource==="note-history"){
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request),noteId=new URL(request.url).searchParams.get("note")||"";
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const body=await(await boundedBody(request,24576,"Note correction")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body.note!=="string"||typeof body.reason!=="string"||!Number.isSafeInteger(body.version)||body.version<0)return reply({error:"Invalid note correction."},400);
      const form=new FormData();for(const key of ["note","reason","version"])form.set(key,String(body[key]));await correctNote(staff,id,noteId,form);return reply({saved:true});
    }
    if(params.resource==="expense-receipt-upload"){
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request);await nativeExpenseReceipt(staff,id);
      const form=await boundedUploadForm(request,receiptLimit+65536,"Receipt"),file=form.get("receipt"),submissionId=form.get("submissionId");
      if(!(file instanceof File)||typeof submissionId!=="string")return reply({error:"Choose a receipt and current submission."},400);
      await attachExpenseReceipt(staff,id,file,submissionId);return reply({saved:true});
    }
    if(params.resource === "counselor-leave"){
      if(process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_ENABLED!=="true")return reply({error:"Leave settings are unavailable."},404);
      if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);
      const staff=await mobileStaff(request),body=await(await boundedBody(request,4096,"Leave")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=="expected,ranges")return reply({error:"Invalid leave dates."},400);
      return reply(await saveCounselorLeave(staff,body));
    }
    if(params.resource === "counselor-availability"){
      if(process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_ENABLED!=="true")return reply({error:"Availability settings are unavailable."},404);
      if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);
      const staff=await mobileStaff(request),body=await(await boundedBody(request,4096,"Availability")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||!["expected,schedule","expected,overnightSupported,schedule"].includes(Object.keys(body).sort().join(',')))return reply({error:"Invalid availability."},400);
      return reply(await saveCounselorAvailability(staff,body));
    }
    if(params.resource === "staff-timezone"){
      if(process.env.CRM_MOBILE_STAFF_TIMEZONE_ENABLED!=="true")return reply({error:"Display timezone settings are unavailable."},404);
      if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);
      const staff=await staffForSession(sessionFrom(request)),body=await(await boundedBody(request,512,"Display timezone")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=="expected,timezone")return reply({error:"Invalid timezone preference."},400);
      return reply(await saveStaffTimezone(staff,body));
    }
    if(params.resource === "overdue-digest-preference"){
      if(process.env.CRM_MOBILE_OVERDUE_DIGEST_ENABLED!=="true")return reply({error:"Digest preference is unavailable."},404);
      if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);
      const staff=await mobileStaff(request),body=await(await boundedBody(request,128,"Digest preference")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).join(',')!=="value")return reply({error:"Invalid digest preference."},400);
      await saveDigestPreference(staff,body.value);return reply({saved:true});
    }
    if(params.resource === "next-action-task-repair"){if(process.env.CRM_MOBILE_NEXT_ACTION_ENABLED!=="true")return reply({error:"Follow-up repair is unavailable."},404);if(request.method!=="POST")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);const staff=await mobileStaff(request),id=recordId(request,"enquiry");if(!canManage(staff))return reply({error:"Management access required."},403);const body=await(await boundedBody(request,4096,"Follow-up repair")).text().then(JSON.parse).catch(()=>null);if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=="leadVersion,reason,taskId,taskVersion")return reply({error:"Invalid follow-up repair."},400);return reply(await repairNextActionTask(staff,id,body));}
    if(params.resource === "next-action-appointment-repair"){
      if(process.env.CRM_MOBILE_NEXT_ACTION_ENABLED!=="true")return reply({error:"Appointment repair is unavailable."},404);if(request.method!=="POST")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);const staff=await mobileStaff(request),id=recordId(request,"enquiry");if(!canManage(staff))return reply({error:"Management access required."},403);const body=await(await boundedBody(request,4096,"Appointment repair")).text().then(JSON.parse).catch(()=>null);if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=="appointmentId,appointmentVersion,leadVersion,reason")return reply({error:"Invalid appointment repair."},400);return reply(await reconcileAppointmentAssignment(staff,id,body));
    }
    if(params.resource === "next-action"){
      if(process.env.CRM_MOBILE_NEXT_ACTION_ENABLED!=="true")return reply({error:"Next-action guidance is unavailable."},404);
      if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);
      const staff=await mobileStaff(request),id=recordId(request,"enquiry"),body=await(await boundedBody(request,4096,"Next-action exception")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=="active,expiresAt,reason,version")return reply({error:"Invalid exception."},400);
      await saveNextActionException(staff,id,body);return reply({saved:true});
    }
    if(params.resource === "lead-education-profile"){
      if(process.env.CRM_EDUCATION_PROFILE_ENABLED!=="true"||process.env.CRM_MOBILE_EDUCATION_PROFILE_ENABLED!=="true")return reply({error:"Education profiles are unavailable."},404);if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);const staff=await mobileStaff(request),id=recordId(request,"lead"),raw=await(await boundedBody(request,65536,"Education profile")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=="leadVersion,reason,value,version")return reply({error:"Invalid education profile."},400);return reply(await saveEducationProfile(staff,id,body));
    }
    if(params.resource === "lead-communication"){
      if(process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED!=="true"||process.env.CRM_MOBILE_COMMUNICATION_PREFERENCES_ENABLED!=="true")return reply({error:"Communication preferences are unavailable."},404);if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);const staff=await mobileStaff(request),id=recordId(request,"lead"),raw=await(await boundedBody(request,8192,"Communication preferences")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=="leadVersion,reason,value,version")return reply({error:"Invalid communication preferences."},400);return reply(await saveCommunication(staff,id,body));
    }
    if(params.resource === "finance-filtered-export"){
      if(process.env.CRM_MOBILE_FINANCE_EXPORT_ENABLED!=="true"||process.env.CRM_MOBILE_FINANCE_FILTERED_EXPORT_ENABLED!=="true")return reply({error:"Finance export is unavailable."},404);if(request.method!=="POST")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);const raw=await(await boundedBody(request,2048,"Finance export")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body.month!=="string"||!body.filters||typeof body.filters!=="object"||Array.isArray(body.filters))return reply({error:"Invalid expense filters."},400);const refresh=()=>mobileStaff(request),staff=await refresh(),result=await exportExpenses(staff,body.month,refresh,body.filters);return reply({csv:await result.text()});
    }
    if(params.resource === "custom-field-settings"){
      if(process.env.CRM_CUSTOM_FIELDS_ENABLED!=="true"||process.env.CRM_MOBILE_CUSTOM_FIELD_SETTINGS_ENABLED!=="true")return reply({error:"Custom field settings are unavailable."},404);
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:"Management access required."},403);if(!isJson(request))return reply({error:"Expected JSON."},415);const raw=await(await boundedBody(request,16384,"Custom field settings")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body))return reply({error:"Invalid field settings."},400);
      if(body.action==='create'&&typeof body.label==='string'&&typeof body.kind==='string'&&typeof body.visibility==='string'&&Array.isArray(body.choices)){await createCustomDefinition(staff,{label:body.label,kind:body.kind,visibility:body.visibility,choices:body.choices,requiredStages:body.requiredStages});return reply({success:true});}
      if(body.action==='edit'&&typeof body.id==='string'&&Number.isSafeInteger(body.version)&&typeof body.label==='string'&&typeof body.visibility==='string'&&Array.isArray(body.choices)&&Array.isArray(body.requiredStages)){await editCustomDefinition(staff,body.id,body.version,{label:body.label,visibility:body.visibility,choices:body.choices,requiredStages:body.requiredStages});return reply({success:true});}
      if(body.action==='toggle'&&typeof body.id==='string'&&Number.isSafeInteger(body.version)&&typeof body.active==='boolean'){await setCustomFieldActive(staff,body.id,body.version,body.active);return reply({success:true});}return reply({error:"Invalid field settings."},400);
    }
    if(params.resource === "lead-custom-fields"){
      if(process.env.CRM_CUSTOM_FIELDS_ENABLED!=="true"||process.env.CRM_MOBILE_CUSTOM_FIELDS_ENABLED!=="true")return reply({error:"Custom fields are unavailable."},404);if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);const staff=await mobileStaff(request),id=recordId(request,"lead"),raw=await(await boundedBody(request,8192,"Custom field")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=="definitionVersion,fieldId,leadVersion,value,version")return reply({error:"Invalid custom field."},400);return reply(await setCustomFieldValue(staff,id,body));
    }
    if(params.resource === "contact-master"){
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request);if(!isJson(request))return reply({error:"Expected JSON."},415);
      const body=await(await boundedBody(request,12288,"Contact correction")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||!["group","name","email","phone","reason"].every(key=>typeof body[key]==="string")||!Number.isSafeInteger(body.version)||body.version<0||!Number.isSafeInteger(body.anchorVersion)||body.anchorVersion<1)return reply({error:"Invalid contact correction."},400);
      const hasComparison=body.comparisonTarget!==undefined||body.comparisonTargetVersion!==undefined;
      if(hasComparison&&(typeof body.comparisonTarget!=="string"||!Number.isSafeInteger(body.comparisonTargetVersion)||body.comparisonTargetVersion<1))return reply({error:"Invalid duplicate comparison."},400);
      const form=new FormData();for(const key of ["group","name","email","phone","reason","version","anchorVersion"])form.set(key,String(body[key]));if(hasComparison){form.set("comparisonTarget",body.comparisonTarget);form.set("comparisonTargetVersion",String(body.comparisonTargetVersion));}
      return reply({profile:await saveContactMaster(staff,id,form)});
    }
    if(params.resource === "document-upload"){
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request,"lead");
      await leadFor(staff,id);
      const form=await boundedUploadForm(request,documentLimit+256*1024,"Document");
      const file=form.get("file"),category=form.get("category"),expiry=form.get("expiryDay"),submissionId=form.get("submissionId");
      if(!(file instanceof File)||typeof category!=="string"||typeof expiry!=="string"||typeof submissionId!=="string")return reply({error:"Select a file and complete the upload form."},400);
      try{await uploadClientDocument(await mobileStaff(request),id,file,category,expiry,submissionId);}
      catch(error){if(error instanceof Response&&error.status===503)return reply({error:"Upload could not be confirmed. Ask an administrator to reconcile this submission before retrying."},503);throw error;}
      return reply({saved:true});
    }
    if(params.resource === "team-document-expiry-update"){
      if(process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_UPDATE_ENABLED!=="true"||process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED!=="true")return reply({error:"Team document update is unavailable."},404);
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);if(!isJson(request))return reply({error:"Expected JSON."},415);
      const staff=await staffForSession(sessionFrom(request));allow(isRestrictedManager(staff));const id=recordId(request,"lead"),body=await(await boundedBody(request,4096,"Document expiry update")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).sort().join(',')!=='documentId,expectedExpiryDay,expiryDay,reviewVersion,status'||typeof body.documentId!=="string"||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(body.documentId)||typeof body.status!=="string"||typeof body.expiryDay!=="string"||body.expiryDay.length>10||typeof body.expectedExpiryDay!=="string"||body.expectedExpiryDay.length>10||!Number.isSafeInteger(body.reviewVersion)||body.reviewVersion<0)return reply({error:"Invalid document expiry update."},400);
      await reviewClientDocument(staff,id,body.documentId,body.status,body.expiryDay,'',String(body.reviewVersion),{expectedExpiryDay:body.expectedExpiryDay});return reply({saved:true});
    }
    if(params.resource === "document-review"){
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request,"lead");
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const body=await(await boundedBody(request,16384,"Document review")).text().then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=="object"||Array.isArray(body)||typeof body.documentId!=="string"||!/^[\w][\w.-]{0,35}$/.test(body.documentId)||typeof body.status!=="string"||typeof body.expiryDay!=="string"||body.expiryDay.length>10||typeof body.reviewNotes!=="string"||body.reviewNotes.length>2000||!Number.isSafeInteger(body.reviewVersion)||body.reviewVersion<0)return reply({error:"Invalid document review."},400);
      await reviewClientDocument(staff,id,body.documentId,body.status,body.expiryDay,body.reviewNotes,String(body.reviewVersion));
      return reply({saved:true});
    }
    if(params.resource === "task-delegation"){
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request,"follow-up");if(!isJson(request))return reply({error:"Expected JSON."},415);
      const body=await(await boundedBody(request,4096,"Task delegation")).text().then(JSON.parse).catch(()=>null);
      if(!body||!Number.isSafeInteger(body.version)||typeof body.recipient!=="string"||typeof body.reason!=="string")return reply({error:"Invalid task delegation."},400);
      return reply(editableFollowUp(await delegateTask(staff,id,body.version,body.recipient,body.reason),staff));
    }
    if(params.resource === "case-reminders"){
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request,"application");
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const raw=await(await boundedBody(request,4096,"Application reminders")).text();
      const body=(()=>{try{return JSON.parse(raw);}catch{return null;}})();
      if(!body||typeof body!=="object"||Array.isArray(body)||typeof body.reminderOffsets!=="string"||typeof body.reviewer!=="string"||typeof body.reason!=="string"||!Number.isSafeInteger(body.version))return reply({error:"Invalid reminder settings."},400);
      await saveCaseReminders(staff,id,body.version,body.reminderOffsets,body.reviewer,body.reason);return reply({saved:true});
    }
    if(params.resource === "first-response-settings"){
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request);if(!isJson(request))return reply({error:"Expected JSON."},415);
      const raw=await(await boundedBody(request,4096,"First-response settings")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||["recipient","policy","expectedPolicy"].some(key=>typeof body[key]!=="string"))return reply({error:"Invalid first-response settings."},400);
      const form=new FormData();for(const key of ["recipient","policy","expectedPolicy"])form.set(key,body[key]);
      await saveFirstResponsePolicy(staff,form);return reply({success:true});
    }
    if(params.resource === "task-escalations"){
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request);if(!isJson(request))return reply({error:"Expected JSON."},415);
      const raw=await(await boundedBody(request,4096,"Escalation settings")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||["recipient","overdueHours","expectedHours"].some(key=>typeof body[key]!=="string"))return reply({error:"Invalid escalation fields."},400);
      const form=new FormData();for(const key of ["recipient","overdueHours","expectedHours"])form.set(key,body[key]);
      await saveTaskEscalation(staff,form);return reply({success:true});
    }
    if(params.resource === "follow-up-recovery"){
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request,"follow-up");
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const raw=await(await boundedBody(request,4096,"Recurring recovery")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||!Number.isSafeInteger(body.version)||body.version<1)return reply({error:"Invalid recovery version."},400);
      return reply(editableFollowUp(await recoverRecurringTask(staff,id,body.version),staff));
    }
    if(params.resource === "lead-assignment"){
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request);
      if(!canManage(staff))return reply({error:"Management access required."},403);
      const id=recordId(request);
      const raw=await (await boundedBody(request,12288,"Assignment")).text();
      const body=isJson(request)?await Promise.resolve(raw).then(JSON.parse).catch(()=>null):null;
      if(!body||!Number.isSafeInteger(body.version)||body.version<1||typeof body.owner!=="string"||body.owner.length>36||(body.owner&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(body.owner))||typeof body.reason!=="string"||body.reason.length>2000)return reply({error:"Invalid assignment."},400);
      const lead=await leadFor(staff,id);
      const form=new FormData();
      for(const [key,value] of Object.entries({version:String(body.version),owner:body.owner,reason:body.reason,stage:lead.stage,priority:lead.priority,nextFollowUp:lead.nextFollowUp||""}))form.set(key,value);
      const saved=await updateLead(staff,id,form);
      return reply({id:saved.$id,version:saved.version});
    }
    if(params.resource === "lead-views"){
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request);
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const raw=await (await boundedBody(request,4096,"Saved view")).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||!["save","remove","rename"].includes(body.operation)||typeof body.stage!=="string"||typeof body.priority!=="string"||body.stage.length>50||body.priority.length>20)return reply({error:"Invalid saved view."},400);
      if(body.filters!==undefined&&(process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED!=='true'||process.env.CRM_MOBILE_LEAD_VIEWS_EXTENDED_ENABLED!=='true'))return reply({error:'Expanded saved views are unavailable.'},404);
      if(body.operation==='save'&&body.filters&&((body.filters.team&&process.env.CRM_MOBILE_LEAD_TEAM_FILTER_ENABLED!=='true')||(body.filters.tag&&process.env.CRM_MOBILE_LEAD_TAG_FILTER_ENABLED!=='true')||(body.filters.intake&&process.env.CRM_MOBILE_INTAKE_FILTER_ENABLED!=='true')||(body.filters.permission&&process.env.CRM_MOBILE_LEAD_PERMISSION_FILTER_ENABLED!=='true')))return reply({error:'A mobile filter is unavailable.'},404);
      if(body.filters?.permission&&process.env.CRM_MOBILE_LEAD_PERMISSION_FILTER_ENABLED!=="true")return reply({error:"Communication views are unavailable."},404);
      try{await changeLeadView(staff,body.operation,body.stage,body.priority,body.filters,{name:body.name,revision:body.revision});}
      catch(error){if(error instanceof AppwriteError&&error.status===404)return reply({error:"Saved views are unavailable. Ask an administrator to check the CRM setup."},503);throw error;}
      return reply({saved:true});
    }
    if(params.resource === "manual-enquiry"){
      if(request.method!=="POST")return reply({error:"Use POST."},405);
      const staff=await mobileStaff(request);
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      return reply(await manualEntryRequest(staff,request,true));
    }
    if(params.resource === "offline-manual-lead"){
      if(process.env.CRM_OFFLINE_MANUAL_LEAD_ENABLED!=="true"||process.env.CRM_OFFLINE_MANUAL_LEAD_QUEUE_ENABLED!=="true")return reply({error:"Offline enquiries are unavailable."},404);
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);const staff=await mobileStaff(request);if(!isJson(request))return reply({error:"Expected JSON."},415);const raw=await (await boundedBody(request,32768,"Offline enquiry")).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null),fields=["submissionId","name","email","phone","service","country","notes","expectedAssignment"];if(!body||!fields.every(key=>typeof body[key]==="string")||!["self","unassigned"].includes(body.expectedAssignment))return reply({error:"Invalid offline enquiry."},400);const form=new FormData();for(const key of fields)form.set(key,body[key]);const lead=await createManualLead(staff,form);return reply({id:lead.$id,confirmed:true});
    }
    if(params.resource==='csv-job'){if(process.env.CRM_MOBILE_CSV_REVIEW_ENABLED!=='true')return reply({error:'CSV jobs are unavailable.'},404);const refresh=()=>mobileStaff(request),staff=await refresh();if(!isJson(request))return reply({error:'Expected JSON.'},415);const raw=await (await boundedBody(request,4096,'CSV job request')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);const id=typeof body?.id==='string'?body.id:'';if(body?.operation==='stage-intent-inspect')return reply(await inspectStageIntent(staff,id,refresh));if(body?.operation==='stage-intent-recover')return reply(await recoverStageIntent(staff,id,body?.accepted===true,refresh));if(body?.operation==='deletion-inspect')return reply(await inspectDeletion(staff,id,refresh));if(body?.operation==='deletion-recover')return reply(await recoverDeletion(staff,id,body?.accepted===true,refresh));if(body?.operation==='retention-inspect')return reply(await inspectCsvRetention(staff,id,refresh));if(body?.operation==='retention-recover')return reply(await recoverCsvRetention(staff,id,body?.accepted===true,refresh));if(body?.operation==='retire')return reply(await retireCsvJob(staff,id,body?.accepted===true,refresh));if(body?.operation==='inspect')return reply(await inspectCsvRecovery(staff,id,refresh));if(body?.operation==='reconcile')return reply(await reconcileCsvJob(staff,id,refresh));if(body?.operation==='delete')return reply(await deleteCsvJob(staff,id,body?.accepted===true,refresh));if(body?.operation!==undefined)return reply({error:'Invalid request.'},400);return reply(await requestCsvExecution(staff,id,body?.accepted===true,refresh));}
    if(params.resource === "csv-review"){
      if(process.env.CRM_MOBILE_CSV_REVIEW_ENABLED!=="true"||process.env.CRM_CSV_REVIEW_ENABLED!=="true")return reply({error:"CSV review is unavailable."},404);if(request.method!=="POST")return reply({error:"Method not allowed."},405);const refresh=()=>mobileStaff(request),staff=await refresh();allow(staff.active&&!staff.revocationPending&&["owner","admin"].includes(staff.role));return reply(await csvReviewRequest(staff,request,refresh));
    }
    if(params.resource === "manual-lead"){
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request);
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const raw=await (await boundedBody(request,32768,"Manual enquiry")).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      const fields=["submissionId","name","email","phone","service","country","notes"];
      if(!body||!fields.every(key=>typeof body[key]==="string"))return reply({error:"Invalid enquiry."},400);
      const form=new FormData();
      for(const key of fields)form.set(key,body[key]);
      const lead=await createManualLead(staff,form);
      return reply({id:lead.$id});
    }
    if (params.resource === "applications") {
      if (request.method !== "POST") return reply({error:"Method not allowed."},405);
      const staff = await mobileStaff(request);
      if (!isJson(request)) return reply({error:"Expected JSON."},415);
      const raw = await (await boundedBody(request,4096,"Application search")).text();
      const body = await Promise.resolve(raw).then(JSON.parse).catch(() => null);
      const deadline = body?.deadline === undefined ? "" : body.deadline;
      const deadlineFilter = caseDeadlineFilters.find(value => value === deadline);
      if ((deadline !== "" && !deadlineFilter) || typeof body?.search !== "string" || body.search.trim().length > 150 ||
          typeof body.stage !== "string" || (body.stage && !caseStages.includes(body.stage))) {
        return reply({error:"Invalid application filters."},400);
      }
      if(new URL(request.url).searchParams.has("caseList"))return applicationQueue(staff,request,body);
      const page = queuePage(typeof body.page === "number" ? String(body.page) : null);
      const search = body.search.trim().toLowerCase();
      const {records,hasMore,leadId} = await schedulePage<CaseRecord>(staff,request,"cases",page);
      // shortcut: filter each scoped page, use indexed search if case volumes make sparse pages impractical.
      const now = Date.now();
      const matching = records.filter(record => (!deadlineFilter || matchesCaseDeadline(record,deadlineFilter,now)) && (!body.stage || record.stage === body.stage) &&
        (!search || [record.institution,record.course,record.country,record.intake].some(value => value?.toLowerCase().includes(search))));
      return reply({page,hasMore,leadId,filterStages:caseStages,deadlineFilters:caseDeadlineFilters,applications:matching.map(record=>mobileCase(record))});
    }
    if (params.resource === "contact-attempt") {
      if(request.method!=="POST")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request),raw=await(await boundedBody(request,8192,"Contact attempt")).text(),body=isJson(request)?await Promise.resolve(raw).then(JSON.parse).catch(()=>null):null;
      if(!body||["submissionId","channel","outcome","note"].some(key=>typeof body[key]!=="string"))return reply({error:"Invalid contact attempt."},400);
      await recordContactAttempt(staff,id,body);return reply({nextSubmissionId:randomUUID()});
    }
    if (params.resource === "lead-note") {
      if (request.method !== "POST") return reply({ error: "Method not allowed." }, 405);
      const staff = await mobileStaff(request);
      const id = recordId(request);
      const raw = await (await boundedBody(request, 32768, "Note")).text();
      const body = isJson(request) ? await Promise.resolve(raw).then(JSON.parse).catch(() => null) : null;
      if (typeof body?.note !== "string" || typeof body.submissionId !== "string" ||
          !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(body.submissionId)) {
        return reply({ error: "Invalid note submission." }, 400);
      }
      if (body.followUp !== undefined && body.followUp !== true) return reply({error:"Invalid note type."},400);
      const entry = await addNote(staff, id, body.note, body.submissionId, body.followUp === true);
      return reply({ nextSubmissionId: randomUUID(), ...(body.followUp ? {noteId:entry.$id,leadId:id, followUp:true} : {}) });
    }
    if(params.resource==='team-case-review-read'){
      if(!teamCaseReviewEnabled())return reply({error:'Team review reminders are unavailable.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
      const staff=await staffForSession(sessionFrom(request));allow(isRestrictedManager(staff));await readNotice(staff,recordId(request,'reminder'));return new Response(null,{status:204,headers});
    }
    if (params.resource === "reminder-read") {
      if (request.method !== "POST") return reply({error:"Method not allowed."},405);
      await readNotice(await mobileStaff(request),recordId(request,"reminder"));
      return new Response(null,{status:204,headers});
    }
    if(params.resource==='message-template-settings'){
      if(process.env.CRM_MOBILE_MESSAGE_TEMPLATE_SETTINGS_ENABLED!=='true')return reply({error:'Template settings are unavailable.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:'Management access required.'},403);
      const raw=await(await boundedBody(request,16384,'Template')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||!['active,body,channel,id,reason,title,version','active,body,channel,id,reason,title,usesFields,version'].includes(Object.keys(body).sort().join(',')) || ('usesFields' in body&&typeof body.usesFields!=='boolean')||typeof body.id!=='string'||typeof body.title!=='string'||typeof body.channel!=='string'||typeof body.body!=='string'||typeof body.active!=='boolean'||typeof body.reason!=='string'||!Number.isSafeInteger(body.version))return reply({error:'Invalid template details.'},400);
      return reply(await saveMessageTemplate(staff,body.id,body));
    }
    if(params.resource==='partner-settings'){
      if(process.env.CRM_MOBILE_PARTNER_SETTINGS_ENABLED!=='true')return reply({error:'Partner settings are unavailable.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:'Management access required.'},403);
      const raw=await(await boundedBody(request,16384,'Partner')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='active,country,id,kind,name,reason,requirements,version'||typeof body.id!=='string'||typeof body.name!=='string'||typeof body.country!=='string'||typeof body.kind!=='string'||typeof body.requirements!=='string'||typeof body.active!=='boolean'||typeof body.reason!=='string'||!Number.isSafeInteger(body.version))return reply({error:'Invalid partner details.'},400);
      return reply(await savePartner(staff,body.id,body));
    }
    if(params.resource==='checklist-template-settings'){
      if(process.env.CRM_MOBILE_CHECKLIST_TEMPLATE_SETTINGS_ENABLED!=='true')return reply({error:'Checklist settings are unavailable.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const staff=await mobileStaff(request);if(!canManage(staff))return reply({error:'Management access required.'},403);
      const raw=await(await boundedBody(request,8192,'Checklist')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='active,categories,country,id,kind,name,reason,version'||typeof body.id!=='string'||typeof body.name!=='string'||typeof body.kind!=='string'||typeof body.country!=='string'||!Array.isArray(body.categories)||typeof body.active!=='boolean'||typeof body.reason!=='string'||!Number.isSafeInteger(body.version))return reply({error:'Invalid checklist details.'},400);
      return reply(await saveChecklistTemplate(staff,body.id,body));
    }
    if (params.resource === "appointments") {
      if (request.method !== "POST") return reply({error:"Method not allowed."},405);
      const staff = await mobileStaff(request), leadId = recordId(request);
      if (!isJson(request)) return reply({error:"Expected JSON."},415);
      const raw = await (await boundedBody(request,16384,"Booking")).text();
      let body;
      try {body = JSON.parse(raw);} catch {return reply({error:"Invalid booking details."},400);}
      const form = new FormData();
      for (const key of ["submissionId","title","startsAt","endsAt","location"]) {
        if (typeof body?.[key] !== "string") return reply({error:"Invalid booking details."},400);
        form.set(key,body[key]);
      }
      if(body.selectedLeadVersion!==undefined){
        if (body.expectedLeadVersion!==undefined || !Number.isSafeInteger(body.selectedLeadVersion) || body.selectedLeadVersion < 1)
          return reply({error:"Invalid enquiry selection."},400);
        form.set("selectedLeadVersion", String(body.selectedLeadVersion));
      }
      if(body.expectedLeadVersion!==undefined){if(process.env.CRM_OFFLINE_APPOINTMENT_DRAFT_ENABLED!=="true"||process.env.CRM_MOBILE_OFFLINE_APPOINTMENT_DRAFT_ENABLED!=="true"||!Number.isSafeInteger(body.expectedLeadVersion)||body.expectedLeadVersion<1)return reply({error:"Offline appointment review is unavailable or invalid."},400);form.set("expectedLeadVersion",String(body.expectedLeadVersion));}
      if(body.availabilityOverrideReason!==undefined){if(process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_OVERRIDE_ENABLED!=='true'||typeof body.availabilityOverrideReason!=='string')return reply({error:'Availability override is unavailable.'},400);form.set('availabilityOverrideReason',body.availabilityOverrideReason);}
      if(body.reminderOffsets!==undefined){if(typeof body.reminderOffsets!=="string")return reply({error:"Invalid reminder settings."},400);form.set("reminderOffsets",body.reminderOffsets);}
      if(body.serviceType!==undefined){if(process.env.CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED!=='true'||typeof body.serviceType!=='string')return reply({error:'Appointment service is unavailable.'},400);form.set('serviceType',body.serviceType);}
      if(body.attendees!==undefined){if(process.env.CRM_MOBILE_APPOINTMENT_ATTENDEES_ENABLED!=='true'||!Array.isArray(body.attendees))return reply({error:'Invalid attendee details.'},400);form.set('attendees',JSON.stringify(body.attendees));}
      return reply(mobileAppointment(await bookAppointment(staff,leadId,form),staff));
    }
    if(params.resource==='team-case-task'){
      if(!teamCaseTaskActionsEnabled())return reply({error:'Team follow-up actions are unavailable.'},404);if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const staff=await staffForSession(sessionFrom(request));allow(isRestrictedManager(staff));const id=recordId(request,'application'),taskId=new URL(request.url).searchParams.get('task')||'',raw=await(await boundedBody(request,4096,'Application follow-up')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='caseVersion,dueAt,intent,outcome,version'||!Number.isSafeInteger(body.caseVersion)||!Number.isSafeInteger(body.version)||!['complete','cancel','reschedule'].includes(body.intent)||typeof body.outcome!=='string'||typeof body.dueAt!=='string'||body.dueAt.length>40)return reply({error:'Invalid follow-up change.'},400);
      const current=await teamCaseFollowUp(staff,id,taskId);if(!current.writable||current.version!==body.version||current.caseVersion!==body.caseVersion)throw new Response('Application follow-up changed. Reload.',{status:409});
      await changeTask(staff,taskId,body.intent,String(body.version),body.outcome,body.dueAt,undefined,undefined,{id,version:body.caseVersion});return reply({saved:true});
    }
    if(params.resource==='case-followups'||params.resource==='team-case-followups'){
      const team=params.resource==='team-case-followups';if(team?!teamCaseFollowUpsEnabled():process.env.CRM_MOBILE_CASE_FOLLOWUPS_ENABLED!=='true')return reply({error:'Application follow-ups are unavailable.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const staff=team?await staffForSession(sessionFrom(request)):await mobileStaff(request);if(team)allow(isRestrictedManager(staff));const id=recordId(request,'application'),raw=await(await boundedBody(request,4096,'Application follow-up')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='caseVersion,dueAt,submissionId,title'||!Number.isSafeInteger(body.caseVersion)||typeof body.title!=='string'||typeof body.dueAt!=='string'||typeof body.submissionId!=='string')return reply({error:'Invalid follow-up details.'},400);
      const scope=await caseFollowUps(staff,id,1),form=new FormData();for(const [key,value] of Object.entries({caseId:id,caseVersion:String(body.caseVersion),submissionId:body.submissionId,title:body.title,dueAt:body.dueAt}))form.set(key,value);const task=await createTask(staff,scope.leadId,form);return reply({id:task.$id,caseId:id,title:task.title,dueAt:task.dueAt,status:task.status,version:task.version});
    }
    if(params.resource==='team-case-tracking'){
      if(!teamCaseTrackingEnabled())return reply({error:'Team application tracking is unavailable.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const staff=await staffForSession(sessionFrom(request));allow(isRestrictedManager(staff));const id=recordId(request,'application'),raw=await(await boundedBody(request,16384,'Application tracking')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='caseVersion,value,version')return reply({error:'Invalid tracking details.'},400);
      return reply(await saveCaseTracking(staff,id,body.caseVersion,body.version,body.value));
    }
    if(params.resource==='case-tracking'){
      if(process.env.CRM_MOBILE_CASE_TRACKING_ENABLED!=='true')return reply({error:'Application tracking is unavailable.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const staff=await mobileStaff(request),id=recordId(request,'application'),raw=await(await boundedBody(request,16384,'Application tracking')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='caseVersion,value,version')return reply({error:'Invalid tracking details.'},400);
      return reply(await saveCaseTracking(staff,id,body.caseVersion,body.version,body.value));
    }
    if(params.resource==='appointment-service-type'){
      if(process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED!=='true'||process.env.CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED!=='true')return reply({error:'Appointment service is unavailable.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const staff=await mobileStaff(request),id=recordId(request,'appointment'),raw=await(await boundedBody(request,4096,'Appointment service')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='reason,serviceType,version'||typeof body.serviceType!=='string'||typeof body.reason!=='string'||!Number.isSafeInteger(body.version))return reply({error:'Invalid appointment service.'},400);
      const result=await saveAppointmentServiceType(staff,id,body.version,body.serviceType,body.reason);return reply({version:result.version,serviceType:appointmentServiceType(result)});
    }
    if(params.resource==='appointment-notes'){
      if(process.env.CRM_APPOINTMENT_NOTES_ENABLED!=='true'||process.env.CRM_MOBILE_APPOINTMENT_NOTES_ENABLED!=='true')return reply({error:'Appointment notes are unavailable.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const staff=await mobileStaff(request),id=recordId(request,'appointment'),raw=await(await boundedBody(request,32768,'Appointment notes')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='notes,version'||typeof body.notes!=='string'||!Number.isSafeInteger(body.version))return reply({error:'Invalid appointment notes.'},400);
      const result=await saveAppointmentNotes(staff,id,body.version,body.notes);return reply({version:result.version,notes:result.notes});
    }
    if(params.resource === 'appointment-attendees'){
      if(process.env.CRM_APPOINTMENT_ATTENDEES_ENABLED!=='true'||process.env.CRM_MOBILE_APPOINTMENT_ATTENDEES_ENABLED!=='true')return reply({error:'Appointment attendees are unavailable.'},404);
      if(request.method!=='PATCH')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const staff=await mobileStaff(request),id=recordId(request,'appointment'),raw=await(await boundedBody(request,8192,'Appointment attendees')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='attendees,version'||!Number.isSafeInteger(body.version))return reply({error:'Invalid attendee details.'},400);
      const saved=await saveAppointmentAttendees(staff,id,body.version,body.attendees);
      return reply({version:saved.version,attendees:parseStoredAppointmentAttendees(saved.attendees)});
    }
    if(params.resource === "appointment"){
      if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request,"appointment");
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const text=await(await boundedBody(request,16384,"Appointment")).text();
      const body=(()=>{try{return JSON.parse(text);}catch{return null;}})();
      if (!body || !Number.isSafeInteger(body.version) || body.version < 0 || typeof body.reason !== "string") {
        return reply({error:"Invalid appointment update."},400);
      }
      const reschedule = body.action === "reschedule",reminders=body.action === "reminders";
      const form = new FormData();
      if(reminders){if(typeof body.reminderOffsets!=="string"||body.status!==undefined||body.startsAt!==undefined||body.endsAt!==undefined)return reply({error:"Invalid reminder settings."},400);form.set("reminderOffsets",body.reminderOffsets);}
      else if (reschedule) {
        if (typeof body.startsAt !== "string" || typeof body.endsAt !== "string" || body.status !== undefined) {
          return reply({error:"Provide a start and end time for the reschedule."},400);
        }
        if(body.availabilityOverrideReason!==undefined){if(process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_OVERRIDE_ENABLED!=='true'||typeof body.availabilityOverrideReason!=='string')return reply({error:'Availability override is unavailable.'},400);form.set('availabilityOverrideReason',body.availabilityOverrideReason);}
        form.set("startsAt",body.startsAt);
        form.set("endsAt",body.endsAt);
        form.set("status","Booked");
      } else {
        if (body.action !== undefined || typeof body.status !== "string") return reply({error:"Invalid appointment outcome."},400);
        form.set("status",body.status);
      }
      const current = await appointmentFor(staff,id);
      form.set("id",id);
      form.set("leadId",current.leadId);
      form.set("version",String(body.version));
      form.set("reason",body.reason);
      return reply(mobileAppointment(await saveAppointment(staff,form,undefined,reminders?"reminders":reschedule ? "reschedule" : "outcome"),staff));
    }
    if (params.resource === "application-create") {
      if (request.method !== "POST") return reply({ error: "Method not allowed." }, 405);
      const staff = await mobileStaff(request), leadId = recordId(request);
      if (!isJson(request)) return reply({ error: "Expected JSON." }, 415);
      const raw = await (await boundedBody(request, 70000, "Application")).text();
      const body = await Promise.resolve(raw).then(JSON.parse).catch(() => null);
      const fields = ["kind", "institution", "course", "country", "intake", "deadline", "notes"] as const;
      if (typeof body?.submissionId !== "string" ||
          !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(body.submissionId) ||
          fields.some(key => typeof body[key] !== "string")) {
        return reply({ error: "Invalid application submission." }, 400);
      }
      const form = new FormData();
      for (const key of fields) form.set(key, body[key]);
      form.set("leadId", leadId);
      form.set("stage", "Shortlisted");
      return reply(mobileCase(await saveCase(staff, form, body.submissionId),staff));
    }
    if (params.resource === "application") {
      if(request.method!=="PATCH")return reply({error:"Method not allowed."},405);
      const staff=await mobileStaff(request),id=recordId(request,"application");
      if(!isJson(request))return reply({error:"Expected JSON."},415);
      const text=await(await boundedBody(request,8192,"Application")).text();
      const body=(()=>{try{return JSON.parse(text);}catch{return null;}})();
      if(!body||!Number.isSafeInteger(body.version)||body.version<0||typeof body.stage!=="string"||typeof body.deadline!=="string")return reply({error:"Invalid application update."},400);
      const form=new FormData();form.set("version",String(body.version));form.set("stage",body.stage);form.set("deadline",body.deadline);
      if (caseDetailFields.some(key => Object.hasOwn(body,key))) {
        if (caseDetailFields.some(key => typeof body[key] !== "string")) {
          return reply({error:"Send all application detail fields together."},400);
        }
        for (const key of caseDetailFields) form.set(key,body[key]);
      }
      return reply(mobileCase(await updateCaseProgress(staff,id,form),staff));
    }
    if(params.resource==='offline-lead-edit'){
      if(process.env.CRM_OFFLINE_LEAD_EDIT_ENABLED!=='true')return reply({error:'Offline lead editing is unavailable.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const staff=await mobileStaff(request),id=recordId(request),raw=await(await boundedBody(request,4096,'Offline lead edit')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='leadVersion,priority,reason,stage,submissionId'||!Number.isSafeInteger(body.leadVersion)||body.leadVersion<1||['submissionId','stage','priority','reason'].some(key=>typeof body[key]!=='string'))return reply({error:'Invalid offline lead edit.'},400);
      const form=new FormData();form.set('version',String(body.leadVersion));for(const key of ['stage','priority','reason'])form.set(key,body[key]);const lead=await updateLead(staff,id,form,'stage-priority',undefined,undefined,{submissionId:body.submissionId});return reply({confirmed:true,version:lead.version});
    }
    if(params.resource==='offline-create-follow-up'){
      if(process.env.CRM_OFFLINE_FOLLOW_UP_CREATE_ENABLED!=='true')return reply({error:'Offline follow-up creation is unavailable.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const staff=await mobileStaff(request),id=recordId(request),raw=await(await boundedBody(request,4096,'Offline follow-up')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='dueAt,leadVersion,submissionId,title'||!Number.isSafeInteger(body.leadVersion)||body.leadVersion<1||typeof body.submissionId!=='string'||typeof body.title!=='string'||typeof body.dueAt!=='string')return reply({error:'Invalid offline follow-up.'},400);
      const form=new FormData();for(const key of ['submissionId','title','dueAt'])form.set(key,body[key]);
      const task=await createTask(staff,id,form,{expectedLeadVersion:body.leadVersion,managerOnly:false});return reply({id:task.$id,status:task.status,version:task.version});
    }
    if(params.resource==='document-versions'){
      if(process.env.CRM_MOBILE_DOCUMENT_VERSIONING_ENABLED!=='true')return reply({error:'Document versioning is unavailable.'},404);if(request.method!=='POST')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);const staff=await mobileStaff(request),id=recordId(request,'lead'),raw=await(await boundedBody(request,4096,'Document versions')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='leadVersion,linkVersion,next,nextVersion,previous,previousVersion,reason')return reply({error:'Invalid document version fields.'},400);return reply(await linkDocumentVersions(staff,id,body));
    }
    if(params.resource==='document-requests'){
      if(process.env.CRM_MOBILE_DOCUMENT_REQUEST_HISTORY_ENABLED!=='true')return reply({error:'Document request history is unavailable.'},404);if(request.method!=='POST')return reply({error:'Method not allowed.'},405);if(!isJson(request))return reply({error:'Expected JSON.'},415);const staff=await mobileStaff(request),id=recordId(request,'lead'),raw=await(await boundedBody(request,4096,'Document request')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='category,channel,note,submissionId'||['category','channel','note','submissionId'].some(key=>typeof body[key]!=='string'))return reply({error:'Invalid document request.'},400);await recordDocumentRequest(staff,id,body);return reply({saved:true,nextSubmissionId:randomUUID()});
    }
    if (params.resource === "follow-ups") {
      if (request.method !== "POST") return reply({ error: "Method not allowed." }, 405);
      const staff = await mobileStaff(request);
      const id = recordId(request);
      if (!isJson(request)) return reply({ error: "Expected JSON." }, 415);
      const text = await (await boundedBody(request, 4096, "Follow-up")).text();
      const body = (() => { try { return JSON.parse(text); } catch { return null; } })();
      if (!body || typeof body !== "object" || Array.isArray(body)) return reply({ error: "Invalid follow-up." }, 400);
      const form = new FormData();
      for (const key of ["submissionId", "title", "dueAt"]) {
        if (typeof body[key] !== "string") return reply({ error: "Invalid follow-up fields." }, 400);
        form.set(key, body[key]);
      }
      for(const key of ["taskType","taskPriority","reminderOffsets"]){if(body[key]!==undefined){if(typeof body[key]!=="string")return reply({error:"Invalid task classification."},400);form.set(key,body[key]);}}
      if(body.recurrence!==undefined){if(typeof body.recurrence!=="string")return reply({error:"Invalid recurrence."},400);form.set("recurrence",body.recurrence);}
      return reply(editableFollowUp(await createTask(staff, id, form),staff));
    }
    if (params.resource === "follow-up") {
      if (request.method !== "PATCH") return reply({ error: "Method not allowed." }, 405);
      const staff = await mobileStaff(request);
      const id = recordId(request, "follow-up");
      if (!isJson(request)) return reply({ error: "Expected JSON." }, 415);
      const text = await (await boundedBody(request, 16384, "Follow-up")).text();
      const body = (() => { try { return JSON.parse(text); } catch { return null; } })();
      if (!body || typeof body !== "object" || Array.isArray(body) ||
          !Number.isSafeInteger(body.version) || body.version < 0 ||
          !["complete", "cancel", "reschedule", "snooze", "classify", "reminders"].includes(body.intent) || typeof body.outcome !== "string" ||
          (body.dueAt !== undefined && (typeof body.dueAt !== "string" || body.dueAt.length > 40))) {
        return reply({ error: "Invalid follow-up update." }, 400);
      }
      return reply(editableFollowUp(await changeTask(staff, id, body.intent, String(body.version), body.outcome, body.dueAt ?? "",body.intent==="classify"?{taskType:body.taskType,taskPriority:body.taskPriority}:undefined,body.intent==="reminders"?body.reminderOffsets:undefined),staff));
    }
    if(params.resource==='payment-reference-inspection'){
      if(process.env.CRM_MOBILE_PAYMENT_REFERENCE_INSPECTION_ENABLED!=='true')return reply({error:'Payment inspection unavailable.'},404);
      if(request.method!=='POST'||!isJson(request))return reply({error:'Expected JSON POST.'},405);
      const staff=await mobileStaff(request),id=recordId(request,'enquiry'),raw=await(await boundedBody(request,2048,'Payment inspection')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||!Number.isSafeInteger(body.version)||Object.keys(body).some(key=>!['paymentId','submissionId','version'].includes(key))||body.paymentId!==undefined&&typeof body.paymentId!=='string'||body.submissionId!==undefined&&typeof body.submissionId!=='string')return reply({error:'Invalid inspection details.'},400);
      return reply({...await inspectPaymentChange(staff,id,body),...(process.env.CRM_PAYMENT_REVIEW_ACK_ENABLED==='true'&&process.env.CRM_MOBILE_PAYMENT_REVIEW_ACK_ENABLED==='true'?{reviewAvailable:true,...(process.env.CRM_PAYMENT_DEVICE_PROOF_ENABLED==='true'?{deviceProofAvailable:true}:{})}:{})});
    }
    if(params.resource==='payment-reference-review'){
      if(process.env.CRM_MOBILE_PAYMENT_REVIEW_ACK_ENABLED!=='true')return reply({error:'Payment review unavailable.'},404);
      if(request.method!=='POST'||!isJson(request))return reply({error:'Expected JSON POST.'},405);
      const staff=await mobileStaff(request),id=recordId(request,'enquiry'),raw=await(await boundedBody(request,2048,'Payment review')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(key=>!['confirmed','paymentId','reviewId','sourceAudit','version','deviceProof'].includes(key))||typeof body.paymentId!=='string'||typeof body.sourceAudit!=='string'||typeof body.reviewId!=='string'||!Number.isSafeInteger(body.version)||body.confirmed!==true)return reply({error:'Invalid payment review.'},400);
      return reply(await acknowledgePaymentReview(staff,id,body));
    }
    if(params.resource==='payment-references'){
      if(process.env.CRM_MOBILE_PAYMENT_REFERENCES_ENABLED!=='true')return reply({error:'Payment references unavailable.'},404);
      if(request.method!=='POST'||!isJson(request))return reply({error:'Expected JSON POST.'},405);
      const staff=await mobileStaff(request),id=recordId(request,'enquiry');const raw=await(await boundedBody(request,4096,'Payment reference')).text(),body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Array.isArray(body))return reply({error:'Invalid payment details.'},400);
      if(body.intent==='create'&&Object.keys(body).sort().join(',')==='intent,reference,status,submissionId'&&typeof body.submissionId==='string'&&typeof body.reference==='string'&&typeof body.status==='string')await createPaymentReference(staff,id,body);
      else if(body.intent==='status'&&Object.keys(body).sort().join(',')==='id,intent,reason,status,version'&&typeof body.id==='string'&&typeof body.status==='string'&&typeof body.reason==='string'&&Number.isSafeInteger(body.version))await updatePaymentReferenceStatus(staff,id,body.id,body.version,body.status,body.reason);
      else return reply({error:'Invalid payment details.'},400);
      return reply({saved:true});
    }
    if (params.resource === "consultation-receipt") {
      if (request.method !== "POST") return reply({error:"Method not allowed."},405);
      const staff = await mobileStaff(request);
      const id = recordId(request);
      if (!isJson(request)) return reply({error:"Expected JSON."},415);
      const raw = await (await boundedBody(request, 512, "Consultation reference")).text();
      let input: unknown;
      try { input = JSON.parse(raw); } catch { input = null; }
      if (!input || typeof input !== "object" || Array.isArray(input) ||
          Object.keys(input).length !== 1 || !("submissionId" in input) || typeof input.submissionId !== "string") {
        return reply({error:"Invalid consultation reference."},400);
      }
      const result = await checkConsultation(staff, id, input.submissionId);
      const current = await mobileStaff(request);
      allow(staff.$id === current.$id && current.role === staff.role);
      await leadFor(current, id);
      return reply({...result, leadId:id, submissionId:input.submissionId});
    }
    if (params.resource === "consultations") {
      if (request.method !== "POST") return reply({ error: "Method not allowed." }, 405);
      const staff = await mobileStaff(request);
      const id = recordId(request);
      if (!isJson(request)) return reply({ error: "Expected JSON." }, 415);
      const text = await (await boundedBody(request, 4096, "Consultation")).text();
      const body = (() => { try { return JSON.parse(text); } catch { return null; } })();
      if (!body || typeof body !== "object" || Array.isArray(body)) return reply({ error: "Invalid consultation." }, 400);
      const form = new FormData();
      for (const key of ["submissionId", "destination", "heldOn"]) {
        if (typeof body[key] !== "string") return reply({ error: "Invalid consultation fields." }, 400);
        form.set(key, body[key]);
      }
      if (body.counselor !== undefined && typeof body.counselor !== "string") return reply({ error: "Invalid counselor." }, 400);
      form.set("counselor", body.counselor ?? "");
      const saved = await recordConsultation(staff, id, form);
      return reply({ id: saved.$id });
    }
    if (params.resource === "finance-funding") {
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),actor=await refresh();allow(canUseFinance(actor));
      const raw=await (await boundedBody(request,4096,'Office funds')).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      return reply(await changeFunding(actor,body,refresh));
    }
    if(params.resource === 'finance-marketing-export'){
      if(process.env.CRM_MOBILE_FINANCE_EXPORT_ENABLED!=='true')return reply({error:'Marketing export unavailable.'},404);
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request),actor=await refresh();allow(canUseFinance(actor));
      const raw=await (await boundedBody(request,2048,'Marketing export')).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      if(!body||typeof body!=='object'||Object.keys(body).sort().join(',')!=='currency,destination,month,platform,snapshot'||Object.values(body).some(v=>typeof v!=='string'))return reply({error:'Invalid export filters.'},400);
      const result=await exportMarketing(actor,new URLSearchParams(body),refresh);
      return reply({csv:await result.text()});
    }
    if (params.resource === "finance-marketing") {
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
      if(!isJson(request))return reply({error:'Expected JSON.'},415);
      const refresh=()=>mobileStaff(request), actor=await refresh();
      allow(canUseFinance(actor));
      const raw=await (await boundedBody(request,32768,'Marketing spend')).text();
      const body=await Promise.resolve(raw).then(JSON.parse).catch(()=>null);
      return reply(await saveMarketing(actor,body,refresh));
    }
    if (params.resource === "finance-draft-inspect") {
      if (process.env.CRM_MOBILE_FINANCE_DRAFT_ENABLED !== "true" || process.env.CRM_MOBILE_FINANCE_DRAFT_INSPECT_ENABLED !== "true") return reply({error:"Expense status checking is unavailable."}, 404);
      if (request.method !== "POST") return reply({error:"Method not allowed."}, 405);
      const refresh = () => mobileStaff(request), staff = await refresh();
      if (!isJson(request)) return reply({error:"Expected JSON."}, 415);
      const raw = await (await boundedBody(request, 8192, "Expense status")).text();
      const body = await Promise.resolve(raw).then(JSON.parse).catch(() => null);
      const keys = ["submissionId", "description", "category", "spentOn", "amount", "payee", "paymentMethod", "reference"];
      if ((body?.currency && body.currency !== officeCurrency()) || (officeCurrency() === "PKR" && body?.currency !== "PKR")) return reply({error:"Expense currency needs review."},409);
      if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some(key => ![...keys,'currency'].includes(key)) || keys.slice(0, 5).some(key => typeof body[key] !== "string") || keys.slice(5).some(key => body[key] !== undefined && typeof body[key] !== "string")) return reply({error:"Invalid expense fields."}, 400);
      const form = new FormData(); for (const key of keys) form.set(key, body[key] ?? ""); if (body.currency) form.set("currency",body.currency);
      return reply(await inspectExpenseSubmission(staff, form, refresh));
    }
    if (params.resource === "finance") {
      if (request.method !== "POST" || !isJson(request)) return reply({ error: "Use a JSON POST." }, 405);
      const staff = await mobileStaff(request);
      const body = await (await boundedBody(request, 8192, "Expense")).text().then(JSON.parse).catch(() => null);
      if (!body || typeof body !== "object" || Array.isArray(body)) return reply({ error: "Invalid expense." }, 400);
      if ((body.currency && body.currency !== officeCurrency()) || (officeCurrency() === "PKR" && body.currency !== "PKR")) return reply({error:"Expense currency needs review."},409);
      if (body.intent === "budget") {
        if (typeof body.month !== "string" || typeof body.amount !== "string" || typeof body.version !== "string") return reply({ error: "Invalid budget." }, 400);
        await saveOfficeBudget(staff, body.month, body.amount, body.version, body.currency);
        return reply({ saved: true });
      }
      if (body.intent === "void") {
        if (typeof body.id !== "string" || typeof body.reason !== "string") return reply({ error: "Select an expense and reason." }, 400);
        await voidExpense(staff, body.id, body.reason, body.currency);
        return reply({ id: body.id });
      }
      const form = new FormData();
      if (body.currency) form.set("currency",body.currency);
      for (const key of ["submissionId", "description", "category", "spentOn", "amount"]) {
        if (typeof body[key] !== "string") return reply({ error: "Invalid expense fields." }, 400);
        form.set(key, body[key]);
      }
      for (const key of ["payee", "paymentMethod", "reference"]) {
        if (body[key] !== undefined && typeof body[key] !== "string") return reply({ error: "Invalid payment details." }, 400);
        form.set(key, body[key] ?? "");
      }
      return reply({ id: await recordExpense(staff, form) });
    }
    if (params.resource === "leads") {
      if (request.method !== "POST") return reply({ error: "Method not allowed." }, 405);
      const staff = await mobileStaff(request);
      if (!isJson(request)) return reply({ error: "Expected JSON." }, 415);
      const raw=await (await boundedBody(request,4096,"Lead filters")).text();
      const body = await Promise.resolve(raw).then(JSON.parse).catch(() => null);
      const view=mobileLeadQuery(staff,body);
      if(Object.hasOwn(body,"viewRevision")){
        if(body.page!==1||body.q!=="")return reply({error:"Open a saved view from the first page without a search."},400);
        const saved=await viewQueryFor(staff,body.viewRevision,true);
        if(Object.keys(saved).some(k=>view[k as keyof typeof view]!==saved[k as keyof typeof saved]))
          return reply({error:"The saved view changed. Refresh your views."},409);
      }
      const {permission,intake,tag,team,source,receivedFrom,receivedThrough,service,destination,stage,priority,owner,page}=view;
      const result=await displayLeadPage(staff,view);
      return reply({ ...mobileLeads(result),...(body.viewRevision?{viewRevision:body.viewRevision}:{}),permission,permissionFilterAvailable:process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED==="true"&&process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED==="true"&&process.env.CRM_MOBILE_LEAD_PERMISSION_FILTER_ENABLED==="true",intake:intake.trim(),intakeFilterAvailable:process.env.CRM_EDUCATION_PROFILE_ENABLED==="true"&&process.env.CRM_INTAKE_FILTER_ENABLED==="true"&&process.env.CRM_MOBILE_INTAKE_FILTER_ENABLED==="true",tag:tag.trim(),tagFilterAvailable:process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED==="true"&&process.env.CRM_LEAD_TAG_FILTER_ENABLED==="true"&&process.env.CRM_MOBILE_LEAD_TAG_FILTER_ENABLED==="true",teamFilterAvailable:canManage(staff)&&process.env.CRM_LEAD_TEAM_FILTER_ENABLED==="true"&&process.env.CRM_MOBILE_LEAD_TEAM_FILTER_ENABLED==="true",team, sourceDateFilterAvailable:process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED==="true",source:source.trim(),receivedFrom,receivedThrough,serviceDestinationFilterAvailable:process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED==="true",service:service.trim(),destination:destination.trim(),stage, priority, owner, page, hasMore: page < 10000 && page * 25 < result.total });
    }
    if (params.resource === "lead" || params.resource === "lead-reopen") {
      if (request.method !== "PATCH") return reply({ error: "Method not allowed." }, 405);
      const staff = await mobileStaff(request);
      const reopening=params.resource==="lead-reopen";
      const id = reopening ? reminderId(request) : recordId(request);
      if (!isJson(request)) return reply({ error: "Expected JSON." }, 415);
      const body=await boundedBody(request,16384,"Lead update");
      const { version, stage, priority, reason = "", reopenReminderAt } = await new Response(body).json().catch(() => null) ?? {};
      if(reopening !== (reopenReminderAt!==undefined) ||
          (reopening && (typeof reopenReminderAt!=="string" || !reopenReminderAt.trim() || reopenReminderAt.length>40)))
        return reply({error:"Invalid reminder."},400);
      if (!Number.isSafeInteger(version) || version < 0 || typeof stage !== "string" ||
          typeof priority !== "string" || typeof reason !== "string") {
        return reply({ error: "Invalid lead update." }, 400);
      }
      const form = new FormData();
      for (const [key, value] of Object.entries({ version: String(version), stage, priority, reason })) form.set(key, value);
      if(reopenReminderAt!==undefined) form.set("reopenReminderAt",reopenReminderAt);
      return reply(editableLead(await updateLead(staff, id, form, "stage-priority"),staff));
    }
    if (params.resource !== "session") return reply({ error: "Unknown resource." }, 404);
    if (request.method === "DELETE") {
      await appwrite("/account/sessions/current", { method: "DELETE", session: sessionFrom(request) });
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "POST") return reply({ error: "Method not allowed." }, 405);
    if (!isJson(request)) {
      return reply({ error: "Expected JSON." }, 415);
    }
    const body = await request.json().catch(() => null);
    const { email, password } = body ?? {};
    if (typeof email !== "string" || !email.trim() || email.length > 254 ||
        typeof password !== "string" || !password || password.length > 512) {
      return reply({ error: "Enter your staff username or email and password." }, 400);
    }
    const allowTeamCalendar=process.env.CRM_APPOINTMENT_WEEK_ENABLED==='true'&&process.env.CRM_MOBILE_APPOINTMENT_WEEK_ENABLED==='true'&&process.env.CRM_MOBILE_TEAM_CALENDAR_ENABLED==='true';
    const { secret, expire, staff } = await openStaffSession(email.trim(), password, allowTeamCalendar);
    const expiresAt = Math.min(Date.parse(expire), Date.now() + 8 * 60 * 60 * 1000);
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
      await appwrite("/account/sessions/current", { method: "DELETE", session: secret });
      return reply({ error: "Could not establish a staff session." }, 503);
    }
    return reply({ token: issueToken(secret, expiresAt), expiresAt, staffId:staff.$id,name: staff.name, role: staff.role,...(process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED==='true'&&process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_ENABLED==='true'&&!isRestrictedManager(staff)&&canUseCRM(staff)?{counselorAvailabilityAvailable:true,...(process.env.CRM_COUNSELOR_AVAILABILITY_LEAVE_ENABLED==='true'?{counselorLeaveAvailable:true}:{})}:{}),...(process.env.CRM_STAFF_TIMEZONE_ENABLED==="true"&&process.env.CRM_MOBILE_STAFF_TIMEZONE_ENABLED==="true"?{timezoneAvailable:true,displayTimezone:staff.displayTimezone||"Asia/Karachi"}:{}),...(isRestrictedManager(staff)&&allowTeamCalendar?{teamCalendarOnly:true,teamLostReasonReportAvailable:teamLostReasonReportEnabled(),teamCaseTrackingAvailable:teamCaseTrackingEnabled(),teamCaseFollowUpsAvailable:teamCaseFollowUpsEnabled(),teamCaseTaskActionsAvailable:teamCaseTaskActionsEnabled(),teamCaseReviewAvailable:teamCaseReviewEnabled(),teamDocumentExpiryPreviewAvailable:process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_PREVIEW_ENABLED==='true'&&process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED==='true'&&process.env.CRM_DOCUMENT_VERSIONING_ENABLED==='true'&&process.env.CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED==='true'&&process.env.CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED==='true'&&process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED==='true',teamDocumentExpiryUpdateAvailable:process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_UPDATE_ENABLED==='true'&&process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED==='true'&&process.env.CRM_DOCUMENT_VERSIONING_ENABLED==='true'&&process.env.CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED==='true'&&process.env.CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED==='true'&&process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED==='true',teamDocumentExpiryAvailable:process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED==='true'&&process.env.CRM_DOCUMENT_VERSIONING_ENABLED==='true'&&process.env.CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED==='true'&&process.env.CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED==='true'&&process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED==='true'}:{}) });
  });
}
