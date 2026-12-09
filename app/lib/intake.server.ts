import { emailKey, leadServices, phoneKey } from "./lead-contact";
import { AppwriteError,createDocument,getDocument } from "./appwrite.server";
import { rateLimit } from "./rate-limit.server";
import type { Lead } from "~/admin/domain";
const allowed = ['city','currentEducation','majorSubject','gradeScore','passingYear','targetDegree','targetIntake','budgetRange','needScholarship','englishTest','hasRefusal','studyGap','notes','message','countryOfResidence','serviceType','blogSlug','blogTitle','enquiringAs','destination','originPath','serviceContext','preferredLanguage'];
export async function captureLead(request:Request,input:Record<string,unknown>) {
 const origin=request.headers.get('Origin');
 if(!origin||origin!==new URL(request.url).origin)throw new Response('Request origin rejected',{status:403});
 if(process.env.APP_SURFACE==='dashboard')throw new Response('Public intake is not available on this host',{status:404});
 rateLimit(request,'intake',20,15*60*1000);
 const read=(name:string,max=1000)=>{const value=input[name];if(value!==undefined&&typeof value!=='string')throw new Response('Invalid form data',{status:400});const text=(value??'').trim();if(text.length>max)throw new Response('Form field is too long',{status:400});return text;};
 if(read('website'))throw new Response('Submission rejected',{status:400});
 const name=(read('fullName',200)||read('name',200)),email=read('email',254).toLowerCase(),phone=read('phone',80);
 if(!name||!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!phone||phone.replace(/\D/g,'').length<7)throw new Response('Please enter your name, valid email, and phone number.',{status:400});
 const id=read('submissionId',36);
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))throw new Response('Refresh the form and try again.',{status:400});
 const source=read('source',100)||new URL(request.url).pathname;
 const service=read('service',100)|| (source.includes('immigration')?'Immigration':'Education');
 if(!leadServices.includes(service))throw new Response('Choose a valid service.',{status:400});
 const details=Object.fromEntries(allowed.map(key=>[key,read(key,key==='notes'||key==='message'?4000:key==='preferredLanguage'?100:1000)]).filter(([,value])=>value));
 if(input.shareCampaign==='yes'){for(const key of ['campaignSource','campaignMedium','campaignName']){const value=read(key,100);if(value&&!/^[\p{L}\p{N} _.-]+$/u.test(value))throw new Response('Invalid campaign label',{status:400});if(value)details[key]=value;}if(['campaignSource','campaignMedium','campaignName'].some(key=>details[key]))details.campaignConsent='yes';}
 const payload={name,email,phone,emailKey:emailKey(email),phoneKey:phoneKey(phone),service,source,country:read('targetCountry',150)||read('destinationCountry',150)||read('interestedCountry',150),stage:'New',owner:'',priority:'Normal',nextFollowUp:'',details:JSON.stringify(details),version:1};
 if(typeof details.preferredLanguage==='string'&&/[\u0000-\u001f\u007f]/.test(details.preferredLanguage))throw new Response('Enter a valid preferred language.',{status:400});
 if(payload.details.length>16000)throw new Response('Submission is too large',{status:413});
 try {
  if(process.env.ENABLE_INTAKE_ROUTING === "true"){
   try{return await createDocument('leads',{...payload,...(process.env.ENABLE_FIRST_CONTACT_TASKS==='true'?{firstContactState:'pending'}:{}),intakeRouting:'pending'},id);}
   catch(error){
    // A definitive schema rejection can fall back to the ordinary manager queue.
    if(!(error instanceof AppwriteError) || error.status!==400)throw error;
   }
  }
  return await createDocument('leads',{...payload,...(process.env.ENABLE_FIRST_CONTACT_TASKS==='true'?{firstContactState:'pending'}:{})},id);
 }
 catch(e){if(e instanceof AppwriteError&&e.status===409){const previous=await getDocument<Lead>('leads',id);const originalFields=['name','email','phone','service','source','country','details'] as const;if(originalFields.every(key=>previous[key]===payload[key]))return previous;throw new Response('This submission reference was already used for different details. Refresh and submit the corrected enquiry.',{status:409});}throw e;}
}
