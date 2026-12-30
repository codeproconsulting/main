import { useState } from "react";
import { canEditReminder, reminderReturn } from "./enquiry-reminder";
import {reportOrigin} from './enquiry-report-navigation';
import {taskReturn} from './task-return.server';
import {caseLeadOrigin,caseTaskOrigin} from './case-navigation';
import {historyOrigin,historyUrl,reportUrl} from './consultation-navigation';
import {appointmentOrigin,workOrigin} from './work-navigation';
import {useLeadReturn} from "./lead-continuity";
import {deadlineReturn} from './deadline-scope';
import { officeDateTimeInput, normalizeOfficeTime, officeDateTimeValue } from "./office-date";
import { espoReview, leadSheetFields, withoutEspoHistory } from "./enquiry-profile";
import {useStaffDate,useStaffTimezone} from "./display-timezone";
import {communicationFor} from "./communication-preferences.server";
import {customFieldsFor} from "./custom-fields.server";
import {contactChannels,contactOutcomes} from "./contact-attempt";
import {recordContactAttempt} from "./contact-attempt.server";
import TaskReminderSelect from "./task-reminder-select";
import { randomUUID } from "node:crypto";
import { Form, Link, data, redirect, useActionData, useLocation, useLoaderData, useNavigation } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { requireStaff, sameOrigin } from "./auth.server";
import { resolveDuplicate, changeContactGroup, contactEnquiries, relatedEnquiries, queuePage, activityFor, addNote, createTask, field, leadFor, listStaff, UnconfirmedMutation, updateLead } from "./crm.server";
import { canManage, isRestrictedManager, taskTypes, priorities, editStageChoices, stageLabel, closureStages } from "./domain";
import { ActionError, Back, Badge, PageHeading, Submit } from "./ui";
export async function loader({ request, params }: LoaderFunctionArgs) {
 const staff=await requireStaff(request, true); const lead=await leadFor(staff,params.id!);
 const [activities,team]=await Promise.all([activityFor(staff,lead),canManage(staff)?listStaff():Promise.resolve([staff])]);
 const url = new URL(request.url);
 const match = url.searchParams.get("match") === "phone" ? "phone" : "email";
 const relatedPage = queuePage(url.searchParams.get("relatedPage"));
 const related = await relatedEnquiries(staff, lead.$id, match, relatedPage);
 const contactPage = queuePage(url.searchParams.get("contactPage"));
 const contact = canManage(staff) ? await contactEnquiries(staff, lead, contactPage) : null;
 const {contactGroup, duplicateOf, duplicatePriorStage, ...fullEnquiry} = lead;
 let communicationStatus:''|'restricted'|'unavailable'='';if(process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED==='true'&&!duplicateOf)try{const preferences=await communicationFor(staff,lead.$id);if(preferences.value.doNotContact||preferences.value.permission==='withdrawn')communicationStatus='restricted';}catch(error){if(error instanceof Response&&[302,401,403,404].includes(error.status))throw error;communicationStatus='unavailable';}
 let customFieldsStatus:''|'missing'|'unavailable'='';if(process.env.CRM_CUSTOM_FIELDS_ENABLED==='true'&&!duplicateOf)try{if((await customFieldsFor(staff,lead.$id)).missingCurrent)customFieldsStatus='missing';}catch(error){if(error instanceof Response&&[302,401,403,404].includes(error.status))throw error;customFieldsStatus='unavailable';}
 const { $id, $createdAt, name, email, phone, country, details, stage, priority, service, source, version, owner, nextFollowUp, assignedAt } = fullEnquiry;
 const enquiry = isRestrictedManager(staff)
   ? { $id, $createdAt, name, email, phone, country, details:withoutEspoHistory(details), stage, priority, service, source, version, owner: owner ? "assigned" : "", nextFollowUp: "", assignedAt }
   : fullEnquiry;
 return {reviewOrigin:reportOrigin(url.searchParams,lead.$id,staff.role,process.env.CRM_STAGE_AGE_REPORT_ENABLED==="true"),consultationOrigin:historyOrigin(url.searchParams,staff.role,isRestrictedManager(staff)),queueReturn:taskReturn(url.search,staff,{enquiry:lead.$id}),batchTasksAvailable:process.env.CRM_BULK_FOLLOW_UPS_ENABLED==="true",paymentReferencesAvailable:process.env.CRM_PAYMENT_REFERENCES_ENABLED==="true"&&staff.role==="owner",handoffInspectionAvailable:process.env.CRM_HANDOFF_INSPECTION_ENABLED==="true"&&canManage(staff),assignmentTimestampAvailable:process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED==="true",activityHistoryAvailable:process.env.CRM_ACTIVITY_HISTORY_ENABLED==="true"&&!isRestrictedManager(staff),nextActionAvailable:process.env.CRM_NEXT_ACTION_ENABLED==="true"&&(!duplicateOf||canManage(staff)),messageTemplatesAvailable:process.env.CRM_MESSAGE_TEMPLATES_ENABLED==="true"&&process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED==="true"&&!duplicateOf&&!isRestrictedManager(staff),collaborationAvailable:process.env.CRM_LEAD_COLLABORATION_ENABLED==="true"&&!duplicateOf&&!isRestrictedManager(staff),immigrationProfileAvailable:process.env.CRM_IMMIGRATION_PROFILE_ENABLED==="true",qualificationAvailable:process.env.CRM_LEAD_QUALIFICATION_ENABLED==="true",tagsAvailable:process.env.CRM_LEAD_TAGS_ENABLED==="true",educationProfileAvailable:process.env.CRM_EDUCATION_PROFILE_ENABLED==="true",communicationStatus,communicationAvailable:process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED==="true"&&!duplicateOf,customFieldsStatus,customFieldsAvailable:process.env.CRM_CUSTOM_FIELDS_ENABLED==="true"&&!duplicateOf,contactLogAvailable:process.env.CRM_CONTACT_LOG_ENABLED==="true"&&!isRestrictedManager(staff)&&!duplicateOf,contactSubmissionId:randomUUID(),reminderOffsetsAvailable:process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED==="true",taskDelegationAvailable:process.env.CRM_TASK_DELEGATION_ENABLED==="true",taskDetailsAvailable:process.env.CRM_TASK_DETAILS_ENABLED==="true",recurrenceAvailable:process.env.CRM_TASK_RECURRENCE_ENABLED==="true",taskSubmissionId:randomUUID(),followUpNoteId:randomUUID(),staff,lead:enquiry,activities,team,related,match,relatedPage,contactPage,contact,isDuplicate:Boolean(duplicateOf),retainedEnquiry:canManage(staff)?duplicateOf:undefined,linked:canManage(staff) && Boolean(contactGroup)};
}
export async function action({ request,params }: ActionFunctionArgs) {
 const staff=await requireStaff(request, true); sameOrigin(request); const form=await request.formData();
 const followUpRetry=form.get("intent")==="follow-up-note"?{followUpNoteId:String(form.get("submissionId")??""),followUpText:String(form.get("note")??"").slice(0,5000)}:{};
 const contactRetry=form.get("intent")==="contact-attempt"?{contactSubmissionId:String(form.get("submissionId")??""),contactChannel:String(form.get("channel")??""),contactOutcome:String(form.get("outcome")??""),contactNote:String(form.get("note")??"")}:{};
 const taskRetry = form.get("intent") === "task" ? {
  taskSubmissionId: String(form.get("submissionId") ?? ""), taskTitle: String(form.get("title") ?? ""), taskDueAt: String(form.get("dueAt") ?? ""),taskRecurrence:String(form.get("recurrence")??""),taskReminderOffsets:String(form.get("reminderOffsets")??"0"),taskType:String(form.get("taskType")??"General"),taskPriority:String(form.get("taskPriority")??"Normal"),
 } : {};
 try {
  const intent=field(form,"intent");
  if(isRestrictedManager(staff) && intent!=="update") throw new Response("Access denied", {status:403});
  if(intent==="task")normalizeOfficeTime(form,"dueAt");
  if(intent==="update"&&!isRestrictedManager(staff)){
    normalizeOfficeTime(form,"nextFollowUp");
    if(form.has("reopenReminderAt")){
      const local=field(form,"reopenReminderAt",40);
      if(local){
        if(form.getAll("reopenReminderAt").length!==1 || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local) ||
            field(form,"confirmReopenReminder")!=="yes")
          throw new Response("Check the new reminder and confirm the change.",{status:400});
        form.set("reopenReminderAt",new Date(officeDateTimeValue(local)).toISOString());
      }
    }
  }
  if(intent==="update") {await updateLead(staff,params.id!,form,isRestrictedManager(staff) ? "stage-priority" : "full");if(canManage(staff)&&process.env.CRM_LEAD_COLLABORATION_ENABLED==="true"&&form.get("writeHandoff")==="yes")return redirect(`/admin/leads/${params.id!}/handoff`);}
  else if(intent==="link-match") {
   const matchId = field(form,"matchEnquiry",36);
   if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(matchId) || !field(form,"targetVersion")) {
    throw new Response("Choose an enquiry from the match list.",{status:400});
   }
   form.set("contactOperation","join");
   form.set("targetEnquiry",params.id!);
   await changeContactGroup(staff,matchId,form);
  }
  else if(intent==="mark-duplicate" || intent==="restore-duplicate") await resolveDuplicate(staff,params.id!,form);
  else if(intent==="contact") await changeContactGroup(staff,params.id!,form);
  else if(intent==="contact-attempt") await recordContactAttempt(staff,params.id!,{submissionId:field(form,"submissionId",36),channel:field(form,"channel",30),outcome:field(form,"outcome",30),note:field(form,"note",2000)});
  else if(intent==="follow-up-note") {
    const submissionId=field(form,"submissionId",36);
    if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(submissionId))throw new Response("Reload the follow-up form.",{status:400});
    await addNote(staff,params.id!,field(form,"note",5000),submissionId,true);
  }
  else if(intent==="note") await addNote(staff,params.id!,field(form,"note",5000));
  else if(intent==="task") await createTask(staff,params.id!,form);
  else throw new Response("Unknown action",{status:400});
  return {error:"",success:true,savedIntent:intent};
 } catch(error) { if(error instanceof Response && ([400,409].includes(error.status) || error instanceof UnconfirmedMutation)) return data({error:await error.text(),success:false,conflict:error.status===409,...taskRetry,...contactRetry,...followUpRetry},{status:error.status}); if(error instanceof Response) throw error; return data({error:form.get("intent") === "task" ? "Could not confirm follow-up creation. Retry this same form; check history before reopening it." : "Could not save. Refresh to check the latest state before retrying.",success:false,...taskRetry,...contactRetry,...followUpRetry},{status:503}); }
}
function StageField({current, allowReminder, existing}: {current:string; allowReminder:boolean; existing?:string}) {
  const [stage, setStage]=useState(current);
  const [date, setDate]=useState("");
  const closed=(value:string)=>closureStages.some(s=>s===value);
  const reopening=allowReminder && closed(current) && !closed(stage);
  const displayDate=useStaffDate();
  return <>
    <label>Stage<select name="stage" value={stage} onChange={e=>{setStage(e.target.value);setDate("");}}>
      {editStageChoices(current).map(s=><option value={s} key={s}>{stageLabel(s)}</option>)}
    </select></label>
    {reopening&&<div className="crm-form">
      <label>Reminder on reopening (Pakistan time)
        <input name="reopenReminderAt" type="datetime-local" value={date} onChange={e=>setDate(e.target.value)}/>
      </label>
      {date?<><p className="crm-muted">Add a reason below, up to 500 characters. Existing tasks stay separate.</p>
        <label key={date}><input name="confirmReopenReminder" type="checkbox" value="yes" required/> Reopen with this reminder{existing?" replacing "+displayDate(existing):""}</label></>
        :<p className="crm-muted">{existing?"Leave blank to keep "+displayDate(existing)+". ":""}If a next action is required, choose a future date or keep a scheduled task or appointment.</p>}
    </div>}
  </>;
}

export default function LeadDetail() {const backToDeadline=deadlineReturn(useLocation().search);const displayDate=useStaffDate(),timezone=useStaffTimezone();
 const {reviewOrigin,consultationOrigin,queueReturn,batchTasksAvailable,paymentReferencesAvailable,handoffInspectionAvailable,assignmentTimestampAvailable,activityHistoryAvailable,nextActionAvailable,messageTemplatesAvailable,collaborationAvailable,immigrationProfileAvailable,qualificationAvailable,tagsAvailable,educationProfileAvailable,communicationStatus,communicationAvailable,customFieldsStatus,customFieldsAvailable,contactLogAvailable,contactSubmissionId,reminderOffsetsAvailable,taskDelegationAvailable,taskDetailsAvailable,recurrenceAvailable,taskSubmissionId,followUpNoteId,staff,lead,activities,team,related,match,relatedPage,contact,contactPage,linked,isDuplicate,retainedEnquiry}=useLoaderData<typeof loader>(); const result=useActionData<typeof action>(); let details:Record<string,unknown>={};try{details=JSON.parse(lead.details);}catch{}
 const navigation=useNavigation();
 const savingLead=navigation.state!=="idle"&&navigation.formData?.get("intent")==="update";
 const savedIntent=result&&"savedIntent" in result?result.savedIntent:"";
 const returnKey=useLeadReturn(lead.$id);
 const matchSearch=queueReturn?queueReturn.detailSearch+"&":reviewOrigin?reviewOrigin.search+"&":"?";
 const reminders=useLocation().state?.reminders;
 const backToReminders=reminderReturn(reminders);
 const workSearch=useLocation().search;
 const inbox=appointmentOrigin(workSearch)??caseTaskOrigin(workSearch)??caseLeadOrigin(workSearch)??workOrigin(workSearch,false);
 const {fields:original,followUps:imported,previous,revision,unavailable}=espoReview(lead.details);
 const sheet=leadSheetFields(lead.details);
 const followUpToken=result&&"followUpNoteId" in result?String(result.followUpNoteId):followUpNoteId;
 const contactToken=result&&"contactSubmissionId" in result?String(result.contactSubmissionId):contactSubmissionId;
 const taskToken = result && "taskSubmissionId" in result ? String(result.taskSubmissionId) : taskSubmissionId;
 return <>{queueReturn?<Back to={queueReturn.url}>{queueReturn.label}</Back>:reviewOrigin?<Back to={reviewOrigin.url}>{reviewOrigin.label}</Back>:consultationOrigin?<Back to={reportUrl(consultationOrigin)}>{consultationOrigin.kind==="personal"?"Back to my consultations":"Back to consultation report"}</Back>:inbox?<Back to={inbox.url}>{inbox.label}</Back>:backToDeadline?<Back to={backToDeadline}>Back to follow-up deadlines</Back>:backToReminders?<Back to={backToReminders}>Back to reminders</Back>:returnKey?<Link className="crm-back" to="/admin/leads" state={{leadPage:returnKey}}>← Back to results</Link>:<Back to="/admin/leads">All enquiries</Back>}<PageHeading eyebrow={`${lead.service.toUpperCase()} · ${lead.$id}`} title={lead.name} description={`${original.length ? "Imported" : "Received"} ${displayDate(lead.$createdAt)} · ${lead.source}`}><div className="flex flex-wrap gap-2">{nextActionAvailable&&<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/next-action`}>Next action</Link>}{nextActionAvailable&&<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/appointments`}>Review appointments</Link>}{nextActionAvailable&&isRestrictedManager(staff)&&<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/team-follow-ups`}>Review follow-ups</Link>}{collaborationAvailable&&<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/handoff`}>Handoff note</Link>}{handoffInspectionAvailable&&<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/handoff-inspection`}>Inspect handoff</Link>}{immigrationProfileAvailable&&<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/immigration-profile`}>Immigration profile</Link>}{qualificationAvailable&&<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/qualification`}>Qualification</Link>}{tagsAvailable&&<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/tags`}>Tags</Link>}{educationProfileAvailable&&<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/education-profile`}>Education profile</Link>}{communicationStatus&&<span className="crm-alert" role="status">{communicationStatus==='restricted'?'Contact restriction recorded. Review before contacting.':'Communication preferences are unavailable.'}</span>}{messageTemplatesAvailable&&<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/message-templates`}>Message templates</Link>}{communicationAvailable&&<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/communication`}>Communication preferences</Link>}{customFieldsStatus&&<span className="crm-alert" role="status">{customFieldsStatus==='missing'?'Required custom fields are incomplete.':'Custom-field requirements are unavailable.'}</span>}{customFieldsAvailable&&<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/custom-fields`}>Custom fields</Link>}<Badge tone="pink">{stageLabel(lead.stage)}</Badge>{!isRestrictedManager(staff) && <><Link className="crm-button secondary" to={`/admin/applications?new=1&leadId=${lead.$id}`}>New application</Link><Link className="crm-button secondary" to={`/admin/appointments?new=1&leadId=${lead.$id}`}>Book appointment</Link></>}<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/documents`}>Documents</Link><Link className="crm-button secondary" to={historyUrl(lead.$id,consultationOrigin)}>Consultations</Link>{paymentReferencesAvailable&&<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/payments`}>Payment references</Link>}</div></PageHeading><ActionError error={result?.error}/>
{!isRestrictedManager(staff)&&(imported.length>0||previous.length>0||unavailable)&&<a className="crm-import-link" href="#imported-responses">
  {unavailable?"Check imported follow-ups":`EspoCRM · ${imported.length} current ${imported.length===1?"response":"responses"}`}
  {!!previous.length&&<span>{previous.length} earlier {previous.length===1?"response":"responses"}</span>}
</a>}
{assignmentTimestampAvailable&&lead.owner&&<p className="crm-muted">Assigned: {lead.assignedAt&&Number.isFinite(Date.parse(lead.assignedAt))?displayDate(lead.assignedAt):"Date not recorded"}</p>}
{isDuplicate && <section className="crm-panel crm-padded">
  <h2>Archived as a duplicate</h2>
  {retainedEnquiry && <>
    <Link to={`/admin/leads/${retainedEnquiry}`}>Open retained enquiry</Link>
    <Form method="post" className="crm-form">
      <input type="hidden" name="intent" value="restore-duplicate"/>
      <input type="hidden" name="version" value={lead.version}/>
      <label>Reason for restoring<textarea name="reason" required maxLength={2000}/></label>
      <div><Submit>Restore enquiry</Submit></div>
    </Form>
  </>}
</section>}{result && "conflict" in result && result.conflict && <p><Link reloadDocument className="crm-button secondary" to={`/admin/leads/${lead.$id}`}>Reload latest lead</Link></p>}{result?.success && !savingLead && <p className="crm-success" role="status">{savedIntent==="task"?"Follow-up saved. You can schedule another below.":savedIntent==="follow-up-note"?"Follow-up note saved.":"Saved to the workspace."}</p>}<div className="crm-detail-grid"><div><section className="crm-panel crm-padded"><h2>Contact & profile</h2><dl className="crm-details"><div><dt>Email</dt><dd><a href={`mailto:${lead.email}`}>{lead.email}</a></dd></div><div><dt>Phone</dt><dd>{lead.phone}</dd></div><div><dt>Destination</dt><dd>{lead.country || "To confirm"}</dd></div>
 {sheet&&<>
  <div><dt>Address</dt><dd style={{whiteSpace:'pre-wrap'}}>{sheet.address||'Not supplied'}</dd></div>
  <div><dt>Last qualification</dt><dd>{sheet.qualification||'Not supplied'}</dd></div>
 </>}{Object.entries(details).filter(([,v])=>v && typeof v!=="object").map(([k,v])=><div key={k}><dt>{k.replace(/([A-Z])/g," $1")}</dt><dd>{String(v)}</dd></div>)}</dl></section>{!isRestrictedManager(staff)&&<section className="crm-panel crm-padded" id="enquiry-follow-ups">
  <h2>Follow-ups</h2>
  {lead.nextFollowUp&&<p>Enquiry reminder · {displayDate(lead.nextFollowUp)}</p>}
  <div className="crm-actions">
    {!isDuplicate&&<a className="crm-button" href="#schedule-follow-up">Schedule a follow-up</a>}
    {!isRestrictedManager(staff)&&!isDuplicate&&canEditReminder(lead)&&<Link className="crm-button secondary" state={backToReminders?{reminders}:undefined} to={`/admin/enquiry-reminders/${lead.$id}`}>{lead.nextFollowUp?"Edit reminder":"Set reminder"}</Link>}
    {(batchTasksAvailable||taskDelegationAvailable||nextActionAvailable)&&<Link className="crm-button secondary" to={`/admin/tasks?status=Open&leadId=${lead.$id}`}>View tasks and outcomes</Link>}
  </div>
  {!isDuplicate&&<details open={Boolean(result&&"followUpText" in result)}>
    <summary>Log a follow-up note</summary>
    <Form key={followUpToken} method="post" className="crm-form">
      <input type="hidden" name="intent" value="follow-up-note"/>
      <input type="hidden" name="submissionId" value={followUpToken}/>
      <label>Conversation or outcome<textarea name="note" required maxLength={5000} rows={3} defaultValue={result&&"followUpText" in result?String(result.followUpText):""}/></label>
      <small>Saved to the internal timeline. Schedule a task separately for a reminder.</small>
      <div><Submit>Save follow-up note</Submit></div>
    </Form>
  </details>}
  {(unavailable||imported.length>0||previous.length>0)&&<section className="crm-espo-responses" id="imported-responses" tabIndex={-1} aria-labelledby="imported-label">
    <h3 id="imported-label">Imported follow-ups</h3>
    {unavailable?<p role="alert">The imported history needs review. Ask an administrator to check the source record.</p>:<>
      <p className="crm-muted">{imported.length?"Read-only responses from EspoCRM, in follow-up order.":"The latest export has no filled follow-up fields."}</p>
      {imported.map(entry=><article key={entry.key}>
        <strong>Follow-up {entry.level}</strong>
        <p>{entry.text}</p>
      </article>)}
      {!!previous.length&&<details><summary>Earlier responses ({previous.length})</summary>
        <p className="crm-muted">These entries were edited or cleared in EspoCRM. Most recent changes appear first.</p>
        {previous.map(item=><article key={item.revision+"-"+item.key}>
          <strong>Follow-up {item.level} · Earlier wording</strong><p>{item.text}</p>
        </article>)}
      </details>}
    </>}
  </section>}
</section>}{original.length>0&&<section className="crm-panel crm-padded"><details><summary>{sheet?'Original CSV fields':revision?'Latest EspoCRM fields':'Original EspoCRM fields'}</summary><dl className="crm-details">{original.map(field=><div key={field.key}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl></details></section>}<section className="crm-panel crm-padded"><h2>Other enquiries with matching contact details</h2>
<p className="crm-muted">Matches are suggestions, not confirmed duplicates. Shared or family contact details may belong to different people. Each enquiry keeps its own status and assignment. Only enquiries you can access appear here.</p>
<Form method="get" className="crm-filters"><label>Match by<select name="match" defaultValue={match}><option value="email">Same email</option><option value="phone">Same phone</option></select></label><button className="crm-button secondary">Find matches</button></Form>
<p>{related.total} other accessible enquiries · Page {relatedPage}</p>
{related.documents.length ? <div className="crm-table-wrap"><table className="crm-table"><thead><tr><th>Enquiry</th><th>Service / destination</th><th>Stage</th><th>Counselor</th>{linked && !isDuplicate && <th>Contact link</th>}</tr></thead><tbody>{related.documents.map(row => <tr key={row.$id}><td><Link to={`/admin/leads/${row.$id}`}>{row.name}</Link><small>{displayDate(row.$createdAt)}</small></td><td>{row.service}<small>{row.country || "To confirm"}</small></td><td>{row.stage}</td><td>{team.find(member => member.$id === row.owner)?.name || (row.owner ? "Assigned counselor" : "Unassigned")}</td>
{linked && !isDuplicate && <td><Form method="post">
  <input type="hidden" name="intent" value="link-match"/>
  <input type="hidden" name="matchEnquiry" value={row.$id}/>
  <input type="hidden" name="version" value={row.version}/>
  <input type="hidden" name="targetVersion" value={lead.version}/>
  <Submit>Confirm same contact</Submit>
</Form></td>}</tr>)}</tbody></table></div> : <p>No matching enquiries in this view.</p>}
<div className="crm-pagination">{relatedPage > 1 && <Link to={`${matchSearch}match=${match}&relatedPage=${relatedPage - 1}`}>Previous matches</Link>}{relatedPage < 10000 && relatedPage * 25 < related.total && <Link to={`${matchSearch}match=${match}&relatedPage=${relatedPage + 1}`}>Next matches</Link>}</div>
<p className="crm-muted">Older enquiries appear after their normalized contact fields have been backfilled. A match does not merge or change any record.</p>
</section>{contact && <section className="crm-panel crm-padded">
  <h2>Confirmed contact</h2>
  <p>Link enquiries only after confirming they belong to the same person.</p>
  {linked && <><p>{contact.total} other linked enquiries</p>
    <Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/contact`}>Open contact profile</Link>
    <ul>{contact.documents.map(row => <li key={row.$id}><Link to={`/admin/leads/${row.$id}`}>{row.name} · {row.country || row.service} · {row.stage}</Link>
      {!isDuplicate && row.service.trim().toLowerCase() === lead.service.trim().toLowerCase() &&
        row.country.trim().toLowerCase() === lead.country.trim().toLowerCase() &&
        <Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/duplicate-review?retain=${encodeURIComponent(row.$id)}`}>
          Review duplicate
        </Link>}
    </li>)}</ul>
    <div className="crm-pagination">
      {contactPage > 1 && <Link to={`${matchSearch}match=${match}&relatedPage=${relatedPage}&contactPage=${contactPage - 1}`}>Previous linked enquiries</Link>}
      {contactPage < 10000 && contactPage * 25 < contact.total && <Link to={`${matchSearch}match=${match}&relatedPage=${relatedPage}&contactPage=${contactPage + 1}`}>Next linked enquiries</Link>}
    </div>
  </>}
  {!isDuplicate && <Form method="post" className="crm-form">
    <input type="hidden" name="intent" value="contact"/>
    <input type="hidden" name="version" value={lead.version}/>
    <input type="hidden" name="contactOperation" value={linked ? "unlink" : "create"}/>
    <div><Submit>{linked ? "Unlink this enquiry" : "Start a contact group"}</Submit></div>
  </Form>}
  {!linked && !isDuplicate && <Form method="post" className="crm-form">
    <input type="hidden" name="intent" value="contact"/>
    <input type="hidden" name="version" value={lead.version}/>
    <input type="hidden" name="contactOperation" value="join"/>
    <label>Reference of an enquiry already in the contact group<input name="targetEnquiry" required maxLength={36}/></label>
    <div><Submit>Confirm and link enquiry</Submit></div>
  </Form>}
</section>}{!isRestrictedManager(staff) && <section className="crm-panel crm-padded"><h2>Conversation timeline</h2>{activityHistoryAvailable&&<Link className="crm-button secondary" to={`/admin/leads/${lead.$id}/activity`}>View full activity history</Link>}{contactLogAvailable&&<Form key={contactToken} method="post" className="crm-form"><input type="hidden" name="intent" value="contact-attempt"/><input type="hidden" name="submissionId" value={contactToken}/><label>Contact channel<select name="channel" defaultValue={result&&"contactChannel" in result?String(result.contactChannel):"Phone"}>{contactChannels.map(value=><option key={value}>{value}</option>)}</select></label><label>Outcome<select name="outcome" defaultValue={result&&"contactOutcome" in result?String(result.contactOutcome):"No answer"}>{contactOutcomes.map(value=><option key={value}>{value}</option>)}</select></label><label>Notes (optional)<textarea name="note" maxLength={2000} defaultValue={result&&"contactNote" in result?String(result.contactNote):""}/></label><p className="crm-muted">Logging an attempt does not change the enquiry stage or send a message.</p><Submit>Log contact attempt</Submit></Form>}<Form method="post" className="crm-form"><input type="hidden" name="intent" value="note"/><label>Add an internal note<textarea name="note" required maxLength={5000} rows={3} placeholder="What did you discuss? What happens next?"/></label><Submit>Add note</Submit></Form><div className="crm-timeline">{activities.map(a=><article key={a.id}><span className="crm-timeline-dot"/><strong>{a.followUp?"Follow-up note":a.event}</strong><small>{displayDate(a.at)} · {(a.actor==="system-repair"&&(a.event.startsWith("Handoff record repair")||a.event.startsWith("Handoff review closure"))?"Supervised system repair":team.find(s=>s.$id===a.actor)?.name || "Team member")}</small>{a.changes?.map(change=><p key={change.field}>{change.field === "owner" ? "Assignment" : change.field === "stage" ? "Stage" : "Priority"}: {change.field === "owner" ? (change.from ? team.find(person=>person.$id===change.from)?.name || "Team member" : "Unassigned") : change.from} → {change.field === "owner" ? (change.to ? team.find(person=>person.$id===change.to)?.name || "Team member" : "Unassigned") : change.to}</p>)}{a.channel&&<p>{a.channel} · {a.outcome}</p>}{a.note&&<p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{a.note}</p>}{a.event==="Note added"&&<Link to={`/admin/leads/${lead.$id}/notes/${a.id}`}>Review or correct note</Link>}{a.reminder&&<p>Reminder · {a.reminder.from?displayDate(a.reminder.from):"None"} → {a.reminder.to?displayDate(a.reminder.to):"Cleared"}</p>}{a.reason&&<p>{a.reason}</p>}{a.title&&<p>{a.title} · {displayDate(a.dueAt)}</p>}</article>)}</div></section>}</div><aside>{!isDuplicate && <><section className="crm-panel crm-padded"><h2>Lead management</h2><Form key={lead.$id+":"+lead.version} method="post" aria-busy={savingLead}>
      <fieldset className="crm-form crm-lead-fields" disabled={savingLead} aria-label="Lead management">
      <input type="hidden" name="intent" value="update"/><input type="hidden" name="version" value={lead.version}/><StageField current={lead.stage} allowReminder={!isRestrictedManager(staff)} existing={lead.nextFollowUp}/>{canManage(staff)&&<label>Assigned counselor<select name="owner" defaultValue={lead.owner}><option value="">Unassigned</option>{team.filter(s=>["owner","admin","manager","counselor"].includes(s.role)).map(s=><option value={s.$id} key={s.$id}>{s.name}</option>)}</select></label>}<label>Priority<select name="priority" defaultValue={lead.priority}>{priorities.map(s=><option key={s}>{s}</option>)}</select></label><label>Change / handoff reason<textarea name="reason" rows={2} maxLength={2000} placeholder="Required for reassignment or closure"/></label>{canManage(staff)&&collaborationAvailable&&<label><input type="checkbox" name="writeHandoff" value="yes"/> After saving, open handoff note (saved separately)</label>}<Submit/>
      </fieldset>
    </Form></section>{!isRestrictedManager(staff) && <section className="crm-panel crm-padded"><h2 id="schedule-follow-up">{result?.success&&savedIntent==="task"?"Add another follow-up":"Schedule a follow-up"}</h2>{(taskDelegationAvailable||nextActionAvailable)&&<p><Link to={`/admin/tasks?leadId=${lead.$id}`}>Review all lead follow-ups →</Link></p>}<Form key={taskToken} method="post" className="crm-form"><input name="intent" type="hidden" value="task"/><input name="submissionId" type="hidden" value={taskToken}/><label>What needs to happen?<input name="title" defaultValue={result && "taskTitle" in result ? String(result.taskTitle) : ""} maxLength={300} required placeholder="Call to discuss course shortlist"/></label><label>Due date and time (PKT)<input type="datetime-local" step="any" name="dueAt" defaultValue={result && "taskDueAt" in result ? officeDateTimeInput(String(result.taskDueAt)) : ""} required/></label>{taskDetailsAvailable&&<><label>Task type<select name="taskType" defaultValue={result&&"taskType"in result?String(result.taskType):"General"}>{taskTypes.map(value=><option key={value}>{value}</option>)}</select></label><label>Task priority<select name="taskPriority" defaultValue={result&&"taskPriority"in result?String(result.taskPriority):"Normal"}>{priorities.map(value=><option key={value}>{value}</option>)}</select></label></>}{reminderOffsetsAvailable&&<TaskReminderSelect value={result&&"taskReminderOffsets" in result?result.taskReminderOffsets:"0"}/>} {recurrenceAvailable&&<label>Repeat<select name="recurrence" defaultValue={result&&"taskRecurrence" in result?String(result.taskRecurrence):""}><option value="">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select><small>Next future occurrence is created after completion. Missed dates are skipped; cancelling stops the series.</small></label>}<p className="crm-muted">The task is assigned to the lead owner. Times display in {timezone}. If saving is uncertain, retry this same form; check history before opening another.</p><Submit>Create follow-up</Submit></Form></section>}</>}</aside></div></>;
}
