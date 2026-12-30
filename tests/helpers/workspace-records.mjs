// Fictional records shared by the local browser and emulator. No exports or staff files.
export const profiles = new Map([
  ['owner', ['Owner', 'Leads, reports, articles and PKR expenses']],
  ['counselor', ['Counsellor', 'Assigned enquiries and follow-ups']],
  ['editor', ['Editor', 'Drafts, changes and requests for review']],
  ['publisher', ['Publisher', 'Editorial review and publishing']],
  ['manager', ['Team manager', 'Team calendar and applications']],
  ['admin', ['Administrator', 'Team, lead and editorial controls without Finance']],
]);

export function exampleRecords(now = Date.now()) {
  const stores = Object.fromEntries(
    [
      'email_events',
      'email_outbox',
      'office_funding',
      'expense_budgets',
      'expenses',
      'posts',
      'revisions',
      'activities',
      'locks',
      'staff',
      'crm_teams',
      'media',
      'leads',
      'lead_views',
      'education_profiles',
      'tasks',
      'notifications',
      'worker_health',
      'cases',
      'appointments',
      'documents',
      'consultations',
    ].map((name) => [name, new Map()]),
  );
  const date = (minutes = 0) => new Date(now + minutes * 60_000).toISOString();
  const today = date(300).slice(0, 10);
  const month = today.slice(0, 7);
  function add(collection, id, fields) {
    stores[collection].set(id, { $id: id, $createdAt: date(-60), $updatedAt: date(), ...fields });
  }
  // This register is inert. No recipient, content, delivery worker or live credentials.
  const mailStates = ['accepted', 'queued', 'review', 'suppressed', 'accepted', 'cancelled', 'failed', 'accepted'];
  for (let i=0;i<29;i++) {
    const status=mailStates[i]??'accepted', id=String(i+1).padStart(2,'0');
    const providerId=i===0?'sample-'.padEnd(100,'a'):'provider-'+id;
    add('email_outbox','outbox-'+id,{
      $createdAt:date(-5-i*60),status,attempts:status==='review'?2:1,
      nextAt:date(12),...(status==='accepted'?{providerId}:{}),
    });
    if(status!=='accepted'||i===7)continue;
    add('email_events','event-'+id,{
      $createdAt:date(-3-i*60),kind:i===4?'email.bounced':'email.delivered',
      occurredAt:date(-4-i*60),providerId,
    });
    if(i===0)add('email_events','event-later',{
      $createdAt:date(-2),kind:'email.complained',occurredAt:date(-3),providerId,
    });
  }
  const teamId = 'local-team';
  const owner = 'sample-owner';
  const counselor = 'sample-counselor';
  const authUsers = new Map();
  for (const [role, [name]] of profiles) {
    const id = 'sample-' + role;
    authUsers.set(id, { $id: id, status: true });
    add('staff', id, {
      role,
      name: 'Preview ' + name,
      active: true,
      teamId: ['manager', 'counselor'].includes(role) ? teamId : '',
      ...(role === 'manager' && { managerScope: 'team' }),
      displayTimezone: 'Asia/Karachi',
    });
  }
  add('crm_teams', teamId, { name: 'Education', status: 'active' });
  for (const [key, country, staffId, stage] of [
    ['A', 'Germany', counselor, 'Counselling booked'],
    ['B', 'Italy', owner, 'Contacted'],
    ['C', 'Germany', '', 'New'],
  ]) {
    const leadId = 'enquiry-' + key;
    const scoped = staffId === counselor;
    add('leads', leadId, {
      name: 'Enquiry ' + key,
      email: '',
      phone: '',
      service: 'Education',
      source: 'Website',
      country,
      stage,
      owner: staffId,
      teamId: scoped ? teamId : '',
      priority: scoped ? 'High' : 'Normal',
      nextFollowUp: '',
      details: scoped ? JSON.stringify({
        espo:{kind:'espo-lead-v1',system:'synthetic',id:'EXAMPLE',fingerprint:'a'.repeat(64),raw:{
          header:['id','cFollowUp1','cFollowUp2','cFollowup3'],
          row:['EXAMPLE','Discussed programme options.','Requested course information.','Check the next intake.'],
        }},
        espoUpdates:[{from:'a'.repeat(64),fingerprint:'b'.repeat(64),mapped:{},changes:[[2,'Requested a checklist.']]}],
      }) : '{}',
      version: 1,
    });
    if (!staffId) continue;
    add('tasks', 'task-' + key, {
      leadId,
      owner: staffId,
      title: scoped ? 'Check language test dates' : 'Confirm document checklist',
      dueAt: date(scoped ? 60 : -60),
      taskPriority: scoped ? 'Normal' : 'High',
      taskType: 'Call',
      status: 'Open',
      outcome: '',
      version: 1,
    });
    if (scoped) add('tasks', 'finished-' + key, {
      leadId, owner: staffId, title: 'Review programme options', dueAt: date(-1440),
      status: 'Completed', outcome: 'Sent the checklist.', version: 2, completedAt: date(-1450),
    });
    add('consultations', 'meeting-' + key, {
      leadId,
      counselor: staffId,
      counselorName: stores.staff.get(staffId).name,
      destination: country,
      destinationKey: country.toLowerCase(),
      heldOn: today,
      recordedBy: staffId,
    });
    add('appointments', 'appointment-' + key, {
      leadId,
      owner: staffId,
      title: country + ' intake',
      startsAt: date(30),
      endsAt: date(90),
      location: 'Office',
      status: 'Booked',
      version: 1,
    });
    add('cases', 'application-' + key, {
      leadId,
      owner: staffId,
      kind: 'Education',
      institution: 'Example institute ' + key,
      course: 'Computing',
      country,
      intake: 'January',
      stage: 'Submitted',
      version: 1,
      deadline: date(1440),
      notes: '',
    });
  }
  add('expense_budgets', month, {
    month,
    amountMinor: '1500000',
    currency: 'PKR',
    version: 1,
    updatedBy: owner,
  });
  for (const [id, description, category, amountMinor] of [
    ['utilities', 'Office utilities', 'Utilities', '1250050'],
    ['supplies', 'Office supplies', 'Supplies', '49950'],
  ]) {
    add('expenses', id, {
      description,
      category,
      amountMinor,
      currency: 'PKR',
      spentOn: today,
      recordedBy: owner,
      paymentMethod: 'Cash',
    });
  }
  for (const [slug, title, status] of [
    ['germany', 'Studying in Germany', 'draft'],
    ['italy', 'Planning an application in Italy', 'review'],
    ['study', 'Choosing a university', 'published'],
  ]) {
    add('posts', slug, {
      slug,
      title,
      status,
      section: 'education',
      excerpt: 'A sample guide for students.',
      author: 'Editorial team',
      body: '<h2>Plan your application</h2><p>Check the start date and prepare your documents.</p>',
      metaTitle: '',
      metaDescription: '',
      image: '',
      legacyId: '',
      publishedAt: status === 'published' ? date(-30) : '',
      version: 1,
    });
  }
  return { stores, authUsers };
}

// Only the process running the rehearsal receives these flags.
export function previewFeatures() {
  const features = [
    'CSV_REVIEW',
    'CSV_PREFLIGHT',
    'MOBILE_CSV_REVIEW',
    'MOBILE_BULK_LEADS',
    'LEAD_VIEW_NAMES',
    'EDUCATION_PROFILE',
    'MOBILE_EDUCATION_PROFILE',
    'INTAKE_FILTER',
    'MOBILE_INTAKE_FILTER',
    'LEAD_VIEWS_EXTENDED',
    'MOBILE_LEAD_VIEWS_EXTENDED',
    'LEAD_SERVICE_DESTINATION_FILTERS',
    'LEAD_SOURCE_DATE_FILTERS',
    'BULK_FOLLOW_UPS',
    'MOBILE_BULK_FOLLOW_UPS',
    'TASK_REMINDER_OFFSETS',
    'TASK_DUE_FILTER',
    'APPOINTMENT_WEEK',
    'MOBILE_APPOINTMENT_WEEK',
    'MOBILE_TEAM_CALENDAR',
    'CASE_TRACKING',
    'MOBILE_TEAM_CASE_TRACKING',
    'CONSULTATION_SUMMARY',
    'PERSONAL_CONSULTATIONS',
    'PERSONAL_CONSULTATION_SUMMARY',
    'MOBILE_FINANCE_DRAFT',
    'MOBILE_FINANCE_DRAFT_INSPECT',
    'MOBILE_FINANCE_EXPORT',
    'MOBILE_FINANCE_FILTERED_EXPORT',
    'OFFLINE_FOLLOW_UP',
    'OFFLINE_FOLLOW_UP_CREATE',
    'OFFLINE_LEAD_EDIT',
    'OFFLINE_APPOINTMENT_DRAFT',
    'MOBILE_OFFLINE_APPOINTMENT_DRAFT',
    'OFFLINE_MANUAL_LEAD',
    'OFFLINE_MANUAL_LEAD_QUEUE',
    'STAFF_TIMEZONE',
    'MOBILE_STAFF_TIMEZONE',
    'ARTICLE_RECOVERY',
    'ARTICLE_DUPLICATE',
    'ARTICLE_IMAGE_DETAILS',
    'ARTICLE_CANONICAL',
    'ARTICLE_SOCIAL',
    'ARTICLE_FEATURED',
    'ARTICLE_TAGS',
    ...[
      'APPEND',
      'BODY',
      'CREATE',
      'METADATA',
      'PUBLICATION',
      'RECOVERY',
      'REVISIONS',
      'VISUAL',
      'VISUAL_RECOVERY',
      'METADATA_RECOVERY',
      'FILTER',
      'SEARCH',
      'COVER',
      'MEDIA_LIBRARY',
      'MEDIA_UPLOAD',
    ].map((name) => 'MOBILE_ARTICLE_' + name),
  ];
  return Object.fromEntries(features.map((name) => ['CRM_' + name + '_ENABLED', 'true']));
}
