export function notificationLink(notice:{kind:string;sourceId:string;entityId:string},taskWorkspaceAvailable=false,teamMode=false,teamTrackingAvailable=false){
 const source=encodeURIComponent(notice.sourceId);
 if(teamMode&&notice.kind==='case-review')return teamTrackingAvailable?{to:`/admin/applications/${source}/tracking`,label:'Open application tracking →'}:{to:'/admin/applications',label:'Open team applications →'};
 if(taskWorkspaceAvailable&&['task','task-escalation'].includes(notice.kind))return {to:`/admin/tasks/${source}`,label:'Open follow-up →'};
 if(notice.kind==='appointment')return {to:`/admin/appointments/${source}`,label:'Open appointment →'};
 if(['case','case-review'].includes(notice.kind))return {to:`/admin/applications/${source}`,label:'Open application →'};
 return {to:`/admin/leads/${encodeURIComponent(notice.entityId)}`,label:'Open lead →'};
}
