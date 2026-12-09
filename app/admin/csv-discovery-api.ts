import type {LoaderFunctionArgs} from 'react-router';
import {requireStaff} from './auth.server';
import {csvDiscovery} from './csv-review.server';
export async function loader({request}:LoaderFunctionArgs){const refresh=()=>requireStaff(request,true),result=await csvDiscovery(await refresh(),new URL(request.url).searchParams.get('after')||'',refresh);return Response.json(result,{headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}
