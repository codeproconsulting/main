import type {LoaderFunctionArgs} from 'react-router';
import {requireStaff} from './auth.server';
import {collaborationOptions} from './lead-collaboration.server';
export async function loader({request,params}:LoaderFunctionArgs){const staff=await requireStaff(request,true),page=await collaborationOptions(staff,params.id!,new URL(request.url).searchParams.get('after')||'');return Response.json(page,{headers:{'Cache-Control':'private, no-store'}});}
