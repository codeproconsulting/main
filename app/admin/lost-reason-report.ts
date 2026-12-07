import {lostReasons} from './lead-qualification';
export const lostReasonReportLimit=500;
export type LostReasonCategory=typeof lostReasons[number]|'missing'|'invalid';
export function lostReasonCategory(value:unknown,leadId:string):LostReasonCategory {
 if(value===null)return 'missing';
 if(!value||typeof value!=='object'||Array.isArray(value))return 'invalid';
 const row=value as {leadId?:unknown;version?:unknown;lostReason?:unknown};
 if(row.leadId!==leadId||!Number.isSafeInteger(row.version)||Number(row.version)<1||typeof row.lostReason!=='string'||!lostReasons.some(reason=>reason===row.lostReason))return 'invalid';
 return row.lostReason as typeof lostReasons[number];
}
