const fields = [
 "city","currentEducation","majorSubject","gradeScore","passingYear","targetDegree","targetIntake",
 "budgetRange","needScholarship","englishTest","hasRefusal","studyGap","notes","message",
 "countryOfResidence","serviceType","blogSlug","blogTitle","enquiringAs","destination",
 "originPath","serviceContext","campaignSource","campaignMedium","campaignName","campaignConsent",
];

export function enquiryFields(raw: string) {
 let parsed: unknown;
 try { parsed=JSON.parse(raw); } catch { return []; }
 if (!parsed || typeof parsed!=="object" || Array.isArray(parsed)) return [];
 const values=parsed as Record<string,unknown>;
 return fields.flatMap(key=>{
  const value=values[key];
  if (!["string","number","boolean"].includes(typeof value) || value===null || value===undefined) return [];
  const text=String(value).trim();
  return text ? [{key,label:key==="targetIntake"?"Study intake":key.replace(/([A-Z])/g," $1"),value:text.slice(0,key==="notes"||key==="message"?4000:1000)}] : [];
 });
}

// Source rows are visible only through the existing scoped lead-detail endpoints.
export function espoFields(raw: string): {key:string;label:string;value:string}[] {
 let parsed: any;
 try { parsed=JSON.parse(raw); } catch { return []; }
 const source=parsed?.espo;
 if(source?.kind!=="espo-lead-v1" || !Array.isArray(source.raw?.header) || !Array.isArray(source.raw?.row) || source.raw.header.length!==source.raw.row.length || source.raw.header.length>256) return [];
 return source.raw.header.flatMap((label: unknown,index: number)=>{
  const value=source.raw.row[index];
  if(typeof label!=="string" || typeof value!=="string" || !label.trim() || !value.trim())return [];
  return [{key:`espo-${index}`,label,value}];
 });
}

// Match numbered Espo columns only. Their contents are free text, not task
// dates or evidence of completion. Keep gaps, repeated levels and line breaks.
export function importedFollowUps(fields: ReturnType<typeof espoFields>) {
 return fields.flatMap(field => {
  const match = /^c?follow[ _-]*up[ _-]*([1-9]\d?)$/i.exec(field.label.trim());
  return match && /^espo-\d+$/.test(field.key) && field.value.trim()
   ? [{key:field.key,level:Number(match[1]),text:field.value}] : [];
 }).sort((a,b)=>a.level-b.level);
}

// Expose the two extra fields only for the canonical direct sheet. Older
// imports can have similarly named columns with different meanings.
export function leadSheetFields(raw: string) {
 let source;
 try { source = JSON.parse(raw)?.espo; } catch { return; }
 if (source?.kind !== 'espo-lead-v1' || source.system !== 'direct-lead-sheet-v1') return;
 const expected = ['Name','Phone','Email','Source','Country','Address','Last Qualification'];
 const { header, row } = source.raw ?? {};
 if (!Array.isArray(header) || !Array.isArray(row) ||
     header.length !== expected.length || row.length !== expected.length ||
     !expected.every((name, i) => header[i] === name && typeof row[i] === 'string')) return;
 return { address: (row[5] as string).trim(), qualification: (row[6] as string).trim() };
}
