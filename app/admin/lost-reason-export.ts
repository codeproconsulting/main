import type {LoaderFunctionArgs} from 'react-router';
import {requireStaff} from './auth.server';
import {exportLostReasons} from './reports.server';
export async function loader({request}:LoaderFunctionArgs){const refresh=()=>requireStaff(request,true);return exportLostReasons(await refresh(),refresh);}
