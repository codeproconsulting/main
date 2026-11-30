export const snoozeDurations={"1h":60*60*1000,"1d":24*60*60*1000,"3d":3*24*60*60*1000} as const;
export function snoozedDue(currentDue:string,preset:string,now=Date.now()){
 const duration=snoozeDurations[preset as keyof typeof snoozeDurations],due=Date.parse(currentDue);
 if(!duration||!Number.isFinite(due)||!Number.isFinite(now))return null;
 const next=Math.max(due,now)+duration;
 return Number.isFinite(next)&&next<=8640000000000000?new Date(next).toISOString():null;
}
