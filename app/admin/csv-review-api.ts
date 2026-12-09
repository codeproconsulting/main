import type {ActionFunctionArgs} from 'react-router';
import {requireStaff,sameOrigin} from './auth.server';
import {csvReviewRequest,csvProgress} from './csv-review.server';
import {allow} from './crm.server';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export async function action({request}:ActionFunctionArgs){const staff=await requireStaff(request,true);sameOrigin(request);if(process.env.CRM_CSV_REVIEW_ENABLED!=='true')throw new Response('CSV review is unavailable.',{status:404});allow(staff.active&&!staff.revocationPending&&['owner','admin'].includes(staff.role));try{return Response.json(await csvReviewRequest(staff,request,()=>requireStaff(request,true)),{headers});}catch(error){if(error instanceof Response&&[400,409,413,415,503].includes(error.status))return Response.json({error:await error.text()},{status:error.status,headers});throw error;}}

export async function loader({request}:ActionFunctionArgs){const staff=await requireStaff(request,true);const result=await csvProgress(staff,new URL(request.url).searchParams.get('job')||'',()=>requireStaff(request,true));return Response.json(result,{headers});}
