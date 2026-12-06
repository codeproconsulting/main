import type {LoaderFunctionArgs} from 'react-router';
import {requireStaff} from './auth.server';
import {appointmentCalendarFile} from './appointment-calendar.server';
export async function loader({request,params}:LoaderFunctionArgs){const staff=await requireStaff(request,true),body=await appointmentCalendarFile(staff,params.id||'');return new Response(body,{headers:{'Content-Type':'text/calendar; charset=utf-8','Content-Disposition':'attachment; filename="appointment.ics"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}
