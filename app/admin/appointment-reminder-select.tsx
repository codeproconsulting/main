export default function AppointmentReminderSelect({value='60,1440'}:{value?:string}){
 return <label>Appointment reminder times<select name="reminderOffsets" defaultValue={value||'60,1440'}><option value="60">1 hour before</option><option value="1440">1 day before</option><option value="60,1440">1 day and 1 hour before</option></select><small>In-app reminders expire when the meeting starts.</small></label>;
}
