import {createHash} from 'node:crypto';

export const sheetSource = 'direct-lead-sheet-v1';
const headers = ['Name','Phone','Email','Source','Country','Address','Last Qualification'];
const services = ['Education','Immigration','Study Abroad','Visit Visa','General Enquiry'];
const normal = value => value.trim().toLowerCase().replace(/[_\s-]+/g, ' ');
const hasControl = value => /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value);

function positions(header) {
  if (header.length !== headers.length) return;
  const names = header.map(normal);
  const indices = headers.map(label=>names.indexOf(normal(label)));
  if (indices.every(i=>i>=0)) return indices;
}

export function isSheetHeader(header) {
  return !!positions(header);
}

function phone(value) {
  const display = value.trim().replace(/^p:\s*/i,'').trim();
  const text = display.normalize('NFKC');
  const digits = text.replace(/\D/g,'');
  const key = text.startsWith('00') ? digits.slice(2) : digits;
  const valid = /^\+?[0-9 ().-]+$/.test(text) && /^\d{7,15}$/.test(key);
  return {display,key:valid?key:'',cleaned:display!==value.trim(),local:valid&&!text.startsWith('+')&&!text.startsWith('00')};
}

function checks(row) {
  const [name,number,email,source,country,address,qualification] = row.map(v=>v.trim());
  const parsed=phone(number);
  const invalidEmail=!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const invalidText=row.some(hasControl) || [name,source,country,qualification].some(value=>/[\r\n]/.test(value));
  const oversized=name.length>200 || parsed.display.length>80 || email.length>254 || source.length>500 ||
    country.length>150 || address.length>4000 || qualification.length>200 || Buffer.byteLength(JSON.stringify(row))>48*1024;
  return {parsed,invalidEmail,invalidText,oversized};
}

function analyse(rows) {
  const indices = positions(rows[0]);
  if (!indices) return;
  const result={preset:'lead-sheet-v1',services,cleanedPhones:0,localPhones:0,localRows:[],invalidPhones:0,invalidEmails:0,
    emptyAddresses:0,emptyQualifications:0,duplicateContacts:0,issues:[]};
  const emails = new Map(), phones = new Map();
  const issues=new Map(), original=[headers], cleaned=[null];
  const flag=(index,reason)=>{
    if(!issues.has(index))issues.set(index,new Set());
    issues.get(index).add(reason);
  };
  const seen=(index,key,map)=>{
    if(!key)return;
    if(map.has(key)){flag(index,'duplicate');flag(map.get(key),'duplicate');}
    else map.set(key,index);
  };
  for (let i=1;i<rows.length;i++) {
    const row=indices.map(index=>rows[i][index]);
    const {parsed,invalidEmail,invalidText,oversized}=checks(row);
    original.push(row);
    cleaned.push(parsed);
    if (parsed.cleaned) result.cleanedPhones++;
    if (parsed.local) {
      result.localPhones++;
      if(result.localRows.length<20) result.localRows.push(i+1);
    }
    if (!parsed.key) {result.invalidPhones++;flag(i,'phone');}
    if (invalidEmail) {result.invalidEmails++;flag(i,'email');}
    if (!row[0].trim()) flag(i,'name');
    if (!row[3].trim()) flag(i,'source');
    if (!row[4].trim()) flag(i,'country');
    if (!row[5].trim()) result.emptyAddresses++;
    if (!row[6].trim()) result.emptyQualifications++;
    if (invalidText) flag(i,'text');
    if (oversized) flag(i,'size');
    seen(i,parsed.key,phones);
    if(!invalidEmail)seen(i,row[2].trim().toLowerCase(),emails);
  }
  for (const [index,reasons] of [...issues].sort(([a],[b])=>a-b)) {
    if(reasons.has('duplicate'))result.duplicateContacts++;
    if(result.issues.length<20)result.issues.push({row:index+1,reasons:[...reasons]});
  }
  return {summary:{...result,invalidRows:issues.size},original,cleaned,issues};
}

// Never send source samples or stable contact IDs in a review response.
export function inspectSheet(rows) {
  return analyse(rows)?.summary;
}

// Derive a deterministic identity from both contact keys. Changing either one
// still requires a fresh target contact check. Never merge people by name.
export function prepareSheet(rows,settings,stages) {
  const analysis=analyse(rows);
  if (!analysis || settings?.preset!=='lead-sheet-v1' || settings.sourceSystem!==sheetSource ||
      Object.keys(settings).some(k=>!['preset','sourceSystem','service','stage','owner','checksum'].includes(k)) ||
      (settings.checksum!==undefined && (typeof settings.checksum!=='string' || !/^[a-f0-9]{64}$/.test(settings.checksum))) ||
      !services.includes(settings.service) || !stages.includes(settings.stage) || settings.stage==='converted' ||
      typeof settings.owner!=='string' || (settings.owner!=='' && !/^[a-z0-9][a-z0-9._-]{0,35}$/i.test(settings.owner))) {
    throw Error('Invalid direct lead sheet settings');
  }
  const config={sourceSystem:sheetSource,columns:{id:1,name:2,phone:3,email:4,source:5,country:6,status:7,owner:8,service:9},
    statusMap:{[settings.stage]:settings.stage},ownerMap:settings.owner?{[settings.owner]:settings.owner}:{},allowUnassigned:!settings.owner};
  const prepared=[['id','name','phone','email','source','country','stage','owner','service']];
  const {original,cleaned,issues}=analysis;
  for(let i=1;i<rows.length;i++) {
    const [name,,email,source,country]=original[i].map(v=>v.trim());
    const parsed=cleaned[i];
    const emailKey=email.toLowerCase();
    const id=createHash('sha256').update(JSON.stringify([sheetSource,emailKey,parsed.key])).digest('hex');
    prepared.push([id,name,parsed.display,email,source,country,settings.stage,settings.owner,settings.service]);
  }
  return {rows:prepared,config,original,issues,summary:analysis.summary};
}
