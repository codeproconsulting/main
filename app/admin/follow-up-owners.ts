import {data} from 'react-router';
import type {LoaderFunctionArgs} from 'react-router';
import {requireStaff} from './auth.server';
import {followUpOwners} from './follow-up-owners.server';
export async function loader({request}:LoaderFunctionArgs){const staff=await requireStaff(request,true);return data(await followUpOwners(staff,new URL(request.url).searchParams.get('after')||''),{headers:{'Cache-Control':'private, no-store'}});}
