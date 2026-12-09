import type {LoaderFunctionArgs} from 'react-router';import {requireStaff} from './auth.server';import {exportCohortConversion,intakePeriod} from './reports.server';
export async function loader({request}:LoaderFunctionArgs){const refresh=()=>requireStaff(request,true);return exportCohortConversion(await refresh(),refresh,intakePeriod(new URL(request.url).searchParams.get('months')));}
