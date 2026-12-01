export default function CaseReminderSelect({value='1440'}:{value?:string}){
 return <label>Application reminder times<select name="reminderOffsets" defaultValue={value||'1440'}>{[['1440','1 day before'],['4320','3 days before'],['10080','1 week before'],['1440,4320','3 days and 1 day before'],['1440,10080','1 week and 1 day before'],['4320,10080','1 week and 3 days before'],['1440,4320,10080','1 week, 3 days and 1 day before']].map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>;
}
