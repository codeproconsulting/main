export const defaultStaffTimezone='Asia/Karachi';
export function canonicalStaffTimezone(value:unknown){
 if(typeof value!=='string'||value.length>64||!(/^(?:UTC|[A-Za-z_+-]+(?:\/[A-Za-z0-9_+.-]+)+)$/.test(value)))return null;
 try{return new Intl.DateTimeFormat('en',{timeZone:value}).resolvedOptions().timeZone;}catch{return null;}
}
