import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import {
  appointmentLink,
  appointmentOrigin,
  calendarDays,
  calendarLink,
  digestLink,
  inboxLink,
  workOrigin,
  overlappingBookings,
} from '../app/admin/work-navigation.ts';

const date = '2030-01-07';
const a = {
  id: 'a',
  title: 'Synthetic meeting',
  startsAt: '2030-01-07T18:00Z',
  endsAt: '2030-01-07T19:00Z',
  status: 'Booked',
  owner: 'one',
};
const b = { ...a, id: 'b', startsAt: '2030-01-07T18:30Z', endsAt: '2030-01-07T20:00Z' };
const c = { ...a, id: 'c', startsAt: '2030-01-07T20:00Z', endsAt: '2030-01-07T21:00Z' };

test('the CRM week shows midnight-spanning appointments twice and excludes exact end boundaries', () => {
  const days = calendarDays(date, [c, b, a]);
  assert.equal(days.length, 7);
  assert.deepEqual(days[0].items, [a, b]);
  assert.deepEqual(days[1].items, [b, c]);
  assert.equal(days[6].key, '2030-01-13');
});
test('overlap cues require two active bookings for the same known counselor in team and management views', () => {
  assert.deepEqual([...overlappingBookings([a, b, c], 'all')], ['a', 'b']);
  for (const scope of ['team', 'all']) {
    assert.equal(overlappingBookings([a, { ...b, owner: 'two' }], scope).size, 0);
    assert.equal(
      overlappingBookings(
        [
          { ...a, owner: '' },
          { ...b, owner: '' },
        ],
        scope,
      ).size,
      0,
    );
  }
  assert.deepEqual(
    [
      ...overlappingBookings(
        [
          { ...a, owner: '' },
          { ...b, owner: '' },
        ],
        'mine',
      ),
    ],
    ['a', 'b'],
  );
  assert.equal(overlappingBookings([a, { ...b, status: 'Cancelled' }], 'mine').size, 0);
});
test('weekly day filters and correct paging mechanism survive detail navigation and updates', () => {
  for (const scope of ['team', 'all', 'mine']) {
    const link = calendarLink({ date, scope, page: 3, after: 'cursor', day: '2030-01-08' });
    const origin = workOrigin(link.split('?')[1] + '&from=week', true);
    assert.equal(origin.url, link);
    assert.equal(workOrigin(origin.detailSearch, true).url, link);
    assert.equal(link.includes('after=cursor'), scope === 'team');
    assert.equal(link.includes('page=3'), scope !== 'team');
    assert.ok(link.includes('day=2030-01-08'));
  }
});
test('only fixed destinations and bounded parameters can be used as return links', () => {
  assert.equal(workOrigin('?from=week&date=2030-01-07&scope=mine', false), null);
  for (const from of [
    'https://example.invalid',
    'lead',
    '//example.invalid',
    '',
    'week&date=2030-02-31&scope=mine',
    'week&date=2030-01-08&scope=all',
  ]) {
    assert.equal(workOrigin('?from=' + from, true), null);
  }
  assert.equal(
    workOrigin('?from=week&date=2030-01-07&scope=all&day=2030-01-14&after=x&page=21', true).url,
    '/admin/appointments/week?date=2030-01-07&scope=all',
  );
  const saved = workOrigin('?from=reminders&view=unread&after=page2&next=outside', false);
  assert.equal(saved.url, inboxLink('page2', true));
  assert.deepEqual(workOrigin(saved.detailSearch, true), saved);
  assert.equal(workOrigin('?from=reminders&view=bad&after=bad%2Fpage', true).url, '/admin/notifications');
});

test('appointment return restricts the scope, list time, team cursor and linked enquiry to a fixed route',()=>{
  const slot={page:2,scope:'mine',asOf:'2030-01-08T00:00:00.000Z',window:'past',after:'injected'};
  const list=appointmentLink(slot,'valid-1');
  assert.doesNotMatch(list,/injected/);
  const detail='?'+list.split('?')[1]+'&from=appointments';
  assert.equal(workOrigin(detail,true).url,list);
  assert.equal(workOrigin(detail,false),null);
  assert.equal(appointmentOrigin(detail+'&booking=valid-1&next=evil').url,'/admin/appointments/valid-1'+detail);
  assert.equal(appointmentOrigin(detail+'&booking=..%2Fetc'),null);
  for(const invalid of ['&scope=mine','&after=tampered','&page=3','&window=all','&meeting=other']) assert.equal(workOrigin(detail+invalid,true),null);
  const team=appointmentLink({...slot,scope:'team',after:'team-page'},'slot');
  assert.match(team,/after=team-page/);assert.doesNotMatch(team,/page=2/);
  assert.equal(workOrigin('?'+team.split('?')[1]+'&from=appointments',true).url,team);
  const week=workOrigin('?from=week&scope=mine&date=2030-01-07&day=2030-01-08&meeting=one',true);
  assert.match(week.url,/day=2030-01-08&meeting=one/);
  assert.deepEqual(workOrigin(week.detailSearch,true),week);
});

test('overdue preview returns only a valid page, inbox and selected row', () => {
  const params='?from=digest&page=17&digestRow=task-7&view=unread&after=before&returnUrl=https://example.invalid';
  const origin=workOrigin(params,false);
  assert.equal(origin.label,'Back to overdue preview');
  assert.equal(origin.url,'/admin/notifications/overdue-digest?after=before&view=unread&page=17&digestRow=task-7');
  assert.deepEqual(workOrigin(origin.detailSearch,false),origin);
  assert.equal(digestLink(1, 'bad/cursor', false, 'external?query'),'/admin/notifications/overdue-digest');
  for (const extra of ['page=0','page=-1','page=10001','page=1e2','after=x&after=y','from=reminders','view=all&view=unread']) {
    assert.equal(workOrigin('?from=digest&'+extra,false),null);
  }
});

test('rendered weekly and reminder routes keep the selected day, inbox scope and empty-page exit', async (t) => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const vite = await createServer({
    root,
    configFile: false,
    plugins: [
      {
        name: 'router-for-tests',
        resolveId(id) {
          if (id === 'virtual:test-router') return '\0virtual:test-router';
        },
        load(id) {
          if (id === '\0virtual:test-router') return "export {createMemoryRouter,RouterProvider} from 'react-router'";
        },
      },
    ],
    resolve: { alias: { '~': root + 'app' } },
    server: { middlewareMode: true, hmr: false, ws: false },
    esbuild: { jsx: 'automatic' },
    logLevel: 'error',
  });
  t.after(() => vite.close());
  const { createMemoryRouter, RouterProvider } = await vite.ssrLoadModule('virtual:test-router');
  const render = async (file, search, loaderData) => {
    const { default: Component } = await vite.ssrLoadModule('/app/admin/' + file + '.tsx');
    const router = createMemoryRouter([{ id: 'test', path: '/', Component, loader: () => loaderData }], {
      initialEntries: ['/' + search],
      hydrationData: { loaderData: { test: loaderData } },
    });
    try {
      return renderToStaticMarkup(React.createElement(RouterProvider, { router }));
    } finally {
      router.dispose();
    }
  };
  const week = await render('appointment-week', '?day=2030-01-08&page=2', {
    start: date,
    end: '2030-01-14',
    scope: 'all',
    page: 2,
    hasMore: true,
    canViewAll: true,
    appointments: [a, b, c],
  });
  assert.match(week, /Calendar scope/);
  assert.ok(
    week.includes('/admin/appointments/b?date=2030-01-07&amp;scope=all&amp;page=2&amp;day=2030-01-08&amp;from=week'),
  );
  assert.doesNotMatch(week, /\/admin\/appointments\/a\?/);
  assert.match(week, /Next page/);
  assert.match(week, /only the current page/);
  const digest={page:2,hasMore:true,timezone:'Asia/Karachi',taskDetails:false,failed:false,items:[]};
  const preview=await render('overdue-digest','?after=older&view=unread&page=2&digestRow=moved',digest);
  assert.match(preview,/selected follow-up is no longer/);
  assert.match(preview,/No accessible overdue follow-ups/);
  assert.match(preview,/Previous page/);
  assert.match(preview,/Next page/);
  assert.match(preview,/\/admin\/notifications\?after=older&amp;view=unread"/);
  assert.doesNotMatch(preview,/method="post"|>Send</);
  const item={id:'task',leadId:'lead',dueAt:'2030-01-01T10:00:00Z',title:'Synthetic work',delegated:false};
  const detail=await render('overdue-digest','?page=2',{...digest,items:[item]});
  assert.ok(detail.includes('/admin/leads/lead?page=2&amp;digestRow=task&amp;from=digest#enquiry-follow-ups'));
  const delegated=await render('overdue-digest','?page=2',{...digest,taskDetails:true,items:[{...item,delegated:true}]});
  assert.ok(delegated.includes('/admin/tasks/task?page=2&amp;digestRow=task&amp;from=digest'));
  assert.doesNotMatch(delegated,/\/admin\/leads/);
  const digestError=await render('overdue-digest','?page=2',{...digest,failed:true,hasMore:false});
  assert.match(digestError,/Retry preview/);
  assert.doesNotMatch(digestError,/No accessible overdue/);
  const notices = [
    { $id: 'notice', sourceId: 'b', kind: 'appointment', title: 'Synthetic notice', body: 'Synthetic', read: true },
  ];
  const unread = await render('notifications', '?after=older&view=unread', { notices, next: '' });
  assert.match(unread, /This page is all read/);
  assert.match(unread, /Newest reminders/);
  assert.doesNotMatch(unread, /Synthetic notice|Older reminders/);
  const page = await render('notifications', '?after=older&view=unread', {
    notices: [{ ...notices[0], read: false }],
    next: 'another',
  });
  assert.match(page, /\/admin\/appointments\/b\?after=older&amp;view=unread&amp;from=reminders/);
  assert.match(page, /1 unread of 1/);
  const links = [
    {kind:'assigned-first-contact',teamMode:false,path:'leads/lead'},
    {kind:'case-review',teamMode:true,path:'applications/b/tracking'},
  ];
  for (const {kind,teamMode,path} of links) {
    const html = await render('notifications','?after=older&view=unread&next=external', {
      notices: [{...notices[0],read:false,kind,entityId:'lead'}], teamMode,teamTrackingAvailable:true, next:'',
    });
    assert.ok(html.includes('/admin/'+path+'?after=older&amp;view=unread&amp;from=reminders'));
    assert.ok(!html.includes('next=external'));
  }
  const failed=await render('notifications','?after=older&view=unread',{notices:[],next:'',unavailable:true});
  assert.match(failed,/Retry inbox/);
  assert.doesNotMatch(failed,/No current reminders|Mark read|Find older unread/);
});

test('deadline return reconstructs only validated report state and discards outside destinations', async () => {
  const { deadlineReturn, reportClock, taskReportPath } = await import('../app/admin/deadline-scope.ts');
  const asOf = '2026-11-20T11:00:00.000Z';
  const scope = { owner: 'staff-1', page: 2, filter: 'next24', asOf };
  const params = new URLSearchParams({ ...scope, from: 'deadlines', returnTo: 'https://example.invalid' });
  assert.equal(deadlineReturn(params.toString()), taskReportPath(scope));
  assert.equal(reportClock(asOf, Date.parse(asOf) + 86_400_000), asOf);
  for (const offset of [86_400_001, -60_001]) {
    assert.throws(() => reportClock(asOf, Date.parse(asOf) + offset), { status: 400 });
  }
  for (const [key, value] of Object.entries({ from: 'mail', owner: '../staff', page: '1.5', filter: '*', asOf: '2026' })) {
    const invalid = new URLSearchParams(params);
    invalid.set(key, value);
    assert.equal(deadlineReturn(invalid.toString()), undefined);
  }
});

test('application, partner and task returns preserve case identity without adopting arbitrary URLs', async(t)=>{
  const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});
  t.after(()=>vite.close());
  const {caseOrigin,caseLeadOrigin,caseReturn,caseTaskReturn,caseTaskOrigin,partnerReturn,readinessLink,readinessSelection}=await vite.ssrLoadModule('/app/admin/case-navigation.ts');
  const readiness = {after:'item-25',history:['item-02','item-12'],selected:'item-26'};
  const query = readinessLink(readiness,true);
  assert.deepEqual(readinessSelection(new URLSearchParams(query),true),readiness);
  assert.equal(caseOrigin(query+'&url=https://example.invalid').url,readinessLink(readiness));
  assert.equal(caseOrigin(query+'&readyAfter=item-12'),null);
  assert.equal(caseOrigin(query+'&readyRow=item-34'),null);
  assert.equal(caseOrigin('?from=readiness&readyRow=..%2Fother'),null);
  for(const params of ['after=a&after=b','after=a&trail=b','after=z&trail=c,b','after=z&trail=b,b',
    'after=z&trail='+Array.from({length:31},(_,i)=>'q'+(10+i)).join(','),'trail=a','selected=a&selected=b']){
    assert.equal(readinessSelection(new URLSearchParams(params)),null);
  }
  const view={scope:'mine',stage:'Conditional offer',deadline:'today',page:2,after:'',asOf:'2030-05-03T08:14:00.000Z'};
  const search=caseReturn(view,'case-2');
  const origin=caseOrigin(search+'&page=7&url=https://example.invalid&search=ignored');
  assert.equal(origin.detailSearch,search);
  const link=new URL(origin.url,'https://example.invalid');
  assert.equal(link.pathname,'/admin/applications');
  assert.equal(link.searchParams.get('page'),'2');
  assert.equal(link.searchParams.get('selected'),'case-2');
  assert.equal(link.searchParams.has('search'),false);
  assert.equal(caseLeadOrigin(search+'&caseRef=case-2').url,'/admin/applications/case-2'+search);
  assert.equal(caseLeadOrigin(search+'&caseRef=invalid%2Fpage'),null);
  const follow=caseTaskOrigin(caseTaskReturn('case-2',4,search));
  assert.equal(follow.url,'/admin/applications/case-2/follow-ups'+search+'&page=4');
  assert.equal(caseTaskOrigin(follow.detailSearch+'&workPage=2'),null);
  assert.equal(caseOrigin(partnerReturn('lead','partner')).url,'/admin/partners?leadId=lead&selected=partner');
  assert.equal(caseOrigin(partnerReturn('lead','partner')+'&directoryLead=other'),null);
  assert.equal(caseOrigin(search+'&caseStage=Submitted'),null);
  assert.equal(caseOrigin(search.replace('casePage=2','casePage=-1')),null);
  assert.equal(caseOrigin(search.replace('mine','team')),null);
  assert.equal(caseOrigin(search.replace('caseTime=', 'caseTime=bad')),null);
});
