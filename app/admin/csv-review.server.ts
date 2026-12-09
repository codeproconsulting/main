import {createHash} from 'node:crypto';
import {boundedBody} from '~/lib/request-body.server';
import {parseCsv} from '../../scripts/espo-lead-review.mjs';
import {planEspoCsv} from '../../scripts/espo-lead-plan.mjs';
import {allow} from './crm.server';
import type {Staff} from './domain';
const limit=20*1024*1024;
function enabled(staff:Staff){if(process.env.CRM_CSV_REVIEW_ENABLED!=='true')throw new Response('CSV review is unavailable.',{status:404});allow(staff.active&&!staff.revocationPending&&['owner','admin'].includes(staff.role));}
export async function reviewLeadCsv(staff:Staff,file:File,delimiter:string,columns:{status:number;owner:number},mapping:unknown,refresh:()=>Promise<Staff>){
 enabled(staff);if(!(file instanceof File)||file.size<1||file.size>limit||![',',';','\t'].includes(delimiter))throw new Response('Choose a CSV file under 20 MiB and a valid delimiter.',{status:400});
 let text:string,rows:string[][],bytes:ArrayBuffer;try{bytes=await file.arrayBuffer();text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);rows=parseCsv(text,delimiter);}catch{throw new Response('The CSV could not be read. Check UTF-8 encoding, quoting and column counts.',{status:400});}
 if(rows.length>10001||rows[0].some(value=>value.length>200||/[\u0000-\u001f\u007f]/.test(value)))throw new Response('CSV exceeds the supported row or header limits.',{status:400});
 const values=(column:number)=>{if(!column)return [];if(!Number.isInteger(column)||column<1||column>rows[0].length)throw new Response('Choose valid columns.',{status:400});const set=new Set<string>();for(const row of rows.slice(1)){const value=row[column-1].trim();if(value){if(value.length>200||/[\u0000-\u001f\u007f]/.test(value))throw new Response('A selected mapping column contains unsupported values.',{status:400});set.add(value);if(set.size>100)throw new Response('A mapping column has more than 100 distinct values.',{status:400});}}return [...set].sort((a,b)=>a.localeCompare(b));};
 const statuses=values(columns.status),owners=values(columns.owner);let summary:ReturnType<typeof planEspoCsv>['summary']|undefined;if(mapping!==undefined){try{summary=planEspoCsv(text,mapping,{delimiter}).summary;}catch{throw new Response('The mapping or CSV is invalid. Check all required fields and mappings.',{status:400});}}
 const current=await refresh();enabled(current);allow(current.$id===staff.$id);return {headers:rows[0],rows:rows.length-1,statuses,owners,checksum:createHash('sha256').update(new Uint8Array(bytes)).digest('hex'),...(summary?{summary}:{})};
}

export async function csvReviewRequest(staff:Staff,request:Request,refresh:()=>Promise<Staff>){
 const type=request.headers.get('Content-Type')||'';if(!/^multipart\/form-data\s*;/i.test(type))throw new Response('Choose a CSV file.',{status:415});const body=await boundedBody(request,20*1024*1024+262144,'CSV review');let form:FormData;try{form=await new Response(body,{headers:{'Content-Type':type}}).formData();}catch{throw new Response('The CSV upload could not be read.',{status:400});}const file=form.get('csv'),delimiter=form.get('delimiter'),status=Number(form.get('status')||0),owner=Number(form.get('owner')||0),raw=form.get('mapping');if(!(file instanceof File)||typeof delimiter!=='string'||raw!==null&&typeof raw!=='string'||!Number.isInteger(status)||!Number.isInteger(owner)||status<0||owner<0)throw new Response('Invalid CSV review request.',{status:400});let mapping:unknown=undefined;if(raw){if(raw.length>65536)throw new Response('Mapping is too large.',{status:413});try{mapping=JSON.parse(raw);}catch{throw new Response('Invalid mapping.',{status:400});}}return reviewLeadCsv(staff,file,delimiter,{status,owner},mapping,refresh);
}
