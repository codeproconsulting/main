import type {ActionFunctionArgs} from 'react-router';
import {boundedBody} from '~/lib/request-body.server';
import {requireStaff,sameOrigin} from './auth.server';
import {requestCsvExecution} from './csv-review.server';
export async function action({request}:ActionFunctionArgs){const staff=await requireStaff(request,true);sameOrigin(request);let body:unknown;try{body=JSON.parse(await (await boundedBody(request,4096,'CSV job request')).text());}catch{throw new Response('Invalid request.',{status:400});}const value=body as {id?:unknown;accepted?:unknown};const result=await requestCsvExecution(staff,typeof value?.id==='string'?value.id:'',value?.accepted===true,()=>requireStaff(request,true));return Response.json(result,{headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}
