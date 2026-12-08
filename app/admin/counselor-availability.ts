import {canonicalStaffTimezone} from './staff-timezone-value';
export type Availability={timezone:string;windows:{day:number;start:number;end:number}[]};
export function parseAvailability(value:unknown):Availability|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const data=value as Record<string,unknown>;if(Object.keys(data).sort().join(',')!=='timezone,windows'||typeof data.timezone!=='string'||!Array.isArray(data.windows)||data.windows.length>7)return null;
 const timezone=canonicalStaffTimezone(data.timezone);if(!timezone)return null;
 const days=new Set<number>(),windows:Availability['windows']=[];
 for(const item of data.windows){if(!item||typeof item!=='object'||Array.isArray(item))return null;const row=item as Record<string,unknown>;if(Object.keys(row).sort().join(',')!=='day,end,start'||!Number.isInteger(row.day)||!Number.isInteger(row.start)||!Number.isInteger(row.end))return null;const day=row.day as number,start=row.start as number,end=row.end as number;if(day<0||day>6||days.has(day)||start<0||start>1439||end<0||start===end||end>1439)return null;days.add(day);windows.push({day,start,end});}
 return {timezone,windows:windows.sort((a,b)=>a.day-b.day)};
}
export type LeaveRange={start:string;end:string};
export function parseLeave(value:unknown):LeaveRange[]|null{
 if(!Array.isArray(value)||value.length>30)return null;
 const ranges:LeaveRange[]=[];
 for(const item of value){if(!item||typeof item!=='object'||Array.isArray(item))return null;const row=item as Record<string,unknown>;if(Object.keys(row).sort().join(',')!=='end,start'||typeof row.start!=='string'||typeof row.end!=='string')return null;
  for(const date of [row.start,row.end]){if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<'1900-01-01'||date>'9998-12-31')return null;const parsed=new Date(date+'T00:00:00.000Z');if(!Number.isFinite(+parsed)||parsed.toISOString().slice(0,10)!==date)return null;}
  if(row.start>row.end)return null;ranges.push({start:row.start,end:row.end});
 }
 ranges.sort((a,b)=>a.start.localeCompare(b.start));if(ranges.some((row,index)=>index>0&&ranges[index-1].end>=row.start))return null;return ranges;
}
export function availabilityContains(schedule:Availability,start:string,end:string,leave:LeaveRange[]=[]):boolean{
 const from=Date.parse(start),until=Date.parse(end);if(!Number.isFinite(from)||!Number.isFinite(until)||until<=from||until-from>86400000)return false;
 const fmt=new Intl.DateTimeFormat('en-US',{timeZone:schedule.timezone,weekday:'short',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 for(let time=from;time<until;time=Math.min(until,(Math.floor(time/60000)+1)*60000)){
  const parts=fmt.formatToParts(time),part=(type:string)=>parts.find(p=>p.type===type)?.value,day=days.indexOf(part('weekday')||''),minute=Number(part('hour'))*60+Number(part('minute')),date=`${part('year')}-${part('month')}-${part('day')}`;
  if(leave.some(range=>date>=range.start&&date<=range.end))return false;
  if(!schedule.windows.some(window=>(window.day===day&&(window.end>window.start?minute>=window.start&&minute<window.end:minute>=window.start))||(window.end<window.start&&(window.day+1)%7===day&&minute<window.end)))return false;
 }
 return true;
}
