import {aggregateVersion,cohortWindow,compareAggregate,creationPeriod,monthSeries,reportCsv,reportTimestamp} from './report-period.server';
import {reportId, reportPage,validOwner} from './enquiry-report-navigation';
import {deadlineFilters,reportClock} from './deadline-scope';
import {lostReasonCategory,lostReasonReportLimit,type LostReasonCategory} from "./lost-reason-report";
import {lostReasons} from "./lead-qualification";
import { AppwriteError, getDocument, listDocuments, query } from "~/lib/appwrite.server";
import { allow, audit, queuePage } from "./crm.server";
import {firstConnectedState} from "./reminder-policy";
import { requireActiveTeam } from "./team-scope.server";
import { canManage, closureStages, isRestrictedManager, stages as leadStages, stageLabel, type Lead, type Staff, type Task } from "./domain";
import { intakePeriods } from "./intake-period";

export const reportLimit = 10_000;
const pageSize = 100;
const displayGroups = 20;
export function intakePeriod(value:string|null) {
  if(value===null)return 12;
  const period=Number(value);
  if(!intakePeriods.some(option=>String(option)===value&&option===period))throw new Response("Choose a valid reporting period.",{status:400});
  return period;
}
const reportFields = ["stage", "source", "country", "owner"] as const;
const exportFields = ["$id", "$createdAt", "name", "email", "phone", "service", "source", "country", "stage", "owner", "priority", "nextFollowUp"] as const;

export function requireReportAccess(staff: Staff) {
  allow(staff.active === true && canManage(staff));
}

export async function scanLeads<K extends keyof (Lead & {$updatedAt:string})>(
  fields: readonly K[],
  visit: (lead: Pick<Lead & {$updatedAt:string}, K>) => void,
  teamId?: string,
) {
  let cursor: string | undefined;
  let count = 0;
  const seen = new Set<string>();

  while (true) {
    // Read one extra record to distinguish exactly 10,000 from an incomplete report.
    const limit = Math.min(pageSize, reportLimit + 1 - count);
    const { documents } = await listDocuments<Pick<Lead & {$updatedAt:string}, K> & { teamId?: string }>("leads", [
      query("select", undefined, teamId ? [...fields, "teamId"] : [...fields]),
      ...(teamId ? [query("equal", "teamId", [teamId])] : []),
      query("orderAsc", "$id"),
      query("limit", undefined, [limit]),
      ...(cursor ? [query("cursorAfter", undefined, [cursor])] : []),
    ]);
    if (documents.length > limit) throw new Response("Reporting data could not be paged safely.", { status: 503 });
    for (const lead of documents) {
      if (teamId && lead.teamId !== teamId) throw new Response("Reporting data could not be scoped safely.", { status: 503 });
      if (!lead.$id || seen.has(lead.$id)) throw new Response("Reporting data could not be paged safely.", { status: 503 });
      if (count === reportLimit) return { count, truncated: true };
      seen.add(lead.$id);
      visit(lead);
      count++;
    }
    if (documents.length < limit) return { count, truncated: false };
    cursor = documents.at(-1)!.$id;
  }
}

function groups(counts: Map<string, number>) {
  const sorted = [...counts].sort(([a, left], [b, right]) => right - left || a.localeCompare(b));
  return {
    rows: sorted.slice(0, displayGroups),
    remainder: sorted.slice(displayGroups).reduce((sum, [, count]) => sum + count, 0),
  };
}

function requireSameTeam(staff: Staff, current: Staff) {
  allow(current.active && current.$id === staff.$id && isRestrictedManager(current) &&
    current.managerScope === "team" && current.teamId === staff.teamId);
}
const workloadStages = leadStages.filter(
  (stage) => stageLabel(stage) !== 'Converted' && !closureStages.some((closed) => closed === stage),
);
export function enquiryAge(value: string | null) {
  if (value === null) return 30;
  if (!['30', '60', '90'].includes(value)) throw new Response('Choose a valid update age.', { status: 400 });
  return Number(value);
}

const reviewSize = 25;
function verifyRows<T extends { $id: string; name: string; stage: string; teamId?: string }>(
  documents: T[],
  total: number,
  teamId?: string,
) {
  if (
    !Number.isSafeInteger(total) ||
    total < documents.length ||
    documents.length > reviewSize ||
    new Set(documents.map((d) => d.$id)).size !== documents.length ||
    documents.some(
      (d) =>
        !reportId(d.$id) ||
        typeof d.name !== 'string' ||
        !workloadStages.some((s) => s === d.stage) ||
        (teamId && d.teamId !== teamId),
    )
  )
    throw new Response('Enquiry data could not be scoped safely.', { status: 503 });
}
export async function agedEnquiries(
  staff: Staff,
  refreshStaff: () => Promise<Staff>,
  days: number,
  pageValue: string | null,
  anchor?: string | null,
) {
  const teamScoped = isRestrictedManager(staff);
  await reportActor(staff);
  if (![30, 60, 90].includes(days)) throw new Response('Choose a valid update age.', { status: 400 });
  const now = Date.now();
  const value = anchor == null ? now : reportTimestamp(anchor);
  if (
    !Number.isFinite(value) ||
    (anchor != null && new Date(value).toISOString() !== anchor) ||
    value > now + 60_000
  )
    throw new Response('Invalid report time.', { status: 400 });
  const renewed = value < now - 86_400_000;
  const requested = reportPage(pageValue);
  const page = renewed ? 1 : requested,
    asOf = new Date(renewed ? now : value);
  const cutoff = new Date(asOf.getTime() - days * 86_400_000).toISOString();
  const { documents, total } = await listDocuments<
    Pick<Lead, '$id' | 'name' | 'stage' | 'teamId' | 'country' | 'service'> & { $updatedAt: string }
  >('leads', [
    query('select', undefined, ['$id', '$updatedAt', 'name', 'stage', 'teamId', 'country', 'service']),
    query('equal', 'stage', [...workloadStages]),
    query('lessThanEqual', '$updatedAt', [cutoff]),
    ...(teamScoped ? [query('equal', 'teamId', [staff.teamId])] : []),
    query('orderAsc', '$updatedAt'),
    query('orderAsc', '$id'),
    query('limit', undefined, [reviewSize]),
    query('offset', undefined, [(page - 1) * reviewSize]),
  ]);
  verifyRows(documents, total, teamScoped ? staff.teamId : undefined);
  if (
    documents.some(
      (row) =>
        !Number.isFinite(reportTimestamp(row.$updatedAt)) ||
        reportTimestamp(row.$updatedAt) > Date.parse(cutoff),
    )
  )
    throw new Response('Update ages could not be verified.', { status: 503 });
  await reportActor(staff, refreshStaff);
  return {
    teamScoped,
    days,
    asOf: asOf.toISOString(),
    cutoff,
    renewed,
    page,
    total,
    hasMore: page < 10000 && page * reviewSize < total,
    records: documents.map(({ $id, $updatedAt, name, stage, country, service }) => ({
      id: $id,
      updatedAt: $updatedAt,
      name,
      stage: stageLabel(stage),
      country,
      service,
    })),
  };
}

async function workloadOwner(id: string, teamId?: string) {
  const unavailable = { id, name: 'Unavailable staff', active: false };
  if (!reportId(id)) return unavailable;
  const person = await getDocument<Pick<Staff, '$id' | 'name' | 'active' | 'teamId' | 'revocationPending'>>(
    'staff',
    id,
  ).catch((error) => {
    if (error instanceof AppwriteError && error.status === 404) return null;
    throw error;
  });
  if (!person || person.$id !== id || (teamId && person.teamId !== teamId)) return unavailable;
  return {
    id,
    name: person.name?.trim() || 'Unavailable staff',
    active: person.active === true && !person.revocationPending,
  };
}

export async function workloadReport(
  staff: Staff,
  refreshStaff: () => Promise<Staff>,
  pageValue: string | null = null,
) {
  const teamScoped = isRestrictedManager(staff);
  await reportActor(staff);
  const page = reportPage(pageValue, 500),
    offset = (page - 1) * displayGroups;
  const counts = new Map<string, number>();
  let active = 0,
    unassigned = 0,
    invalidStage = 0;
  const { count, truncated } = await scanLeads(
    ['$id', 'owner', 'stage'],
    (lead) => {
      if (!leadStages.some((stage) => stage === lead.stage)) {
        invalidStage++;
        return;
      }
      if (!workloadStages.some((stage) => stage === lead.stage)) return;
      active++;
      const owner = lead.owner;
      if (owner == null || owner === '') unassigned++;
      else {
        // Do not pass malformed legacy values through to links or collide with
        // the unassigned selector. Retain their count as unavailable work.
        const key = reportId(owner) ? owner : ' ';
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    },
    teamScoped ? staff.teamId : undefined,
  );
  const sorted = [...counts].sort(([left, a], [right, b]) => b - a || left.localeCompare(right));
  const rows = await Promise.all(
    sorted.slice(offset, offset + displayGroups).map(async ([id, total]) => {
      const person = await workloadOwner(id, teamScoped ? staff.teamId : undefined);
      return { ...person, total };
    }),
  );
  await reportActor(staff, refreshStaff);
  const remainder = active - unassigned - rows.reduce((sum, row) => sum + row.total, 0);
  return {
    teamScoped,
    total: count,
    truncated,
    active,
    unassigned,
    invalidStage,
    rows,
    remainder,
    page,
    owners: counts.size,
    hasMore: offset + displayGroups < counts.size,
  };
}

export async function workloadEnquiries(
  staff: Staff,
  refreshStaff: () => Promise<Staff>,
  owner: string,
  pageValue: string | null,
) {
  const teamScoped = isRestrictedManager(staff);
  await reportActor(staff);
  const unassigned = owner === '-';
  if (!validOwner(owner)) throw new Response('Choose a valid assignee.', { status: 400 });
  const page = reportPage(pageValue);
  const { documents, total } = await listDocuments<
    Pick<Lead, '$id' | 'name' | 'stage' | 'owner' | 'teamId' | 'country' | 'service'>
  >('leads', [
    query('select', undefined, ['$id', 'name', 'stage', 'owner', 'teamId', 'country', 'service']),
    ...(unassigned
      ? [
          query('or', undefined, [
            { method: 'equal', attribute: 'owner', values: [''] },
            { method: 'isNull', attribute: 'owner' },
          ]),
        ]
      : [query('equal', 'owner', [owner])]),
    query('equal', 'stage', [...workloadStages]),
    ...(teamScoped ? [query('equal', 'teamId', [staff.teamId])] : []),
    query('orderDesc', '$createdAt'),
    query('orderAsc', '$id'),
    query('limit', undefined, [reviewSize]),
    query('offset', undefined, [(page - 1) * reviewSize]),
  ]);
  verifyRows(documents, total, teamScoped ? staff.teamId : undefined);
  if (documents.some((row) => (unassigned ? row.owner != null && row.owner !== '' : row.owner !== owner)))
    throw new Response('Workload data could not be scoped safely.', { status: 503 });
  // Never turn a crafted empty drill-through URL into a staff directory lookup.
  const ownerName = unassigned
    ? 'Unassigned'
    : documents.length
      ? (await workloadOwner(owner, teamScoped ? staff.teamId : undefined)).name
      : null;
  await reportActor(staff, refreshStaff);
  return {
    teamScoped,
    owner,
    ownerName,
    page,
    total,
    hasMore: page < 10000 && page * reviewSize < total,
    records: documents.map(({ $id, name, stage, country, service }) => ({
      id: $id,
      name,
      stage: stageLabel(stage),
      country,
      service,
    })),
  };
}

export { deadlineFilters } from './deadline-scope';
function deadlineBucket(dueAt:string,now:number) {
  const due=typeof dueAt==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(dueAt)?Date.parse(dueAt):NaN;
  return !Number.isFinite(due)?'invalid':due<now?'overdue':due<=now+86_400_000?'next24':'later';
}
export async function taskDeadlineReport(staff:Staff,refreshStaff:()=>Promise<Staff>) {
  requireReportAccess(staff);
  const now=Date.now(),asOf=new Date(now).toISOString(),seen=new Set<string>();
  const owners=new Map<string,{overdue:number;next24:number;later:number;invalid:number}>();
  const totals={overdue:0,next24:0,later:0,invalid:0};
  let cursor:string|undefined,count=0,truncated=false;
  while(true){
    const limit=Math.min(pageSize,reportLimit+1-count);
    const {documents}=await listDocuments<Pick<Task,'$id'|'owner'|'status'|'dueAt'>>('tasks',[
      query('select',undefined,['$id','owner','status','dueAt']),query('equal','status',['Open']),query('orderAsc','$id'),query('limit',undefined,[limit]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[]),
    ]);
    if(documents.length>limit)throw new Response('Task report could not be paged safely.',{status:503});
    for(const task of documents){
      if(!task.$id||seen.has(task.$id)||task.status!=='Open')throw new Response('Task report could not be paged safely.',{status:503});
      if(count===reportLimit){truncated=true;break;}
      seen.add(task.$id);count++;
      const bucket=deadlineBucket(task.dueAt,now);
      totals[bucket]++;
      const owner=typeof task.owner==='string'?task.owner:'';
      const entry=owners.get(owner)??{overdue:0,next24:0,later:0,invalid:0};entry[bucket]++;owners.set(owner,entry);
    }
    if(truncated||documents.length<limit)break;
    cursor=documents.at(-1)!.$id;
  }
  const sorted=[...owners].sort(([a,x],[b,y])=>y.overdue-x.overdue||y.next24-x.next24||a.localeCompare(b));
  const rows=await Promise.all(sorted.slice(0,20).map(async([id,counts])=>{
    if(!id)return {id,name:'Unassigned',active:false,...counts};
    if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id))return {id,name:'Unavailable staff',active:false,...counts};
    const person=await getDocument<Pick<Staff,'name'|'active'>>('staff',id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)return null;throw error;});
    return {id,name:person?.name?.trim()||'Unavailable staff',active:person?.active===true,...counts};
  }));
  const current=await refreshStaff();requireReportAccess(current);allow(current.$id===staff.$id);
  return {asOf,count,truncated,totals,rows,remainingAssignees:Math.max(0,sorted.length-20)};
}

export async function taskDeadlineEntries(staff:Staff,refreshStaff:()=>Promise<Staff>,owner:string,pageValue:string|null,filter='all',anchor?:string|null) {
  requireReportAccess(staff);
  const unassigned=owner==='-';
  if(!unassigned&&!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(owner))throw new Response('Choose a valid task owner.',{status:400});
  if(!deadlineFilters.some(value=>value===filter))throw new Response('Choose a valid deadline filter.',{status:400});
  const page=queuePage(pageValue),size=25;
  const asOf=reportClock(anchor);
  const ownerQuery=unassigned?query('or',undefined,[{method:'equal',attribute:'owner',values:['']},{method:'isNull',attribute:'owner'}]):query('equal','owner',[owner]);
  if(filter!=='all'){
    const now=Date.parse(asOf),seen=new Set<string>(),records: {id:string;title:string;leadId:string;dueAt:string}[]=[];
    let cursor:string|undefined,scanned=0,total=0,truncated=false;
    while(true){
      const limit=Math.min(pageSize,reportLimit+1-scanned);
      const {documents}=await listDocuments<Pick<Task,'$id'|'title'|'leadId'|'owner'|'status'|'dueAt'>>('tasks',[query('select',undefined,['$id','title','leadId','owner','status','dueAt']),query('equal','status',['Open']),ownerQuery,query('orderAsc','$id'),query('limit',undefined,[limit]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
      if(documents.length>limit)throw new Response('Task report could not be paged safely.',{status:503});
      for(const task of documents){
        if(!task.$id||seen.has(task.$id)||task.status!=='Open'||(unassigned?task.owner!=null&&task.owner!=='':task.owner!==owner))throw new Response('Task report could not be scoped safely.',{status:503});
        if(scanned===reportLimit){truncated=true;break;}
        seen.add(task.$id);scanned++;
        if(deadlineBucket(task.dueAt,now)!==filter)continue;
        if(total>=(page-1)*size&&records.length<size)records.push({id:task.$id,title:task.title,leadId:task.leadId,dueAt:task.dueAt});
        total++;
      }
      if(truncated||documents.length<limit)break;
      cursor=documents.at(-1)!.$id;
    }
    const current=await refreshStaff();requireReportAccess(current);allow(current.$id===staff.$id);
    return {asOf,page,total,hasMore:page<10000&&page*size<total,records,filter,truncated};
  }
  const {documents,total}=await listDocuments<Pick<Task,'$id'|'title'|'leadId'|'owner'|'status'|'dueAt'>>('tasks',[
    query('select',undefined,['$id','title','leadId','owner','status','dueAt']),query('equal','status',['Open']),
    ownerQuery,
    query('orderAsc','dueAt'),query('orderAsc','$id'),query('limit',undefined,[size]),query('offset',undefined,[(page-1)*size]),
  ]);
  if(documents.length>size||documents.some(task=>task.status!=='Open'||(unassigned?task.owner!=null&&task.owner!=='':task.owner!==owner)))throw new Response('Task report could not be scoped safely.',{status:503});
  const current=await refreshStaff();requireReportAccess(current);allow(current.$id===staff.$id);
  return {asOf,page,total,hasMore:page<10000&&page*size<total,records:documents.map(({ $id,title,leadId,dueAt })=>({id:$id,title,leadId,dueAt})),filter,truncated:false};
}

// These reports can span multiple pages. Verify the original access boundary
// before reading, after the scan and again around an audited download.
async function reportActor(staff: Staff, refresh?: () => Promise<Staff>) {
  const current = refresh ? await refresh() : staff;
  allow(current.$id === staff.$id && current.active && !current.revocationPending);
  if (isRestrictedManager(staff)) {
    requireSameTeam(staff, current);
    await requireActiveTeam(current);
  } else requireReportAccess(current);
  return current;
}

export async function operationalReport(
  staff: Staff,
  refreshStaff?: () => Promise<Staff>,
  period = 12,
  connectionMonths: number | null = null,
) {
  const now = new Date();
  const months = monthSeries(now, period);
  const intakePeriod = creationPeriod(now, period);
  const contactPeriod = creationPeriod(now, connectionMonths);
  const teamScoped = isRestrictedManager(staff);
  if (teamScoped) allow(Boolean(refreshStaff));
  await reportActor(staff);
  const stages = new Map<string, number>();
  const sources = new Map<string, number>();
  const countries = new Map<string, number>();
  let unassigned = 0;
  let converted = 0;
  const connectionAvailable = process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED === 'true';
  const connection = {
    recorded: 0,
    unknown: 0,
    invalid: 0,
    timed: 0,
    invalidTiming: 0,
    averageHours: null as number | null,
  };
  let elapsedMilliseconds = 0;
  const cohorts = new Map(months.map((month) => [month, { total: 0, sources: new Map<string, number>() }]));
  function add(counts: Map<string, number>, value: string | undefined) {
    const label = value?.trim() || 'Unknown';
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  const { count, truncated } = await scanLeads(
    [
      '$id',
      '$createdAt',
      ...reportFields,
      ...(connectionAvailable ? (['firstConnectedAt', 'firstConnectedEvent'] as const) : []),
    ],
    (lead) => {
      add(stages, stageLabel(lead.stage));
      add(sources, lead.source);
      add(countries, lead.country);
      if (!lead.owner?.trim()) unassigned++;
      if (stageLabel(lead.stage) === 'Converted') converted++;
      const created = reportTimestamp(lead.$createdAt);
      if (intakePeriod.count(created)) {
        const cohort = cohorts.get(new Date(created).toISOString().slice(0, 7))!;
        cohort.total++;
        add(cohort.sources, lead.source);
      }
      if (!connectionAvailable || !contactPeriod.count(created)) return;
      const state = firstConnectedState(lead);
      const at = reportTimestamp(lead.firstConnectedAt);
      if (state === 'unknown') connection.unknown++;
      else if (state === 'invalid' || !Number.isFinite(at) || typeof lead.firstConnectedEvent !== 'string')
        connection.invalid++;
      else {
        connection.recorded++;
        const elapsed = at - created;
        if (Number.isFinite(elapsed) && elapsed >= 0 && at <= now.getTime()) {
          elapsedMilliseconds += elapsed;
          connection.timed++;
        } else connection.invalidTiming++;
      }
    },
    teamScoped ? staff.teamId : undefined,
  );
  if (connection.timed) connection.averageHours = elapsedMilliseconds / connection.timed / 3_600_000;
  if (refreshStaff) await reportActor(staff, refreshStaff);
  const coverage = intakePeriod.coverage;
  const intake = {
    months: months.map((month) => ({
      month,
      total: cohorts.get(month)!.total,
      sources: groups(cohorts.get(month)!.sources),
    })),
    invalidCreationDates: coverage.invalid,
    futureCreationDates: coverage.future,
    coverage,
  };
  return {
    asOf: now.toISOString(),
    teamScoped,
    total: count,
    truncated,
    unassigned,
    converted,
    connection: connectionAvailable ? connection : null,
    connectionCoverage: connectionAvailable ? contactPeriod.coverage : null,
    intake: {
      ...intake,
      snapshot: aggregateVersion(staff, 'intake', [teamScoped, count, truncated, intake]),
    },
    stages: groups(stages),
    sources: groups(sources),
    countries: groups(countries),
  };
}

export async function lostReasonReport(
  staff: Staff,
  refreshStaff: () => Promise<Staff>,
  months: number | null = null,
) {
  if (
    process.env.CRM_LOST_REASON_REPORT_ENABLED !== 'true' ||
    process.env.CRM_LEAD_QUALIFICATION_ENABLED !== 'true'
  )
    throw new Response('Lost reason report is unavailable.', { status: 404 });
  const now = new Date();
  const period = creationPeriod(now, months);
  const teamScoped = isRestrictedManager(staff);
  await reportActor(staff);
  const ids: string[] = [];
  let lost = 0;
  const scan = await scanLeads(
    ['$id', 'stage', '$createdAt'],
    (lead) => {
      if (period.count(reportTimestamp(lead.$createdAt)) && lead.stage === 'Lost') {
        lost++;
        if (ids.length < lostReasonReportLimit) ids.push(lead.$id);
      }
    },
    teamScoped ? staff.teamId : undefined,
  );
  const counts = Object.fromEntries(
    [...lostReasons, 'missing', 'invalid'].map((reason) => [reason, 0]),
  ) as Record<LostReasonCategory, number>;
  let changed = 0;
  async function stillEligible(id: string) {
    let lead: Lead;
    try {
      lead = await getDocument<Lead>('leads', id);
    } catch (error) {
      if (error instanceof AppwriteError && error.status === 404) return false;
      throw error;
    }
    return (
      lead.$id === id &&
      lead.stage === 'Lost' &&
      (!teamScoped || lead.teamId === staff.teamId) &&
      period.includes(reportTimestamp(lead.$createdAt))
    );
  }
  for (let offset = 0; offset < ids.length; offset += 20) {
    const rows = await Promise.all(
      ids.slice(offset, offset + 20).map(async (id) => {
        if (!(await stillEligible(id))) return null;
        let profile: unknown;
        try {
          profile = await getDocument('lead_qualifications', id);
        } catch (error) {
          if (error instanceof AppwriteError && error.status === 404) profile = null;
          else throw error;
        }
        if (!(await stillEligible(id))) return null;
        return lostReasonCategory(profile, id);
      }),
    );
    for (const reason of rows) {
      if (reason === null) changed++;
      else counts[reason]++;
    }
  }
  await reportActor(staff, refreshStaff);
  const result = {
    teamScoped,
    scanned: scan.count,
    scanTruncated: scan.truncated,
    lost,
    selected: ids.length,
    changed,
    limited: lost > ids.length,
    counts,
    coverage: period.coverage,
  };
  return { ...result, asOf: now.toISOString(), snapshot: aggregateVersion(staff, 'loss', result) };
}

export async function exportLostReasons(
  staff: Staff,
  refresh: () => Promise<Staff>,
  months: number | null = null,
  expected?: string,
) {
  if (process.env.CRM_LOST_REASON_EXPORT_ENABLED !== 'true')
    throw new Response('Lost reason export is unavailable.', { status: 404 });
  const report = await lostReasonReport(staff, refresh, months);
  if (report.limited || report.scanTruncated || report.changed)
    throw new Response('Report changed or is incomplete. Refresh before exporting.', { status: 409 });
  compareAggregate(report.snapshot, expected);
  const current = await reportActor(staff, refresh);
  const c = report.coverage;
  const lines = [
    [
      'Structured reason',
      'Enquiries',
      'Scanned enquiries',
      'Currently lost',
      'Scope',
      'Creation months',
      'From UTC month',
      'Through UTC month',
      'Eligible enquiries',
      'Earlier dates',
      'Invalid dates',
      'Future dates',
      'As of UTC',
    ]
      .map(csvCell)
      .join(','),
  ];
  for (const [reason, count] of Object.entries(report.counts)) {
    lines.push(
      [
        reason,
        count,
        report.scanned,
        report.lost,
        report.teamScoped ? 'team' : 'workspace',
        months ?? 'All dates',
        c.startMonth,
        c.endMonth,
        c.included,
        c.earlier,
        c.invalid,
        c.future,
        report.asOf,
      ]
        .map(csvCell)
        .join(','),
    );
  }
  await audit(current, current.$id, 'export', 'Lost reason aggregate export requested', {
    scanned: report.scanned,
    lost: report.lost,
    period: months ?? 'all',
    eligible: c.included,
    ...(report.teamScoped ? { scope: 'team', teamId: staff.teamId } : {}),
  });
  await reportActor(staff, refresh);
  return reportCsv(lines, 'lost-reasons', report.snapshot);
}

export function csvCell(value: unknown) {
  let text = String(value ?? '').replaceAll('\0', '');
  if (/^[\t\r\n]|^[\s\p{Cf}\p{Cc}]*[=+@\-＝＋＠－]/u.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export async function exportIntake(
  staff: Staff,
  refreshStaff: () => Promise<Staff>,
  period = 12,
  expected?: string,
) {
  const report = await operationalReport(staff, refreshStaff, period);
  if (report.truncated) throw new Response('Export exceeds 10,000 leads.', { status: 413 });
  compareAggregate(report.intake.snapshot, expected);
  const current = await reportActor(staff, refreshStaff);
  const c = report.intake.coverage;
  const rows = [
    [
      'UTC creation month',
      'Source or campaign label',
      'Group',
      'Enquiries',
      'Month total',
      'Invalid creation dates excluded',
      'Future creation dates excluded',
      'Scope',
      'Creation months',
      'Eligible enquiries',
      'Earlier dates excluded',
      'Scanned enquiries',
      'As of UTC',
    ]
      .map(csvCell)
      .join(','),
  ];
  for (const month of report.intake.months) {
    const entries: [string, string, number][] = month.sources.rows.map(([name, count]) => [
      name,
      'Source',
      count,
    ]);
    if (month.sources.remainder) entries.push(['', 'Remaining sources', month.sources.remainder]);
    if (!entries.length) entries.push(['', 'No enquiries', 0]);
    for (const [source, group, count] of entries)
      rows.push(
        [
          month.month,
          source,
          group,
          count,
          month.total,
          c.invalid,
          c.future,
          report.teamScoped ? 'team' : 'workspace',
          period,
          c.included,
          c.earlier,
          report.total,
          report.asOf,
        ]
          .map(csvCell)
          .join(','),
      );
  }
  await audit(current, current.$id, 'export', 'Intake report export requested', {
    period,
    count: report.total,
    ...(report.teamScoped ? { scope: 'team', teamId: staff.teamId } : {}),
  });
  await reportActor(staff, refreshStaff);
  return reportCsv(rows, 'intake', report.intake.snapshot);
}

function sourceFields(details:unknown):{state:string;fields:Map<string,string>} {
 let parsed:unknown;try{parsed=JSON.parse(typeof details==='string'?details:'');}catch{return {state:'not available',fields:new Map()};}
 if(!parsed||typeof parsed!=='object'||Array.isArray(parsed)||!Object.hasOwn(parsed,'espo'))return {state:'not imported from Espo',fields:new Map()};
 const espo=(parsed as Record<string,unknown>).espo;if(!espo||typeof espo!=='object'||Array.isArray(espo))return {state:'not available',fields:new Map()};
 const source=espo as Record<string,unknown>,raw=source.raw;if(source.kind!=='espo-lead-v1'||!raw||typeof raw!=='object'||Array.isArray(raw))return {state:'not available',fields:new Map()};
 const {header,row}=raw as Record<string,unknown>;if(!Array.isArray(header)||!Array.isArray(row)||header.length!==row.length||header.length>256||header.some(label=>typeof label!=='string'||!label.trim())||row.some(value=>typeof value!=='string')||new Set(header).size!==header.length)return {state:'not available',fields:new Map()};
 return {state:'available',fields:new Map(header.map((label,index)=>[label,row[index]]))};
}

export async function exportLeads(staff: Staff, refreshStaff: () => Promise<Staff>, detailed = false, maxBytes = 20*1024*1024) {
  if(detailed&&process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED!=="true")throw new Response("Detailed export is unavailable.",{status:404});
  if(!Number.isSafeInteger(maxBytes)||maxBytes<1024||maxBytes>20*1024*1024)throw new Response("Invalid export limit.",{status:400});
  const teamScoped = isRestrictedManager(staff);
  if(detailed)requireReportAccess(staff);
  if (teamScoped) {
    allow(staff.active);
    await requireActiveTeam(staff);
  } else requireReportAccess(staff);
  const fields:readonly (keyof Lead)[]=detailed?[...exportFields,"details","version"]:exportFields;
  const encoder=new TextEncoder(),columns=new Set<string>(),records:{base:string;state:string;source:Map<string,string>}[]=[];
  let bytes=5;
  const { count, truncated } = await scanLeads(fields, lead => {
    const base=fields.map(field => csvCell(lead[field])).join(","),source=detailed?sourceFields(lead.details):{state:'',fields:new Map<string,string>()};
    for(const name of source.fields.keys())columns.add(name);
    if(columns.size>256||encoder.encode(JSON.stringify([...columns])).length>32768)throw new Response("Export contains too many source columns.",{status:413});
    bytes+=encoder.encode(base).length+2;if(bytes>maxBytes)throw new Response("Export exceeds the download size limit.",{status:413});
    records.push({base,state:source.state,source:source.fields});
  }, teamScoped ? staff.teamId : undefined);
  if (truncated) throw new Response("Export exceeds 10,000 leads.", { status: 413 });
  const sourceColumns=[...columns].sort(),header=[...fields,...(detailed?['Espo source fields',...sourceColumns.map(name=>`Espo: ${name}`)]:[])].map(csvCell).join(',');
  bytes+=encoder.encode(header).length;const rows=[header];
  for(const record of records){const suffix=detailed?[record.state,...sourceColumns.map(name=>record.source.get(name)??'')].map(csvCell).join(','):'';const line=record.base+(detailed?','+suffix:'');bytes+=encoder.encode(line).length-encoder.encode(record.base).length;if(bytes>maxBytes)throw new Response("Export exceeds the download size limit.",{status:413});rows.push(line);}

  const current = await refreshStaff();
  if (teamScoped) requireSameTeam(staff, current);
  else {
    requireReportAccess(current);
    allow(current.$id === staff.$id);
  }
  await audit(current, current.$id, "export", "Lead export requested", {
    count, ...(detailed ? { detailed: true } : {}), ...(teamScoped ? { scope: "team", teamId: staff.teamId } : {}),
  });
  const afterAudit=await refreshStaff();
  if(teamScoped)requireSameTeam(staff,afterAudit);else{requireReportAccess(afterAudit);allow(afterAudit.$id===staff.$id);}
  return new Response("\uFEFF" + rows.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": teamScoped
        ? `attachment; filename="proconsulting-team-leads${detailed?"-detailed":""}.csv"`
        : `attachment; filename="proconsulting-leads${detailed?"-detailed":""}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

type ConversionCount = { total: number; converted: number };
function campaignLabel(details: unknown) {
  try {
    const value = JSON.parse(typeof details === 'string' ? details : '{}');
    return value?.campaignConsent === 'yes' &&
      typeof value.campaignName === 'string' &&
      value.campaignName.length <= 100 &&
      /^[\p{L}\p{N} _.-]+$/u.test(value.campaignName) &&
      value.campaignName.trim()
      ? value.campaignName.trim()
      : '';
  } catch {
    return '';
  }
}
export async function cohortConversionReport(staff: Staff, refresh: () => Promise<Staff>, period = 12) {
  if (process.env.CRM_COHORT_CONVERSION_ENABLED !== 'true')
    throw new Response('Cohort reporting is unavailable.', { status: 404 });
  const teamScoped = isRestrictedManager(staff);
  await reportActor(staff);
  const now = new Date(),
    window = cohortWindow(now, period),
    cohorts = new Map(
      window.months.map((month) => [
        month,
        {
          total: 0,
          converted: 0,
          sources: new Map<string, ConversionCount>(),
          campaigns: new Map<string, ConversionCount>(),
        },
      ]),
    );
  const { count, truncated } = await scanLeads(
    ['$id', '$createdAt', 'source', 'stage', 'duplicateOf', 'details'],
    (lead) => {
      const month = window.include(lead);
      if (!month) return;
      const cohort = cohorts.get(month)!;
      const source = typeof lead.source === 'string' && lead.source.trim() ? lead.source.trim() : 'Unknown',
        converted = stageLabel(lead.stage) === 'Converted';
      cohort.total++;
      if (converted) cohort.converted++;
      const row = cohort.sources.get(source) || { total: 0, converted: 0 };
      row.total++;
      if (converted) row.converted++;
      cohort.sources.set(source, row);
      const campaign = campaignLabel(lead.details),
        campaignRow = cohort.campaigns.get(campaign) || { total: 0, converted: 0 };
      campaignRow.total++;
      if (converted) campaignRow.converted++;
      cohort.campaigns.set(campaign, campaignRow);
    },
    teamScoped ? staff.teamId : undefined,
  );
  await reportActor(staff, refresh);
  const result = {
    teamScoped,
    period,
    scanned: count,
    truncated,
    ...window.coverage(),
    months: window.months.map((month) => {
      const value = cohorts.get(month)!,
        sorted = [...value.sources].sort(([a, x], [b, y]) => y.total - x.total || a.localeCompare(b)),
        rest = sorted
          .slice(20)
          .reduce(
            (sum, [, row]) => ({ total: sum.total + row.total, converted: sum.converted + row.converted }),
            { total: 0, converted: 0 },
          );
      const campaigns = [...value.campaigns].sort(
          ([a, x], [b, y]) => y.total - x.total || a.localeCompare(b),
        ),
        campaignRemainder = campaigns
          .slice(20)
          .reduce(
            (sum, [, row]) => ({ total: sum.total + row.total, converted: sum.converted + row.converted }),
            { total: 0, converted: 0 },
          );
      return {
        month,
        total: value.total,
        converted: value.converted,
        sources: sorted.slice(0, 20).map(([source, row]) => ({ source, ...row })),
        remainder: rest,
        campaigns: campaigns.slice(0, 20).map(([campaign, row]) => ({ campaign, ...row })),
        campaignRemainder,
      };
    }),
  };
  return { ...result, asOf: now.toISOString(), snapshot: aggregateVersion(staff, 'conversion', result) };
}
export async function exportCohortConversion(
  staff: Staff,
  refresh: () => Promise<Staff>,
  period = 12,
  expected?: string,
) {
  const report = await cohortConversionReport(staff, refresh, period);
  if (report.truncated) throw new Response('Export exceeds 10,000 enquiries.', { status: 413 });
  compareAggregate(report.snapshot, expected);
  const current = await reportActor(staff, refresh);
  const lines = [
    [
      'UTC creation month',
      'Source or campaign label',
      'Group',
      'Enquiries',
      'Currently Converted',
      'Current Converted percent',
      'Month total',
      'Marked duplicates excluded',
      'Invalid duplicate markers excluded',
      'Invalid dates excluded',
      'Future dates excluded',
      'Earlier excluded',
      'Period months',
      'Scope',
    ]
      .map(csvCell)
      .join(','),
  ];
  for (const month of report.months) {
    const entries = month.sources.map((row) => ({
      name: row.source,
      group: 'Source',
      total: row.total,
      converted: row.converted,
    }));
    if (month.remainder.total) entries.push({ name: '', group: 'Remaining sources', ...month.remainder });
    if (!entries.length) entries.push({ name: '', group: 'No enquiries', total: 0, converted: 0 });
    entries.push(
      ...month.campaigns.map((row) => ({
        name: row.campaign,
        group: row.campaign ? 'Campaign' : 'Campaign not provided',
        total: row.total,
        converted: row.converted,
      })),
    );
    if (month.campaignRemainder.total)
      entries.push({ name: '', group: 'Remaining campaigns', ...month.campaignRemainder });
    for (const row of entries)
      lines.push(
        [
          month.month,
          row.name,
          row.group,
          row.total,
          row.converted,
          row.total ? ((100 * row.converted) / row.total).toFixed(2) : '',
          month.total,
          report.markedDuplicates,
          report.invalidDuplicateMarkers,
          report.invalidDates,
          report.futureDates,
          report.earlier,
          report.period,
          report.teamScoped ? 'team' : 'workspace',
        ]
          .map(csvCell)
          .join(','),
      );
  }
  await audit(current, current.$id, 'export', 'Current conversion cohort export requested', {
    period,
    count: report.scanned,
    ...(report.teamScoped ? { scope: 'team', teamId: staff.teamId } : {}),
  });
  await reportActor(staff, refresh);
  return reportCsv(lines, 'current-conversion-cohorts', report.snapshot);
}
