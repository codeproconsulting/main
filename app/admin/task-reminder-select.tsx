export default function TaskReminderSelect({value='0'}:{value?:string}){
 return <label>Reminder times<select name="reminderOffsets" defaultValue={value||'0'}><option value="0">At due time</option><option value="0,60">1 hour before and at due time</option><option value="0,1440">1 day before and at due time</option><option value="0,60,1440">1 day, 1 hour before and at due time</option></select><small>Advance reminders expire when the task becomes due.</small></label>;
}
