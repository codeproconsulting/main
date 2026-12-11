import {useStaffDate} from "./display-timezone";
import { Form, Link, data, useActionData, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { requireStaff, sameOrigin } from "./auth.server";
import { field, reconcileDuplicateStage, reconcileDuplicatePriority, reconcileDuplicateFollowUp, repointDuplicateReference, moveDuplicateDocument, moveDuplicateAppointment, moveDuplicateApplication, moveDuplicateConsultation, moveDuplicateTask, previewDuplicate, queuePage, UnconfirmedMutation } from "./crm.server";
import { ActionError, Back, PageHeading, Submit } from "./ui";
import {immigrationFields,immigrationLabels,type ImmigrationProfile} from "./immigration-profile";
import {previewDuplicateImmigration,copyDuplicateImmigration} from "./immigration-profile.server";
import {educationFields,educationLabels,type EducationProfile} from "./education-profile";
import {previewDuplicateEducation,copyDuplicateEducation} from "./education-profile.server";
import {previewDuplicateTags,copyDuplicateTags} from "./lead-tags.server";
import {contactMasterEnabled} from "./contact-master.server";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  const search = new URL(request.url).searchParams;
  const sourceId=params.id??"",retainedId=search.get("retain")??"",includePlan=search.get("merge")==="1";
  const review=await previewDuplicate(staff,sourceId,retainedId,includePlan,queuePage(search.get("taskPage")),queuePage(search.get("consultationPage")),queuePage(search.get("applicationPage")),queuePage(search.get("appointmentPage")),queuePage(search.get("documentPage")),queuePage(search.get("referencePage")));
  const tags=includePlan&&process.env.CRM_LEAD_TAGS_ENABLED==="true"&&process.env.CRM_DUPLICATE_TAG_REVIEW_ENABLED==="true"?await previewDuplicateTags(staff,sourceId,retainedId):null;
  const immigration=includePlan&&process.env.CRM_IMMIGRATION_PROFILE_ENABLED==="true"&&process.env.CRM_DUPLICATE_IMMIGRATION_REVIEW_ENABLED==="true"?await previewDuplicateImmigration(staff,sourceId,retainedId):null;
  if(immigration&&(immigration.sourceLeadVersion!==review.source.version||immigration.retainedLeadVersion!==review.retained.version))throw new Response("The enquiries changed. Reload the review.",{status:409});
  const education=includePlan&&process.env.CRM_EDUCATION_PROFILE_ENABLED==="true"&&process.env.CRM_DUPLICATE_EDUCATION_REVIEW_ENABLED==="true"?await previewDuplicateEducation(staff,sourceId,retainedId):null;
  if(education&&(education.sourceLeadVersion!==review.source.version||education.retainedLeadVersion!==review.retained.version))throw new Response("The enquiries changed. Reload the review.",{status:409});
  if(tags&&(tags.sourceLeadVersion!==review.source.version||tags.retainedLeadVersion!==review.retained.version))throw new Response("The enquiries changed. Reload the review.",{status:409});
  return data({...review,tags,education,immigration,contactMasterAvailable:contactMasterEnabled(),duplicateContactGuard:process.env.CRM_DUPLICATE_CONTACT_GUARD_ENABLED==='true'},{headers:{"Cache-Control":"private, no-store"}});
}

export async function action({ request, params }: ActionFunctionArgs) {
  sameOrigin(request);
  const staff = await requireStaff(request);
  try {
    const form = await request.formData();
    const intent = field(form, "intent");
    const consultation = intent === "move-consultation", application = intent === "move-application", appointment = intent === "move-appointment", document = intent === "move-document", reference = intent === "move-reference", followUpDate = intent === "reconcile-followup-date", priority = intent === "reconcile-priority", stage = intent === "reconcile-stage", tags = intent === "copy-tags", education = intent === "copy-education", immigration = intent === "copy-immigration";
    if (consultation) await moveDuplicateConsultation(staff, params.id ?? "", form);
    else if (immigration) {
      const versions=[field(form,"version"),field(form,"targetVersion"),field(form,"sourceProfileVersion"),field(form,"retainedProfileVersion")];
      if(!versions.every(value=>/^(0|[1-9][0-9]*)$/.test(value)))throw new Response("Invalid immigration review versions.",{status:400});
      await copyDuplicateImmigration(staff,params.id??"",{retainedId:field(form,"retainedEnquiry",36),sourceLeadVersion:Number(versions[0]),retainedLeadVersion:Number(versions[1]),sourceProfileVersion:Number(versions[2]),retainedProfileVersion:Number(versions[3]),selected:form.getAll("immigrationFields").filter((value):value is string=>typeof value==="string"),reason:field(form,"reason",1000)});
    }
    else if (education) {
      const versions=[field(form,"version"),field(form,"targetVersion"),field(form,"sourceProfileVersion"),field(form,"retainedProfileVersion")];
      if(!versions.every(value=>/^(0|[1-9][0-9]*)$/.test(value)))throw new Response("Invalid education review versions.",{status:400});
      await copyDuplicateEducation(staff,params.id??"",{retainedId:field(form,"retainedEnquiry",36),sourceLeadVersion:Number(versions[0]),retainedLeadVersion:Number(versions[1]),sourceProfileVersion:Number(versions[2]),retainedProfileVersion:Number(versions[3]),selected:form.getAll("educationFields").filter((value):value is string=>typeof value==="string"),reason:field(form,"reason",1000)});
    }
    else if (tags) {
      const versions=[field(form,"version"),field(form,"targetVersion"),field(form,"sourceTagVersion"),field(form,"retainedTagVersion")];
      if(!versions.every(value=>/^(0|[1-9][0-9]*)$/.test(value)))throw new Response("Invalid duplicate tag versions.",{status:400});
      await copyDuplicateTags(staff,params.id??"",{retainedId:field(form,"retainedEnquiry",36),sourceLeadVersion:Number(versions[0]),retainedLeadVersion:Number(versions[1]),sourceTagVersion:Number(versions[2]),retainedTagVersion:Number(versions[3]),selected:form.getAll("selectedTags").filter((value):value is string=>typeof value==="string"),reason:field(form,"reason",1000)});
    }
    else if (stage) await reconcileDuplicateStage(staff, params.id ?? "", form);
    else if (priority) await reconcileDuplicatePriority(staff, params.id ?? "", form);
    else if (followUpDate) await reconcileDuplicateFollowUp(staff, params.id ?? "", form);
    else if (reference) {
      const [referenceId, referenceVersion, unexpected] = field(form, "reference", 54).split(":");
      if (unexpected !== undefined) throw new Response("Choose one duplicate reference.", { status: 400 });
      form.set("referenceId", referenceId); form.set("referenceVersion", referenceVersion ?? "");
      await repointDuplicateReference(staff, params.id ?? "", form);
    } else if (document) {
      const [documentId, documentVersion, unexpected] = field(form, "document", 54).split(":");
      if (unexpected !== undefined) throw new Response("Choose one document.", { status: 400 });
      form.set("documentId", documentId); form.set("documentVersion", documentVersion ?? "");
      await moveDuplicateDocument(staff, params.id ?? "", form);
    } else if (appointment) {
      const [appointmentId, appointmentVersion, unexpected] = field(form, "appointment", 54).split(":");
      if (unexpected !== undefined) throw new Response("Choose one appointment.", { status: 400 });
      form.set("appointmentId", appointmentId); form.set("appointmentVersion", appointmentVersion ?? "");
      await moveDuplicateAppointment(staff, params.id ?? "", form);
    } else if (application) {
      const [applicationId, applicationVersion, unexpected] = field(form, "application", 54).split(":");
      if (unexpected !== undefined) throw new Response("Choose one application.", { status: 400 });
      form.set("applicationId", applicationId); form.set("applicationVersion", applicationVersion ?? "");
      await moveDuplicateApplication(staff, params.id ?? "", form);
    } else {
      const [taskId, taskVersion, unexpected] = field(form, "task", 54).split(":");
      if (unexpected !== undefined) throw new Response("Choose one follow-up.", { status: 400 });
      form.set("taskId", taskId);
      form.set("taskVersion", taskVersion ?? "");
      await moveDuplicateTask(staff, params.id ?? "", form);
    }
    return { success: true, error: "", uncertain: false, consultation, application, appointment, document, reference, followUpDate, priority, stage, tags, education, immigration };
  } catch (error) {
    if (error instanceof Response) {
      if (error instanceof UnconfirmedMutation || [400, 409].includes(error.status)) {
        return data({ success: false, error: await error.text(), uncertain: error instanceof UnconfirmedMutation, consultation: false, application: false, appointment: false, document: false, reference: false, followUpDate: false, priority: false, stage: false, tags: false, education: false, immigration: false }, { status: error.status });
      }
      throw error;
    }
    return data({ success: false, error: "Could not confirm the move. Ask an administrator to reconcile it before retrying.", uncertain: true, consultation: false, application: false, appointment: false, document: false, reference: false, followUpDate: false, priority: false, stage: false, tags: false, education: false, immigration: false }, { status: 503 });
  }
}

export default function DuplicateReview() {const displayDate=useStaffDate();
  const { source, retained, checks, readiness, mergePlan, moveBlocker, movableTasks, taskPage, taskTotal, consultationMoveAvailable, consultationBlocker, consultationPage, consultations, consultationTotal, applicationMoveAvailable, applicationPage, applications, applicationTotal, appointmentMoveAvailable, appointmentPage, appointments, appointmentTotal, documentMoveAvailable, documentPage, documents, documentTotal, referenceMoveAvailable, referencePage, references, referenceTotal, followUpDateAvailable, sourceFollowUpDate, retainedFollowUpDate, fieldReview, stageReviewAvailable, stageReviewBlocker, tags, education, immigration, contactMasterAvailable, duplicateContactGuard } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const enquiryPath = `/admin/leads/${source.$id}`;
  const blocked = checks.some(check => check.blocked);
  return <>
    <Back to={enquiryPath}>Back to enquiry</Back>
    <PageHeading eyebrow="CONFIRMED CONTACT" title="Review duplicate enquiry"
      description="Review which enquiry to retain and resolve any linked work before archiving."/>
    <ActionError error={result?.error}/>
    {result?.success && <p className="crm-success" role="status">{result.immigration ? "Selected immigration fields copied to the retained enquiry." : result.education ? "Selected education fields copied to the retained enquiry." : result.tags ? "Missing tags copied to the retained enquiry." : result.stage ? "Stage reconciled on the retained enquiry." : result.priority ? "Priority reconciled on the retained enquiry." : result.followUpDate ? "Follow-up date reconciled on the retained enquiry." : result.reference ? "Duplicate reference updated to the retained enquiry." : result.document ? "Document moved to the retained enquiry." : result.appointment ? "Appointment moved to the retained enquiry." : result.application ? "Application moved to the retained enquiry." : result.consultation ? "Consultation moved to the retained enquiry." : "Follow-up moved to the retained enquiry."}</p>}
    <section className="crm-panel crm-padded">
      <h2>Enquiries</h2>
      <dl className="crm-details">
        <div><dt>Would be archived</dt><dd>{source.name} · {source.stage} · {source.$id}</dd></div>
        <div><dt>Would be retained</dt><dd>{retained.name} · {retained.stage} · {retained.$id}</dd></div>
        <div><dt>Service and destination</dt><dd>{source.service} · {source.country || "To confirm"}</dd></div>
      </dl>
    </section>
    <section className="crm-panel crm-padded">
      <h2>Linked work on the enquiry to archive</h2>
      <dl className="crm-details">{checks.map(({ label, blocked }) =>
        <div key={label}><dt>{label}</dt><dd>{blocked ? "Needs review" : "None"}</dd></div>
      )}</dl>
      {blocked ? <p>Resolve the flagged items before archiving this enquiry.</p> : <>
        <p>Archiving keeps both enquiry records and their history.</p>
        <Form method="post" action={enquiryPath} className="crm-form">
          <input type="hidden" name="intent" value="mark-duplicate"/>
          <input type="hidden" name="version" value={source.version}/>
          <input type="hidden" name="retainedEnquiry" value={retained.$id}/>
          <input type="hidden" name="targetVersion" value={retained.version}/>
          <label>Reason for archiving<textarea name="reason" required maxLength={2000}/></label>
          {result?.uncertain ? <p>Reconcile the previous move before archiving.</p> : <div><Submit>Archive this duplicate</Submit></div>}
        </Form>
      </>}
    </section>
    {mergePlan && <section className="crm-panel crm-padded">
      <h2>Reconciliation steps</h2>
      <p>Resolve the flagged work, review the retained enquiry, then archive the source. Individual actions preserve the original enquiry and its history.</p>
      <ul>{readiness.filter(item => item.blocked).map(item => <li key={item.kind}>{item.label}: {item.manual ? "Resolve this separately before archiving." : item.webEnabled ? "Review is enabled; other blockers, scope and version checks still apply." : "Review controls are not enabled; ask an administrator about setup."}</li>)}</ul>
      {!readiness.some(item => item.blocked) && <p>No linked-work blockers remain. Review the two enquiries before archiving.</p>}
    </section>}
    <section className="crm-panel crm-padded">
      <h2>Merge planning</h2>
      {mergePlan ? <>
        <p>Compare linked work before moving open follow-ups or archiving.</p>
        {(mergePlan.differentCounselors || mergePlan.differentTeams) && <p>
          Confirm the retained assignment and access before moving work. {mergePlan.differentCounselors && "Counselor assignments differ. "}
          {mergePlan.differentTeams && "Team assignments differ."}
        </p>}
        <div className="crm-table-wrap"><table className="crm-table">
          <thead><tr><th scope="col">Linked work</th><th scope="col">Would archive</th><th scope="col">Would retain</th><th scope="col">Review</th></tr></thead>
          <tbody>
            <tr><th scope="row">Next follow-up date</th><td>{mergePlan.sourceFollowUp ? "Set" : "None"}</td>
              <td>{mergePlan.retainedFollowUp ? "Set" : "None"}</td><td>Choose the next follow-up after reviewing open tasks.</td></tr>
            {mergePlan.rows.map(row => <tr key={row.label}>
              <th scope="row">{row.label}</th><td>{row.sourceCount}</td><td>{row.retainedCount}</td><td>{row.guidance}</td>
            </tr>)}
          </tbody>
        </table></div>
      </> : <Link className="crm-button secondary" to={`?retain=${encodeURIComponent(retained.$id)}&merge=1`}>Compare linked work</Link>}
    </section>
    {fieldReview && <section className="crm-panel crm-padded">
      <h2>Compare enquiry fields</h2>
      <p>Original submissions and attribution remain on their enquiries. Use the shared contact profile for contact corrections. A stage decision changes only the retained enquiry.</p>
      {contactMasterAvailable&&<p><Link to={`/admin/leads/${encodeURIComponent(source.$id)}/contact`}>Open shared contact profile</Link></p>}
      <div className="crm-table-wrap"><table className="crm-table"><thead><tr><th scope="col">Field</th><th scope="col">Would archive</th><th scope="col">Would retain</th></tr></thead><tbody>
        {([ ["Name", "name"], ["Email", "email"], ["Phone", "phone"], ["Stage", "stage"], ["Priority", "priority"], ["Source", "attribution"] ] as const).map(([label,key]) => <tr key={key}><th scope="row">{label}</th><td>{fieldReview.source[key] || "Not provided"}</td><td>{fieldReview.retained[key] || "Not provided"}</td></tr>)}
      </tbody></table></div>
      {contactMasterAvailable&&duplicateContactGuard&&<Form method="get" action={`/admin/leads/${encodeURIComponent(source.$id)}/contact`} className="crm-form">
        <input type="hidden" name="compare" value={retained.$id}/><input type="hidden" name="sourceVersion" value={source.version}/><input type="hidden" name="targetVersion" value={retained.version}/>
        <p>Prepare a shared contact draft from the compared enquiries. Review the draft and provide a reason before saving.</p>
        {([['name','Name'],['email','Email'],['phone','Phone']] as const).map(([key,label])=><label key={key}>{label} to use<select name={key} defaultValue="retained"><option value="source">Use archived enquiry</option><option value="retained">Use retained enquiry</option></select></label>)}
        <button className="crm-button secondary" type="submit">Prepare contact draft</button>
      </Form>}
      {consultationBlocker ? <p>{consultationBlocker}</p> : <Form method="post" className="crm-form">
        <input type="hidden" name="intent" value="reconcile-priority"/><input type="hidden" name="retainedEnquiry" value={retained.$id}/>
        <input type="hidden" name="version" value={source.version}/><input type="hidden" name="targetVersion" value={retained.version}/>
        <label>Priority to keep<select name="priorityChoice" required defaultValue=""><option value="" disabled>Choose a priority</option><option value="source">Use source priority</option><option value="retained">Keep retained priority</option></select></label>
        <label>Reason for reconciling<textarea name="reason" required maxLength={2000}/></label>
        {result?.uncertain ? <p>Ask an administrator to reconcile the previous change before retrying.</p> : <div><Submit>Reconcile priority</Submit></div>}
      </Form>}
    </section>}
    {immigration && <section className="crm-panel crm-padded"><h2>Review immigration profiles</h2>
      <p>Select fields to copy from the original enquiry. Empty values replace the retained value if selected. The original profile remains unchanged.</p>
      {Object.keys(immigrationFields).some(key=>immigration.source.value[key as keyof ImmigrationProfile]!==immigration.retained.value[key as keyof ImmigrationProfile]) ? <Form method="post" className="crm-form">
        <input type="hidden" name="intent" value="copy-immigration"/><input type="hidden" name="retainedEnquiry" value={retained.$id}/><input type="hidden" name="version" value={source.version}/><input type="hidden" name="targetVersion" value={retained.version}/><input type="hidden" name="sourceProfileVersion" value={immigration.source.version}/><input type="hidden" name="retainedProfileVersion" value={immigration.retained.version}/>
        <fieldset><legend>Select fields to copy</legend>{(Object.keys(immigrationFields) as (keyof ImmigrationProfile)[]).filter(key=>immigration.source.value[key]!==immigration.retained.value[key]).map(key=><label key={key}><input type="checkbox" name="immigrationFields" value={key}/><strong>{immigrationLabels[key]}</strong><span>Original: {immigration.source.value[key]||"Not provided"}</span><span>Retained: {immigration.retained.value[key]||"Not provided"}</span></label>)}</fieldset>
        <label>Reason for copying<textarea name="reason" required maxLength={1000}/></label>{result?.uncertain ? <p>Ask an administrator to reconcile the previous change before retrying.</p> : <div><Submit>Copy selected immigration fields</Submit></div>}
      </Form> : <p>No differing immigration fields.</p>}
    </section>}
    {education && <section className="crm-panel crm-padded"><h2>Review education profiles</h2>
      <p>Select fields to copy from the original enquiry. Empty or unknown values replace the retained value if selected. The original profile remains unchanged.</p>
      {Object.keys(educationFields).some(key=>education.source.value[key as keyof EducationProfile]!==education.retained.value[key as keyof EducationProfile]) ? <Form method="post" className="crm-form">
        <input type="hidden" name="intent" value="copy-education"/><input type="hidden" name="retainedEnquiry" value={retained.$id}/><input type="hidden" name="version" value={source.version}/><input type="hidden" name="targetVersion" value={retained.version}/><input type="hidden" name="sourceProfileVersion" value={education.source.version}/><input type="hidden" name="retainedProfileVersion" value={education.retained.version}/>
        <fieldset><legend>Select fields to copy</legend>{(Object.keys(educationFields) as (keyof EducationProfile)[]).filter(key=>education.source.value[key]!==education.retained.value[key]).map(key=><label key={key}><input type="checkbox" name="educationFields" value={key}/><strong>{educationLabels[key]}</strong><span>Original: {education.source.value[key]||"Not provided"}</span><span>Retained: {education.retained.value[key]||"Not provided"}</span></label>)}</fieldset>
        <label>Reason for copying<textarea name="reason" required maxLength={1000}/></label>{result?.uncertain ? <p>Ask an administrator to reconcile the previous change before retrying.</p> : <div><Submit>Copy selected education fields</Submit></div>}
      </Form> : <p>No differing education fields.</p>}
    </section>}
    {tags && <section className="crm-panel crm-padded"><h2>Review enquiry tags</h2>
      <p>Tags stay on the original enquiry. Copying adds missing tags to the retained enquiry without removing its existing tags.</p>
      <p>Original: {tags.source.tags.join(", ") || "None"}</p><p>Retained: {tags.retained.tags.join(", ") || "None"}</p>
      {tags.blocker ? <p>{tags.blocker}</p> : !tags.missing.length ? <p>No missing tags to copy.</p> : <Form method="post" className="crm-form">
        <fieldset><legend>Select tags to copy</legend>{tags.missing.map(tag=><label key={tag}><input type="checkbox" name="selectedTags" value={tag}/>{tag}</label>)}</fieldset><input type="hidden" name="intent" value="copy-tags"/><input type="hidden" name="retainedEnquiry" value={retained.$id}/>
        <input type="hidden" name="version" value={source.version}/><input type="hidden" name="targetVersion" value={retained.version}/><input type="hidden" name="sourceTagVersion" value={tags.source.version}/><input type="hidden" name="retainedTagVersion" value={tags.retained.version}/>
        <label>Reason for copying<textarea name="reason" required maxLength={1000}/></label>
        {result?.uncertain ? <p>Ask an administrator to reconcile the previous change before retrying.</p> : <div><Submit>Copy selected tags</Submit></div>}
      </Form>}
    </section>}
    {stageReviewAvailable && <section className="crm-panel crm-padded">
      <h2>Reconcile enquiry stage</h2>
      <p>Choose which open stage to retain. The original enquiry and its stage stay unchanged. Closed enquiries require a separate review.</p>
      {stageReviewBlocker ? <p>{stageReviewBlocker}</p> : <Form method="post" className="crm-form">
        <input type="hidden" name="intent" value="reconcile-stage"/><input type="hidden" name="retainedEnquiry" value={retained.$id}/>
        <input type="hidden" name="version" value={source.version}/><input type="hidden" name="targetVersion" value={retained.version}/>
        <label>Stage to keep<select name="stageChoice" required defaultValue=""><option value="" disabled>Choose a stage</option><option value="source">Use source stage: {source.stage}</option><option value="retained">Keep retained stage: {retained.stage}</option></select></label>
        <label>Reason for reconciling<textarea name="reason" required maxLength={2000}/></label>
        {result?.uncertain ? <p>Ask an administrator to reconcile the previous change before retrying.</p> : <div><Submit>Reconcile stage</Submit></div>}
      </Form>}
    </section>}
    {followUpDateAvailable && <section className="crm-panel crm-padded">
      <h2>Reconcile the next follow-up date</h2>
      <p>This changes the enquiry date only; scheduled follow-up tasks are reviewed separately.</p>
      {consultationBlocker ? <p>{consultationBlocker}</p> : sourceFollowUpDate ? <Form method="post" className="crm-form">
        <input type="hidden" name="intent" value="reconcile-followup-date"/>
        <input type="hidden" name="retainedEnquiry" value={retained.$id}/>
        <input type="hidden" name="version" value={source.version}/><input type="hidden" name="targetVersion" value={retained.version}/>
        <p>Source: {displayDate(sourceFollowUpDate)} · {sourceFollowUpDate}</p>
        <p>Retained: {retainedFollowUpDate ? `${displayDate(retainedFollowUpDate)} · ${retainedFollowUpDate}` : "No date"}</p>
        <label>Date to keep<select name="dateChoice" required defaultValue=""><option value="" disabled>Choose a date</option><option value="source">Keep source date</option>{retainedFollowUpDate && <option value="retained">Keep retained date</option>}</select></label>
        <label>Reason for reconciling<textarea name="reason" required maxLength={2000}/></label>
        <p>The source date will be cleared after the selected date is retained.</p>
        {result?.uncertain ? <p>Ask an administrator to reconcile the previous change before retrying.</p> : <div><Submit>Reconcile follow-up date</Submit></div>}
      </Form> : <p>No source follow-up date to reconcile.</p>}
    </section>}
    {referenceMoveAvailable && <section className="crm-panel crm-padded">
      <h2>Update a duplicate reference</h2>
      <p>The archived enquiry and its history remain intact; its reference will point to the retained enquiry.</p>
      {consultationBlocker ? <p>{consultationBlocker}</p> : references.length ? <Form method="post" className="crm-form">
        <input type="hidden" name="intent" value="move-reference"/>
        <input type="hidden" name="retainedEnquiry" value={retained.$id}/>
        <input type="hidden" name="version" value={source.version}/><input type="hidden" name="targetVersion" value={retained.version}/>
        <label>Archived enquiry<select name="reference" required defaultValue="">
          <option value="" disabled>Choose an archived enquiry</option>
          {references.map(item => <option key={item.$id} value={`${item.$id}:${item.version}`}>{item.name} · {item.$id} · {item.stage}</option>)}
        </select></label>
        <label>Reason for updating<textarea name="reason" required maxLength={2000}/></label>
        {result?.uncertain ? <p>Ask an administrator to reconcile the previous move before retrying.</p> : <div><Submit>Update duplicate reference</Submit></div>}
      </Form> : <p>No references on this page.</p>}
      {!consultationBlocker && (referencePage > 1 || referenceTotal > 25) && <nav aria-label="Duplicate reference pages" className="crm-pagination">
        {referencePage > 1 && <Link to={`?retain=${encodeURIComponent(retained.$id)}&merge=1&referencePage=${referencePage-1}`}>Previous references</Link>}
        <span>Page {referencePage}</span>
        {referencePage < 10000 && referencePage * 25 < referenceTotal && <Link to={`?retain=${encodeURIComponent(retained.$id)}&merge=1&referencePage=${referencePage+1}`}>Next references</Link>}
      </nav>}
    </section>}
    {documentMoveAvailable && <section className="crm-panel crm-padded">
      <h2>Move a private document</h2>
      <p>The stored file, scan and review details stay unchanged. Access follows the retained enquiry.</p>
      {consultationBlocker ? <p>{consultationBlocker}</p> : documents.length ? <Form method="post" className="crm-form">
        <input type="hidden" name="intent" value="move-document"/>
        <input type="hidden" name="retainedEnquiry" value={retained.$id}/>
        <input type="hidden" name="version" value={source.version}/><input type="hidden" name="targetVersion" value={retained.version}/>
        <label>Document<select name="document" required defaultValue="">
          <option value="" disabled>Choose a document</option>
          {documents.map(item => <option key={item.$id} value={`${item.$id}:${item.reviewVersion ?? 0}`}>{item.name} · {item.category} · {item.status}{!item.scannedAt ? " · Scan required" : ""}</option>)}
        </select></label>
        <label>Reason for moving<textarea name="reason" required maxLength={2000}/></label>
        {result?.uncertain ? <p>Ask an administrator to reconcile the previous move before retrying.</p> : <div><Submit>Move document</Submit></div>}
      </Form> : <p>No documents on this page.</p>}
      {!consultationBlocker && (documentPage > 1 || documentTotal > 25) && <nav aria-label="Document pages" className="crm-pagination">
        {documentPage > 1 && <Link to={`?retain=${encodeURIComponent(retained.$id)}&merge=1&taskPage=${taskPage}&consultationPage=${consultationPage}&applicationPage=${applicationPage}&appointmentPage=${appointmentPage}&documentPage=${documentPage-1}`}>Previous documents</Link>}
        <span>Page {documentPage}</span>
        {documentPage < 10000 && documentPage * 25 < documentTotal && <Link to={`?retain=${encodeURIComponent(retained.$id)}&merge=1&taskPage=${taskPage}&consultationPage=${consultationPage}&applicationPage=${applicationPage}&appointmentPage=${appointmentPage}&documentPage=${documentPage+1}`}>Next documents</Link>}
      </nav>}
    </section>}
    {appointmentMoveAvailable && <section className="crm-panel crm-padded">
      <h2>Move an appointment</h2>
      <p>The counselor, time, status and calendar reservation stay unchanged. Earlier reminders become stale.</p>
      {consultationBlocker ? <p>{consultationBlocker}</p> : appointments.length ? <Form method="post" className="crm-form">
        <input type="hidden" name="intent" value="move-appointment"/>
        <input type="hidden" name="retainedEnquiry" value={retained.$id}/>
        <input type="hidden" name="version" value={source.version}/><input type="hidden" name="targetVersion" value={retained.version}/>
        <label>Appointment<select name="appointment" required defaultValue="">
          <option value="" disabled>Choose an appointment</option>
          {appointments.map(item => <option key={item.$id} value={`${item.$id}:${item.version}`}>{item.title} · {displayDate(item.startsAt)} · {item.status}</option>)}
        </select></label>
        <label>Reason for moving<textarea name="reason" required maxLength={2000}/></label>
        {result?.uncertain ? <p>Ask an administrator to reconcile the previous move before retrying.</p> : <div><Submit>Move appointment</Submit></div>}
      </Form> : <p>No appointments on this page.</p>}
      {!consultationBlocker && (appointmentPage > 1 || appointmentTotal > 25) && <nav aria-label="Appointment pages" className="crm-pagination">
        {appointmentPage > 1 && <Link to={`?retain=${encodeURIComponent(retained.$id)}&merge=1&taskPage=${taskPage}&consultationPage=${consultationPage}&applicationPage=${applicationPage}&appointmentPage=${appointmentPage-1}`}>Previous appointments</Link>}
        <span>Page {appointmentPage}</span>
        {appointmentPage < 10000 && appointmentPage * 25 < appointmentTotal && <Link to={`?retain=${encodeURIComponent(retained.$id)}&merge=1&taskPage=${taskPage}&consultationPage=${consultationPage}&applicationPage=${applicationPage}&appointmentPage=${appointmentPage+1}`}>Next appointments</Link>}
      </nav>}
    </section>}
    {applicationMoveAvailable && <section className="crm-panel crm-padded">
      <h2>Move an application</h2>
      <p>Application details remain unchanged. Linked follow-ups move with the application when coordinated movement is enabled; otherwise the move is blocked. Previous reminders become stale; the reminder worker must run to create current notices.</p>
      {consultationBlocker ? <p>{consultationBlocker}</p> : applications.length ? <Form method="post" className="crm-form">
        <input type="hidden" name="intent" value="move-application"/>
        <input type="hidden" name="retainedEnquiry" value={retained.$id}/>
        <input type="hidden" name="version" value={source.version}/><input type="hidden" name="targetVersion" value={retained.version}/>
        <label>Application<select name="application" required defaultValue="">
          <option value="" disabled>Choose an application</option>
          {applications.map(item => <option key={item.$id} value={`${item.$id}:${item.version}`}>{item.kind} · {item.institution} · {item.course} · {item.stage}</option>)}
        </select></label>
        <label>Reason for moving<textarea name="reason" required maxLength={2000}/></label>
        {result?.uncertain ? <p>Ask an administrator to reconcile the previous move before retrying.</p> : <div><Submit>Move application</Submit></div>}
      </Form> : <p>No applications on this page.</p>}
      {!consultationBlocker && (applicationPage > 1 || applicationTotal > 25) && <nav aria-label="Application pages" className="crm-pagination">
        {applicationPage > 1 && <Link to={`?retain=${encodeURIComponent(retained.$id)}&merge=1&taskPage=${taskPage}&consultationPage=${consultationPage}&applicationPage=${applicationPage-1}`}>Previous applications</Link>}
        <span>Page {applicationPage}</span>
        {applicationPage < 10000 && applicationPage * 25 < applicationTotal && <Link to={`?retain=${encodeURIComponent(retained.$id)}&merge=1&taskPage=${taskPage}&consultationPage=${consultationPage}&applicationPage=${applicationPage+1}`}>Next applications</Link>}
      </nav>}
    </section>}
    {consultationMoveAvailable && <section className="crm-panel crm-padded">
      <h2>Move a consultation</h2>
      <p>The original counselor, destination and date remain unchanged. Historical activity stays on the original enquiry.</p>
      {consultationBlocker ? <p>{consultationBlocker}</p> : consultations.length ? <Form method="post" className="crm-form">
        <input type="hidden" name="intent" value="move-consultation"/>
        <input type="hidden" name="retainedEnquiry" value={retained.$id}/>
        <input type="hidden" name="version" value={source.version}/>
        <input type="hidden" name="targetVersion" value={retained.version}/>
        <label>Consultation<select name="consultationId" required defaultValue="">
          <option value="" disabled>Choose a consultation</option>
          {consultations.map(item => <option key={item.$id} value={item.$id}>{item.counselorName} · {item.destination} · {displayDate(item.heldOn)}</option>)}
        </select></label>
        <label>Reason for moving<textarea name="reason" required maxLength={2000}/></label>
        {result?.uncertain ? <p>Ask an administrator to reconcile the previous move before retrying.</p> : <div><Submit>Move consultation</Submit></div>}
      </Form> : <p>No consultations on this page.</p>}
      {!consultationBlocker && (consultationPage > 1 || consultationTotal > 25) && <nav aria-label="Consultation pages" className="crm-pagination">
        {consultationPage > 1 && <Link to={`?retain=${encodeURIComponent(retained.$id)}&merge=1&taskPage=${taskPage}&consultationPage=${consultationPage-1}`}>Previous consultations</Link>}
        <span>Page {consultationPage}</span>
        {consultationPage < 10000 && consultationPage * 25 < consultationTotal && <Link to={`?retain=${encodeURIComponent(retained.$id)}&merge=1&taskPage=${taskPage}&consultationPage=${consultationPage+1}`}>Next consultations</Link>}
      </nav>}
    </section>}
    {mergePlan && <section className="crm-panel crm-padded">
      <h2>Move an open follow-up</h2>
      {moveBlocker ? <p>{moveBlocker}</p> : movableTasks.length ? <Form method="post" className="crm-form">
        <input type="hidden" name="retainedEnquiry" value={retained.$id}/>
        <input type="hidden" name="version" value={source.version}/>
        <input type="hidden" name="targetVersion" value={retained.version}/>
        <label>Follow-up<select name="task" required defaultValue="">
          <option value="" disabled>Choose a follow-up</option>
          {movableTasks.map(task => <option key={task.$id} value={`${task.$id}:${task.version}`}>
            {task.title} · {displayDate(task.dueAt)}
          </option>)}
        </select></label>
        <label>Reason for moving<textarea name="reason" required maxLength={2000}/></label>
        {result?.uncertain ? <p>Reconcile the previous move before moving follow-ups.</p> : <div><Submit>Move to retained enquiry</Submit></div>}
      </Form> : <p>No open follow-ups match this page.</p>}
      {!moveBlocker && taskTotal > 25 && <nav aria-label="Follow-up pages" className="crm-pagination">
        {taskPage > 1 && <Link to={`?retain=${encodeURIComponent(retained.$id)}&merge=1&taskPage=${taskPage-1}`}>Previous follow-ups</Link>}
        <span>Page {taskPage}</span>
        {taskPage < 10000 && taskPage * 25 < taskTotal && <Link to={`?retain=${encodeURIComponent(retained.$id)}&merge=1&taskPage=${taskPage+1}`}>Next follow-ups</Link>}
      </nav>}
    </section>}
  </>;
}
