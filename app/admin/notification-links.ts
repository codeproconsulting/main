export function notificationLink(notice:{kind:string;sourceId:string;entityId:string},taskWorkspaceAvailable=false){
 const source=encodeURIComponent(notice.sourceId);
 if(taskWorkspaceAvailable&&['task','task-escalation'].includes(notice.kind))return {to:`/admin/tasks/${source}`,label:'Open follow-up →'};
 if(notice.kind==='appointment')return {to:`/admin/appointments/${source}`,label:'Open appointment →'};
 if(['case','case-review'].includes(notice.kind))return {to:`/admin/applications/${source}`,label:'Open application →'};
 return {to:`/admin/leads/${encodeURIComponent(notice.entityId)}`,label:'Open lead →'};
}
