import type {LoaderFunctionArgs} from 'react-router';import {requireStaff} from './auth.server';import {exportDocumentReadiness} from './document-readiness.server';
export async function loader({request}:LoaderFunctionArgs){const refresh=()=>requireStaff(request,true);return exportDocumentReadiness(await refresh(),refresh,new URL(request.url).searchParams.get('after')||'');}
